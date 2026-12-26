// 책 쪽수 확인 → data/seoji.json
// 1순위: 국립중앙도서관 국가서지 LOD(SPARQL, https://lod.nl.go.kr/sparql) — 소장 종이책의 형태사항("267 p")
// 2순위: 국립중앙도서관 ISBN 서지정보 Open API(https://www.nl.go.kr/seoji/SearchApi.do, NL_API_KEY) — LOD에 아직 없는 최근 책
// 실행: node scripts/seoji.mjs [--limit 300] [--retry] [--only 슬러그]
//
// 받아들이는 조건(짐작으로 채우지 않는다):
//  1) 서지의 본표제가 책 이름과 같다.
//  2) 종이책이고 쪽수가 적혀 있다. 큰글자책·점자책은 뺀다.
//  3) 서지의 지은이 이름이 AI 답변에서 그 책을 말한 자리 주변(또는 GenRank 개체 이름의 괄호 안)에 나온다.
// 쪽수는 조건을 채운 판들의 가운데값. 판 수와 최소·최대를 함께 적는다. 여러 권짜리(1권이 따로 있는 책)는 넣지 않는다.
import { readFile, writeFile } from 'node:fs/promises'

const KEY = process.env.NL_API_KEY
const OUT = new URL('../data/seoji.json', import.meta.url)
const snap = JSON.parse(await readFile(new URL('../data/genrank.json', import.meta.url), 'utf8'))
// 파일이 아직 없을 때만 빈 값으로 시작한다. 그 밖의 읽기 오류는 그대로 멈춘다.
async function readJson(url, empty) {
  try { return JSON.parse(await readFile(url, 'utf8')) } catch (e) { if (e?.code === 'ENOENT') return empty; throw e }
}
const ctx = await readJson(new URL('../data/context.tmp.json', import.meta.url), {})
const file = await readJson(OUT, { books: {} })
file.source = '국립중앙도서관 국가서지 LOD, ISBN 서지정보 Open API'; file.books ??= {}; file.missed ??= {}
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d }
const LIMIT = Number(arg('--limit', 300)); const RETRY = process.argv.includes('--retry'); const ONLY = arg('--only', null)
const BUDGET_MS = Number(arg('--minutes', 8)) * 60_000, T0 = Date.now()

const bare = (name) => name.replace(/^[『「《]|[』」》]$/g, '').replace(/\s*[（(][^()（）]*[)）]\s*$/, '').trim()
const hintOf = (name) => (name.match(/[（(]([^()（）]*)[)）]\s*$/)?.[1] ?? '')
const norm = (s) => (s ?? '').toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '')
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[(s.length - 1) >> 1] }
const ROLE = /(지은이|저자|글쓴이|원작|엮은이|편저|지음|옮긴이|옮김|그림|글|저|역|著)\s*[:：]?/g
// 지은이 이름의 낱말이 모두 문맥에 있으면 같은 책으로 본다. "크리스티, 애거서" → 크리스티·애거서
const confirms = (creator, hay) => { const toks = String(creator).replace(ROLE, ' ').split(/[,\s·]+/).map(norm).filter((x) => x.length >= 2); return toks.length > 0 && toks.every((x) => hay.includes(x)) }

async function lod(title) {
  const q = `PREFIX dcterms: <http://purl.org/dc/terms/> PREFIX nlon: <http://lod.nl.go.kr/ontology/>
SELECT ?s ?p ?o WHERE { ?s dcterms:title ${JSON.stringify(title)} ; a nlon:Book ; a nlon:OfflineMaterial . ?s ?p ?o .
FILTER(?p IN (<http://id.loc.gov/ontologies/bibframe/extent>, nlon:issuedYear, nlon:remainderOfTitle, <http://purl.org/dc/elements/1.1/creator>, <http://purl.org/dc/elements/1.1/publisher>, <http://purl.org/ontology/bibo/isbn>, <http://purl.org/ontology/bibo/volume>, <http://www.w3.org/2000/01/rdf-schema#label>)) } LIMIT 4000`
  const url = new URL('https://lod.nl.go.kr/sparql'); url.searchParams.set('query', q); url.searchParams.set('format', 'json')
  const res = await fetch(url, { headers: { Accept: 'application/sparql-results+json' }, signal: AbortSignal.timeout(60_000) })
  if (!res.ok) throw new Error(`LOD HTTP ${res.status}`)
  const recs = new Map()
  for (const b of (await res.json()).results.bindings) {
    const id = b.s.value.split('/').pop(), p = b.p.value.split(/[/#]/).pop(), o = b.o.value
    const r = recs.get(id) ?? { id, creators: [], rest: [], src: 'lod' }; recs.set(id, r)
    if (p === 'extent') { const m = o.match(/(\d{2,4})\s*p/i); if (m) r.pages = Math.max(r.pages ?? 0, Number(m[1])); const c = o.match(/(\d{2})\s*cm/); if (c) r.cm = Number(c[1]) }
    else if (p === 'issuedYear') r.year = o
    else if (p === 'remainderOfTitle') r.rest.push(o)
    else if (p === 'creator') r.creators.push(o)
    else if (p === 'publisher') r.publisher = o
    else if (p === 'isbn') r.isbn ??= o.match(/\d{10,13}/)?.[0]
    else if (p === 'volume') r.vol = o.match(/\d+/)?.[0]
    else if (p === 'label' && o.includes(' / ')) { r.raw = o.split(' / ').slice(1).join(' / '); r.by = r.raw.split(';')[0].replace(ROLE, ' ').replace(/\[|\]/g, '').trim() } // 책임표시의 첫 사람(지은이)
  }
  return [...recs.values()]
}

async function seoji(title) {
  if (!KEY) return []
  const url = new URL('https://www.nl.go.kr/seoji/SearchApi.do')
  for (const [k, v] of Object.entries({ cert_key: KEY, result_style: 'json', page_no: 1, page_size: 100, ebook_yn: 'N', title })) url.searchParams.set(k, String(v))
  const res = await fetch(url, { signal: AbortSignal.timeout(40_000) })
  if (!res.ok) throw new Error(`seoji HTTP ${res.status}`)
  const body = await res.json()
  if (body.RESULT === 'ERROR') throw new Error(`seoji ${body.ERR_CODE} ${body.ERR_MESSAGE}`)
  return (body.docs ?? []).filter((d) => norm(d.TITLE) === norm(title) && (d.FORM ?? '종이책') === '종이책').map((d) => ({
    id: d.EA_ISBN, src: 'seoji', isbn: d.EA_ISBN || undefined, pages: Number(String(d.PAGE ?? '').match(/(\d{2,4})/)?.[1] ?? 0) || undefined,
    cm: Math.round(Number(String(d.BOOK_SIZE ?? '').match(/[*x×]\s*(\d{2,3})/)?.[1] ?? 0) / 10) || undefined, year: String(d.PUBLISH_PREDATE ?? '').slice(0, 4),
    publisher: d.PUBLISHER, creators: String(d.AUTHOR ?? '').split(/[;,]/), by: String(d.AUTHOR ?? '').split(';')[0].replace(ROLE, ' ').trim(), raw: String(d.AUTHOR ?? ''), rest: [d.EDITION_STMT ?? '', d.SERIES_TITLE ?? ''], vol: String(d.VOL ?? '').match(/^\d+$/)?.[0],
  }))
}

// 다른 형태의 책(큰글자·어린이판·만화판·축약·대역·필사 등)은 뺀다
const SKIP = /큰\s*글자|대활자|점자|어린이|청소년|만화|그래픽\s*노블|논술|요약|다이제스트|축약|대역|워크북|필사|컬러링|오디오|영화/
function choose(w, recs, picture) {
  const hay = norm(`${ctx[w.slug] ?? ''} ${hintOf(w.name)}`)
  const thisYear = new Date().getFullYear()
  let pool = recs.filter((r) => r.pages >= 16 && !SKIP.test(r.rest.join(' ')) && !(r.raw && /^\s*(만화|그림|각색)\s*[:：]/.test(r.raw)) && Number(r.year || 0) <= thisYear)
  if (!pool.length) return { miss: recs.length ? 'no_pages' : 'not_found' }
  const sure = pool.filter((r) => (r.by && confirms(r.by, hay)) || r.creators.some((c) => confirms(c, hay)))
  if (!sure.length) return { miss: 'author_unconfirmed' }
  const who = new Set(sure.flatMap((r) => [r.by, ...r.creators]).filter(Boolean).map(norm))
  pool = pool.filter((r) => sure.includes(r) || [r.by, ...r.creators].filter(Boolean).some((c) => who.has(norm(c))))
  if (!picture) { const regular = pool.filter((r) => !r.cm || (r.cm >= 17 && r.cm <= 23)); if (regular.length) pool = regular }
  if (pool.some((r) => r.vol === '1')) return { miss: 'multi_volume' }   // 1권이 따로 있는 책: 어느 권까지가 그 책인지 서지만으로 정할 수 없다
  const plain = pool.filter((r) => !r.vol)
  if (plain.length) {
    const pages = plain.map((r) => r.pages), mid = median(pages)
    // 판마다 쪽수가 크게 갈리면(가운데값 ±15% 안에 60% 미만) 넣지 않는다: 축약판·작품집·분책이 섞인 경우
    const near = plain.filter((r) => Math.abs(r.pages - mid) / mid <= 0.15)
    if (near.length / plain.length < 0.6) {
      const first = [...plain].sort((x, y) => String(x.year).localeCompare(String(y.year)))[0]
      if (Number(first.year) >= 2000) return { pick: { rep: first, pages: first.pages, editions: 1, min: first.pages, max: first.pages, firstEdition: true } }
      return { miss: 'editions_vary' }
    }
    const rep = near.filter((r) => r.pages === mid).sort((a, b) => String(b.year).localeCompare(String(a.year)))[0]
    return { pick: { rep, pages: mid, editions: near.length, min: Math.min(...near.map((r) => r.pages)), max: Math.max(...near.map((r) => r.pages)) } }
  }
  return { miss: 'multi_volume' }
}

const PICTURE = new Set(['content-books-children', 'content-books-comics'])
// 여러 권으로 나오는 작품인데 서지에 한 권짜리 레코드만 잡혀 쪽수가 틀리게 들어간 것을 손으로 확인한 목록. 쪽수를 넣지 않는다.
const KNOWN_MULTI = /^(토지|잃어버린 시간을 찾아서|전쟁과 평화|모방범)$|^해리 포터/
const want = new Map()
for (const q of snap.questions) for (const b of q.books) {
  const w = want.get(b.slug) ?? { slug: b.slug, name: b.name, score: 0, picture: true }
  w.score = Math.max(w.score, b.s.length * 100 + b.m4); if (!PICTURE.has(q.cat)) w.picture = false; want.set(b.slug, w)
}
for (const w of want.values()) if (KNOWN_MULTI.test(bare(w.name))) { delete file.books[w.slug]; file.missed[w.slug] = 'multi_volume' }
let todo = [...want.values()].filter((w) => !file.books[w.slug] && (RETRY || !file.missed[w.slug])).sort((a, b) => b.score - a.score).slice(0, LIMIT)
if (ONLY) todo = [...want.values()].filter((w) => w.slug === ONLY)

const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)))
async function save() {
  file.checkedAt = new Date().toISOString().slice(0, 10)
  file.books = sorted(file.books); file.missed = sorted(file.missed)
  await writeFile(OUT, JSON.stringify(file, null, 1))
}
let ok = 0, miss = 0, done = 0
for (const w of todo) {
  if (done && done % 25 === 0) await save()               // 중간에 끊겨도 이어서 하도록 자주 저장
  if (Date.now() - T0 > BUDGET_MS) { console.log('시간 한도에 닿아 멈춤. 다시 실행하면 이어서 합니다.'); break }
  const t = bare(w.name); done++
  if (/^[\x00-\x7f’‘“”–—]+$/.test(t)) { file.missed[w.slug] = 'latin_title'; miss++; continue }   // 원서 제목만 있는 책: 한국어판을 특정할 수 없다
  try {
    let r = choose(w, await lod(t), w.picture)
    const r2 = choose(w, await seoji(t), w.picture)
    if (r.pick && r2.pick) {            // 두 출처가 35% 넘게 다르면 넣지 않는다
      const a = r.pick.pages, b = r2.pick.pages
      if (Math.abs(a - b) / Math.max(a, b) > 0.35) r = { miss: 'sources_disagree' }
    } else if (!r.pick && r2.pick) r = r2
    if (r.pick) {
      const { rep, pages, editions, min, max, firstEdition } = r.pick
      file.books[w.slug] = { pages, editions, min, max, firstEdition, isbn: rep.isbn, publisher: rep.publisher, year: rep.year || undefined,
        author: rep.by || rep.creators.map((c) => String(c).replace(ROLE, ' ').trim()).filter(Boolean)[0], src: rep.src, url: rep.src === 'lod' ? `http://lod.nl.go.kr/resource/${rep.id}` : undefined }
      delete file.missed[w.slug]; ok++
    } else { file.missed[w.slug] = r.miss; miss++ }
    if (ONLY) console.log(JSON.stringify(file.books[w.slug] ?? file.missed[w.slug]))
  } catch (e) { console.error(`건너뜀: ${w.name}: ${e.message}`); if (/LOD HTTP (429|5\d\d)/.test(e.message)) break }
  await new Promise((res) => setTimeout(res, 150))
}
await save()
const why = {}; for (const v of Object.values(file.missed)) why[v] = (why[v] ?? 0) + 1
console.log(`이번 실행 ${done}종: 확인 ${ok}, 못 넣음 ${miss} | 누계 확인 ${Object.keys(file.books).length}종 | 못 넣은 사유 ${JSON.stringify(why)}`)
