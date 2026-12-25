import snapshot from '@/data/genrank.json'
import seojiFile from '@/data/seoji.json'

export type Surface = { id: string; name: string; short: string }
export type QBook = { id: string; slug: string; name: string; s: number[]; r: number | null; m4: number; s4: number }
export type Question = { slug: string; text: string; cat: string; catName: string; answered: number; books: QBook[] }
export type Seoji = { pages: number; editions: number; min: number; max: number; firstEdition?: boolean; isbn?: string; author?: string; publisher?: string; year?: string; src: 'lod' | 'seoji'; url?: string }
export type BookRef = { slug: string; name: string; title: string; qs: { slug: string; text: string; s: number[]; m4: number; r: number | null }[]; best: number; m4: number }

type Snapshot = {
  week: string; generatedAt: string; methodology: string | null; window: { from: string | null; to: string | null }
  surfaces: Surface[]; questions: Question[]
  length: { answers: number; withBookPages: number; withOtherPages: number; withLengthWord: number; examples: { q: string; surface: number; text: string }[] }
}
type SeojiFile = { checkedAt: string | null; books: Record<string, Seoji> }
// 저장본이 기대한 모양인지 빌드 때 확인한다. 모양이 다르면 화면을 만들지 않고 멈춘다.
function assertSnapshot(x: unknown): asserts x is Snapshot {
  const s = x as Partial<Snapshot> | null
  if (!s || typeof s.week !== 'string' || !Array.isArray(s.surfaces) || !Array.isArray(s.questions) || !s.questions.length || typeof s.length?.answers !== 'number')
    throw new Error('data/genrank.json 저장본의 모양이 다릅니다. npm run sync로 다시 받아 주세요.')
}
function assertSeoji(x: unknown): asserts x is SeojiFile {
  const s = x as Partial<SeojiFile> | null
  if (!s || typeof s.books !== 'object' || s.books === null) throw new Error('data/seoji.json의 모양이 다릅니다.')
}
const snap: unknown = snapshot
assertSnapshot(snap)
const seoji: unknown = seojiFile
assertSeoji(seoji)

export const WEEK = snap.week
export const WINDOW = snap.window
export const GENERATED_AT = snap.generatedAt
export const METHODOLOGY = snap.methodology
export const SURFACES = snap.surfaces
export const QUESTIONS = snap.questions
export const LENGTH = snap.length
export const SEOJI_CHECKED = seoji.checkedAt

// 그림책·만화는 글자 수로 읽는 시간을 셈할 수 없어 밤 수 계산에서 뺀다.
const PICTURE_CATS = new Set(['content-books-children', 'content-books-comics'])
export const isPictureCat = (cat: string) => PICTURE_CATS.has(cat)
// 단편을 묻는 질문: 같은 제목의 책은 작품집이라 단편 하나의 분량이 아니다. 밤 수를 내지 않는다.
const SHORT_STORY_QS = new Set(['books-fiction-best-general-2'])
export const isShortStoryQ = (slug: string) => SHORT_STORY_QS.has(slug)
export const noNights = (q: { slug: string; cat: string }) => isPictureCat(q.cat) || isShortStoryQ(q.slug)
export const seojiLabel = (s: Seoji) => [s.publisher, s.year ? `${s.year}년 판` : ''].filter(Boolean).join(' ') + (s.editions > 1 ? ` 등 ${s.editions}개 판의 가운데값(${s.min}~${s.max}쪽)` : s.firstEdition ? ' (첫 판 기준)' : '')

// GenRank 개체 이름 끝의 "(소설)", "(칼 세이건)" 같은 구분 꼬리는 화면 제목에서 뗀다. 원래 이름은 링크에 남긴다.
export const displayTitle = (name: string) => name.replace(/^[『「《]|[』」》]$/g, '').replace(/\s*[（(][^()（）]*[)）]\s*$/, '').trim() || name

const qBySlug = new Map(QUESTIONS.map((q) => [q.slug, q]))
const bookBySlug = new Map<string, BookRef>()
for (const q of QUESTIONS) for (const b of q.books) {
  let ref = bookBySlug.get(b.slug)
  if (!ref) { ref = { slug: b.slug, name: b.name, title: displayTitle(b.name), qs: [], best: 0, m4: 0 }; bookBySlug.set(b.slug, ref) }
  ref.qs.push({ slug: q.slug, text: q.text, s: b.s, m4: b.m4, r: b.r })
  ref.best = Math.max(ref.best, b.s.length); ref.m4 += b.m4
}
export const getQuestion = (slug: string) => qBySlug.get(slug)
export const getBook = (slug: string) => bookBySlug.get(slug)
export const getSeoji = (slug: string): Seoji | undefined => seoji.books[slug]
export const ALL_BOOKS = [...bookBySlug.values()]
export const safeDecode = (s: string) => { try { return decodeURIComponent(s) } catch { return s } }

export const CATS = (() => {
  const order: string[] = []; const by = new Map<string, { key: string; name: string; qs: Question[] }>()
  for (const q of QUESTIONS) { if (!by.has(q.cat)) { by.set(q.cat, { key: q.cat, name: q.catName, qs: [] }); order.push(q.cat) } by.get(q.cat)!.qs.push(q) }
  return order.map((k) => by.get(k)!).sort((a, b) => (a.name === '전반' ? -1 : b.name === '전반' ? 1 : 0))
})()

export const genrank = {
  home: 'https://www.genrank.com/ko-kr',
  category: 'https://www.genrank.com/ko-kr/c/content-books',
  question: (slug: string) => `https://www.genrank.com/ko-kr/q/${slug}`,
  entity: (slug: string) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`,
}
export const weekLabel = (w: string) => { const [y, m, d] = w.split('-').map(Number); return `${y}년 ${m}월 ${d}일 주` }
export const SITE = { name: '술술이라더니', url: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://sulsul-books.vercel.app' }
