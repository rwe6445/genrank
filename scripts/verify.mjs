// 저장본(data/genrank.json)이 지금 API 응답과 같은지 표본으로 대조한다.
// 실행: GENRANK_API_KEY=grk_... node scripts/verify.mjs [질문 수=3]
import { readFile } from 'node:fs/promises'
const KEY = process.env.GENRANK_API_KEY
if (!KEY) { console.error('GENRANK_API_KEY 환경 변수가 없습니다.'); process.exit(2) }
const snap = JSON.parse(await readFile(new URL('../data/genrank.json', import.meta.url), 'utf8'))
const n = Number(process.argv[2] ?? 3)
const pick = [...snap.questions].sort((a, b) => a.slug.localeCompare(b.slug)).filter((_, i, a) => i % Math.ceil(a.length / n) === 0).slice(0, n)
let bad = 0
for (const q of pick) {
  const url = `https://www.genrank.com/api/v2/questions/${q.slug}/results?language=ko&week=${snap.week}`
  const res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}` } })
  if (!res.ok) { console.log(`FAIL ${q.slug}: HTTP ${res.status}`); bad++; continue }
  const r = await res.json()
  const idx = Object.fromEntries(snap.surfaces.map((s, i) => [s.id, i]))
  const live = new Map()
  for (const resp of r.responses) {
    if (resp.status !== 'ok' || idx[resp.model_id] === undefined) continue
    for (const id of new Set((resp.entities ?? []).filter((e) => !e.role || e.role === 'answer').map((e) => e.id))) live.set(id, (live.get(id) ?? 0) + 1)
  }
  const stored = new Map(q.books.filter((b) => b.s.length).map((b) => [b.id, b.s.length]))
  const diff = [...new Set([...live.keys(), ...stored.keys()])].filter((id) => live.get(id) !== stored.get(id))
  console.log(`${diff.length ? 'FAIL' : 'ok  '} ${q.slug}: 저장본 ${stored.size}종, API ${live.size}종, 다른 항목 ${diff.length}`)
  if (diff.length) bad++
}
process.exit(bad ? 1 : 0)
