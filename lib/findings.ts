import { LENGTH, QUESTIONS, SURFACES, getSeoji, noNights, displayTitle } from './data'
import { CHARS_PER_PAGE, PRESETS } from './reading'

const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2)) : 0 }

// 쉬운 책을 찾는 질문: 질문 글에 이 말이 들어 있다.
const EASY = /쉽게|쉬운|술술|입문/
// 보통 속도(1분 600자), 자기 전 20분으로 14일 안에 끝나는가. cpp는 한 쪽 글자 수 가정.
const in14 = (pages: number, cpp: number) => Math.ceil((pages * cpp) / PRESETS.mid.cpm / 20) <= 14

// 첫 화면에 바로 보여 줄 질문: "술술 읽히는 책"을 물은 질문과, 거기서 권한 책 가운데 쪽수를 확인한 책(얇은 순).
export function flagship() {
  const q = QUESTIONS.find((x) => x.text.includes('술술') && !noNights(x)) ?? QUESTIONS.find((x) => !noNights(x))
  if (!q) return null
  const picked = q.books.filter((b) => b.s.length)
  const rows = picked.flatMap((b) => { const s = getSeoji(b.slug); return s ? [{ slug: b.slug, title: displayTitle(b.name), pages: s.pages, picked: b.s.length }] : [] }).sort((a, b) => a.pages - b.pages)
  return { slug: q.slug, text: q.text, answered: q.answered, picked: picked.length, rows }
}

// 열두 달 책장의 후보: 이번 주 AI가 권한 책 가운데 쪽수를 확인한 책. 많이 권한 순. 분야는 가장 많이 권한 질문의 분야.
export function yearCandidates(limit = 160) {
  const m = new Map<string, { slug: string; title: string; pages: number; picked: number; m4: number; cat: string; catName: string }>()
  for (const q of QUESTIONS) {
    if (noNights(q)) continue
    for (const b of q.books) {
      if (!b.s.length) continue
      const s = getSeoji(b.slug); if (!s) continue
      const cur = m.get(b.slug)
      if (!cur || b.s.length > cur.picked) m.set(b.slug, { slug: b.slug, title: displayTitle(b.name), pages: s.pages, picked: b.s.length, m4: Math.max(b.m4, cur?.m4 ?? 0), cat: q.cat, catName: q.catName })
    }
  }
  return [...m.values()].sort((a, b) => b.picked - a.picked || b.m4 - a.m4 || a.pages - b.pages).slice(0, limit)
}

export function findings() {
  const prose = QUESTIONS.filter((q) => !noNights(q))
  const perQ = prose.map((q) => {
    const picked = q.books.filter((b) => b.s.length)
    const withPages = picked.flatMap((b) => { const s = getSeoji(b.slug); return s ? [{ title: displayTitle(b.name), slug: b.slug, pages: s.pages, picked: b.s.length }] : [] })
    const thick = [...withPages].sort((a, b) => b.pages - a.pages)[0]
    // 보통 속도·하루 20분·한 쪽 글자 수 높은 쪽 가정으로 14일 안에 끝나는 책
    const fit14 = withPages.filter((b) => Math.ceil((b.pages * CHARS_PER_PAGE.high) / PRESETS.mid.cpm / 20) <= 14).length
    return { slug: q.slug, text: q.text, picked: picked.length, solo: picked.filter((b) => b.s.length === 1).length, known: withPages.length, median: median(withPages.map((b) => b.pages)), thick, fit14 }
  })
  const totalPicked = perQ.reduce((n, q) => n + q.picked, 0)
  const totalSolo = perQ.reduce((n, q) => n + q.solo, 0)
  const known = perQ.reduce((n, q) => n + q.known, 0)
  // 이번 주 권한 책을 한 번씩만 세어(여러 질문에 나와도 한 종) 쪽수를 본다.
  const uniq = new Map<string, number>(), easy = new Map<string, number>(), rest = new Map<string, number>()
  for (const q of prose) for (const b of q.books) {
    if (!b.s.length) continue
    const s = getSeoji(b.slug); if (!s) continue
    uniq.set(b.slug, s.pages); (EASY.test(q.text) ? easy : rest).set(b.slug, s.pages)
  }
  const pagesAll = [...uniq.values()]
  // 한 질문에서 그 책을 권한 AI 수의 최댓값으로 책을 나눠 쪽수를 본다.
  const most = new Map<string, number>()
  for (const q of prose) for (const b of q.books) { if (b.s.length && getSeoji(b.slug)) most.set(b.slug, Math.max(most.get(b.slug) ?? 0, b.s.length)) }
  const grp = (f: (n: number) => boolean) => { const a = [...most].filter(([, n]) => f(n)).map(([s]) => uniq.get(s)!); return { n: a.length, median: median(a) } }
  const byPicked = { one: grp((n) => n === 1), two: grp((n) => n === 2), many: grp((n) => n >= 3) }
  // 쪽수를 확인한 책을 한 권씩 차례로 다 읽을 때 걸리는 밤 수(보통 속도, 자기 전 20분). 한 쪽 450자면 lo, 700자면 hi.
  const allNights = (cpp: number) => pagesAll.reduce((sum, p) => sum + Math.ceil((p * cpp) / PRESETS.mid.cpm / 20), 0)
  const overall = { known: pagesAll.length, median: median(pagesAll), sure: pagesAll.filter((p) => in14(p, CHARS_PER_PAGE.high)).length, maybe: pagesAll.filter((p) => in14(p, CHARS_PER_PAGE.low)).length, allLo: allNights(CHARS_PER_PAGE.low), allHi: allNights(CHARS_PER_PAGE.high) }
  const easyQs = prose.filter((q) => EASY.test(q.text)).map((q) => ({ slug: q.slug, text: q.text }))
  const easyStats = { questions: easyQs, easy: { n: easy.size, median: median([...easy.values()]) }, rest: { n: rest.size, median: median([...rest.values()]) } }
  return {
    length: LENGTH, surfaces: SURFACES, perQ, totalPicked, totalSolo, known, overall, easyStats, byPicked,
    examples: LENGTH.examples.map((e) => ({ ...e, question: QUESTIONS.find((q) => q.slug === e.q)?.text ?? e.q, surfaceName: SURFACES[e.surface]?.short ?? '' })),
  }
}
