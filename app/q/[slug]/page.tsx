import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { BookList, type Row } from '@/components/BookList'
import { SpeedPanel } from '@/components/Speed'
import { QUESTIONS, SITE, SURFACES, WEEK, WINDOW, displayTitle, genrank, getQuestion, getSeoji, isPictureCat, isShortStoryQ, weekLabel } from '@/lib/data'

type P = { params: Promise<{ slug: string }> }
export function generateStaticParams() { return QUESTIONS.map((q) => ({ slug: q.slug })) }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const q = getQuestion((await params).slug)
  if (!q) return {}
  const top = q.books.slice(0, 3).map((b) => `『${displayTitle(b.name)}』`).join(', ')
  const description = `“${q.text}” AI ${SURFACES.length}곳이 권한 책 ${q.books.filter((b) => b.s.length).length}종을 내 읽기 속도로 몇 밤인지 셈합니다. ${top} 등. 측정 주 ${weekLabel(WEEK)}, 출처 GenRank.com.`
  const og = `/og?k=q&t=${encodeURIComponent(q.text)}&s=${encodeURIComponent(top)}`
  return { title: `${q.text} 몇 밤짜리 책일까`, description, alternates: { canonical: `/q/${q.slug}` }, openGraph: { title: q.text, description, url: `/q/${q.slug}`, images: [{ url: og, width: 1200, height: 630 }] } }
}

export default async function QuestionPage({ params }: P) {
  const q = getQuestion((await params).slug)
  if (!q) notFound()
  const picture = isPictureCat(q.cat)
  const shortStory = isShortStoryQ(q.slug)
  const rows: Row[] = q.books.map((b) => ({ slug: b.slug, title: displayTitle(b.name), picked: b.s.length, m4: b.m4, pages: getSeoji(b.slug)?.pages ?? null }))
  const known = rows.filter((r) => r.pages)
  return (
    <>
      <nav className="crumb"><Link href="/">모든 질문</Link> / {q.catName}</nav>
      <h1 className="qtitle">“{q.text}”</h1>
      <p className="meta">AI {SURFACES.length}곳 가운데 {q.answered}곳이 답했습니다 · 측정 주 {weekLabel(WEEK)} · 언급 횟수는 {WINDOW.from}~{WINDOW.to} 4주 합계 · <a href={genrank.question(q.slug)} rel="noopener">출처 GenRank.com의 이 질문 페이지</a></p>
      {picture
        ? <p className="note">그림책·만화는 글자 수로 읽는 시간을 셈하기 어려워 밤 수를 내지 않고 쪽수만 보여 드립니다.</p>
        : shortStory
          ? <p className="note">단편 한 편은 책 한 권보다 훨씬 짧습니다. 같은 제목으로 나온 책은 여러 편을 묶은 작품집이라, 밤 수를 내지 않습니다.</p>
          : <SpeedPanel compact />}
      {!shortStory && known.length < rows.length && <p className="note">책 {rows.length}종 가운데 {known.length}종의 쪽수를 국립중앙도서관 서지에서 확인했습니다. 제목과 지은이가 함께 맞는 책만 넣었고, 나머지는 ‘쪽수 확인 전’입니다.</p>}
      <BookList rows={shortStory ? rows.map((r) => ({ ...r, pages: null })) : rows} of={q.answered} picture={picture || shortStory} site={SITE.url} />
    </>
  )
}
