// GenRank.com API v2 → data/genrank.json
// 쓰는 경로: /runs, /models, /categories/content-books, /categories/content-books/questions, /questions/results
// 실행: GENRANK_API_KEY=grk_... node scripts/sync.mjs [--force]
// 답변 원문(response_text)은 저장하지 않는다. 책 이름·언급 수·순위와 짧은 근거 문장만 남긴다.
import { readFile, writeFile } from 'node:fs/promises'

const BASE = 'https://www.genrank.com/api/v2'
const CATEGORY = 'content-books'
const OUT = new URL('../data/genrank.json', import.meta.url)
const CTX = new URL('../data/context.tmp.json', import.meta.url) // 서지 대조용 문맥. .gitignore 대상
const KEY = process.env.GENRANK_API_KEY
if (!KEY) { console.error('GENRANK_API_KEY 환경 변수가 없습니다.'); process.exit(2) }

async function api(path, params = {}) {
  const url = new URL(BASE + path)
  url.searchParams.set('language', 'ko')
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v))
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}`, Accept: 'application/json' }, signal: AbortSignal.timeout(60_000) })
    if (res.status === 429) {
      const wait = Number(res.headers.get('retry-after') ?? 60)
      if (wait > 70) throw new Error(`한도 초과: ${path} (Retry-After ${wait}s)`)
      await new Promise((r) => setTimeout(r, (wait + 1) * 1000)); continue
    }
    if (!res.ok) throw new Error(`GenRank API ${res.status} ${path}: ${(await res.text()).slice(0, 200)}`)
    return res.json()
  }
  throw new Error(`재시도 실패: ${path}`)
}

const SURFACE_SHORT = {
  'openai/': 'ChatGPT', 'anthropic/': 'Claude', 'google/': 'Gemini',
  'serpapi/google-ai-overview': '구글 AI 개요', 'serpapi/naver-ai-overview': '네이버 AI 브리핑', 'serpapi/naver-ai-mode': '네이버 AI탭',
}
const shortName = (id, name) => Object.entries(SURFACE_SHORT).find(([p]) => id.startsWith(p))?.[1] ?? name

// 답변이 책의 분량을 말했는지 줄 단위로 센다.
//  - 책 쪽수: 숫자+쪽(페이지)이 책 제목(《》『』「」 또는 그 답의 책 이름)과 같은 줄에 있다. "하루 10쪽", "첫 10쪽" 같은 읽기 조언과 주소 조각은 뺀다.
//  - 그 밖의 쪽수: 책을 특정하지 않은 숫자+쪽
//  - 분량 낱말: 숫자 없이 분량·두께를 가리키는 말만 있다
const PAGE_NUM = /(?<![\w\-/.=~])(?:\d{1,4}\s*[~–-]\s*)?(\d{2,4})\s*(쪽|페이지)(?!\s*(에서|로 이동|를 참고|에 나와))/
const ADVICE = /(하루|매일|첫|처음|앞|한 번에)\s*[\d~\-]*\s*\d{1,4}\s*(쪽|페이지)/
const LENGTH_RE = /(분량|두께|두껍|얇은|얇고|금방 읽|하루 만에|단숨에|벽돌책)/
function lengthOf(text, names) {
  let book = null, other = false
  for (const line of text.split('\n')) {
    const m = line.match(PAGE_NUM); if (!m || /https?:|_[A-Za-z0-9]{6,}/.test(line)) continue
    if (ADVICE.test(line)) { other = true; continue }
    if (/[《『「]/.test(line) || names.some((n) => n.length >= 2 && line.includes(n))) book ??= line.replace(/[*#|]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 110)
    else other = true
  }
  return { book, other, word: LENGTH_RE.test(text) }
}

const runs = await api('/runs', { weeks: 4 })
const latest = runs.runs.find((r) => r.status === 'completed')
if (!latest) { console.error('완료된 측정 주가 없습니다.'); process.exit(3) }
let prev = null
try { prev = JSON.parse(await readFile(OUT, 'utf8')) } catch (e) {
  if (e?.code !== 'ENOENT') console.warn(`이전 저장본을 읽지 못해 새로 받습니다: ${e.message}`)
}
if (prev?.week === latest.week_start && !process.argv.includes('--force')) {
  console.log(`이미 최신입니다: ${prev.week}`); process.exit(0)
}

const [models, cat, qlist] = await Promise.all([
  api('/models'), api(`/categories/${CATEGORY}`), api(`/categories/${CATEGORY}/questions`, { limit: 200 }),
])
const catName = Object.fromEntries((cat.children ?? []).map((c) => [c.key, c.name_ko]))
catName[CATEGORY] = '전반'
const active = qlist.questions.filter((q) => q.status === 'active')
const results = []
for (let i = 0; i < active.length; i += 50) {
  const b = await api('/questions/results', { slugs: active.slice(i, i + 50).map((q) => q.slug).join(',') })
  results.push(...b.results)
}

const surfaces = models.models.map((m) => ({ id: m.model_id, name: m.name, short: shortName(m.model_id, m.name) }))
const sIdx = Object.fromEntries(surfaces.map((s, i) => [s.id, i]))
const length = { answers: 0, withBookPages: 0, withOtherPages: 0, withLengthWord: 0, examples: [] }
const context = {}
const bare = (n) => n.replace(/^[『「《]|[』」》]$/g, '').replace(/\s*[（(][^()（）]*[)）]\s*$/, '').trim()
const questions = results.filter((r) => r.week_start === latest.week_start).map((r) => {
  const key = r.question.categories?.find((c) => c.startsWith(CATEGORY)) ?? CATEGORY
  const books = new Map()
  const ent = (e) => { if (!books.has(e.id)) books.set(e.id, { id: e.id, slug: e.slug, name: e.name, s: [], r: null, m4: 0, s4: 0 }); return books.get(e.id) }
  let answered = 0
  for (const resp of r.responses) {
    const si = sIdx[resp.model_id]
    if (resp.status !== 'ok' || si === undefined) continue
    answered++
    const text = resp.response_text ?? ''
    length.answers++
    const L = lengthOf(text, (resp.entities ?? []).map((e) => bare(e.name)))
    if (L.book) { length.withBookPages++; if (length.examples.length < 10) length.examples.push({ q: r.question.slug, surface: si, text: L.book }) }
    else if (L.other) length.withOtherPages++
    else if (L.word) length.withLengthWord++
    const seen = new Set()
    for (const e of resp.entities ?? []) {
      if (e.role && e.role !== 'answer') continue
      if (seen.has(e.id)) continue; seen.add(e.id)
      const b = ent(e); b.s.push(si); if (e.rank != null && (b.r == null || e.rank < b.r)) b.r = e.rank
      const at = text.indexOf(bare(e.name))
      if (at >= 0 && (context[e.slug]?.length ?? 0) < 900) context[e.slug] = (context[e.slug] ?? '') + ' ¦ ' + text.slice(Math.max(0, at - 60), at + bare(e.name).length + 90).replace(/\s+/g, ' ')
    }
  }
  const names = Object.fromEntries((r.entities ?? []).map((e) => [e.id, e]))
  const by = new Map()
  for (const c of r.cells_4w?.cells ?? []) {
    if (!c.mentions) continue
    const e = names[c.entity_id]; if (!e) continue
    const b = ent(e); b.m4 += c.mentions
    if (!by.has(e.id)) by.set(e.id, new Set()); by.get(e.id).add(c.model_id)
  }
  for (const [id, set] of by) books.get(id).s4 = set.size
  const list = [...books.values()].filter((b) => b.s.length || b.m4).sort((a, b) => b.s.length - a.s.length || b.m4 - a.m4 || (a.r ?? 99) - (b.r ?? 99))
  return { slug: r.question.slug, text: r.question.text, cat: key, catName: catName[key] ?? key, answered, books: list }
})

const out = {
  source: 'GenRank.com API v2', generatedAt: new Date().toISOString(), week: latest.week_start,
  window: { from: results[0]?.cells_4w?.from_week ?? null, to: results[0]?.cells_4w?.to_week ?? null },
  methodology: results[0]?.methodology_version ?? null, category: { key: CATEGORY, name: cat.category?.name_ko ?? '도서 및 문학' },
  surfaces, length, questions,
}
await writeFile(OUT, JSON.stringify(out))
await writeFile(CTX, JSON.stringify(context))
console.log(`측정 주 ${out.week}: 질문 ${questions.length}개, 책 ${new Set(questions.flatMap((q) => q.books.map((b) => b.id))).size}종, 답변 ${length.answers}편(책 쪽수를 말한 답 ${length.withBookPages}편, 그 밖의 쪽수 ${length.withOtherPages}편, 분량 낱말만 ${length.withLengthWord}편)`)
