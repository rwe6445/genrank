import { LENGTH, QUESTIONS, SURFACES, getSeoji, noNights, displayTitle } from './data'
import { CHARS_PER_PAGE, PRESETS } from './reading'

const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2)) : 0 }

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
  return {
    length: LENGTH, surfaces: SURFACES, perQ, totalPicked, totalSolo, known,
    examples: LENGTH.examples.map((e) => ({ ...e, question: QUESTIONS.find((q) => q.slug === e.q)?.text ?? e.q, surfaceName: SURFACES[e.surface]?.short ?? '' })),
  }
}
