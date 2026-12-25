import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Planner } from '@/components/Planner'
import { SpeedPanel } from '@/components/Speed'
import { ALL_BOOKS, QUESTIONS, SITE, SURFACES, WEEK, WINDOW, genrank, getBook, getQuestion, getSeoji, noNights, safeDecode, seojiLabel, weekLabel } from '@/lib/data'

type P = { params: Promise<{ slug: string }> }
export function generateStaticParams() { return ALL_BOOKS.map((b) => ({ slug: b.slug })) }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const b = getBook(safeDecode((await params).slug))
  if (!b) return {}
  const s = getSeoji(b.slug)
  const description = `『${b.title}』${s ? ` ${s.pages}쪽.` : ''} AI가 ${b.qs.length}개 질문에서 권한 책입니다. 내 읽기 속도로 몇 밤 걸리는지 셈하고, 밤마다 읽을 쪽을 달력에 넣습니다. 측정 주 ${weekLabel(WEEK)}, 출처 GenRank.com.`
  const path = `/b/${encodeURIComponent(b.slug)}`
  const og = `/og?k=b&t=${encodeURIComponent(b.title)}&s=${encodeURIComponent(s ? `${s.pages}쪽 · AI가 ${b.qs.length}개 질문에서 권한 책` : `AI가 ${b.qs.length}개 질문에서 권한 책`)}`
  return { title: `『${b.title}』 몇 밤이면 다 읽을까`, description, alternates: { canonical: path }, openGraph: { title: `『${b.title}』 몇 밤이면 다 읽을까`, description, url: path, images: [{ url: og, width: 1200, height: 630 }] } }
}

export default async function BookPage({ params }: P) {
  const b = getBook(safeDecode((await params).slug))
  if (!b) notFound()
  const s = getSeoji(b.slug)
  const qs = [...b.qs].sort((x, y) => y.s.length - x.s.length || y.m4 - x.m4)
  const picture = qs.every((q) => { const x = getQuestion(q.slug); return !x || noNights(x) })
  return (
    <>
      <nav className="crumb"><Link href="/">모든 질문</Link> / <Link href={`/q/${qs[0].slug}`}>{qs[0].text}</Link></nav>
      <h1 className="btitle">{b.title}</h1>
      {s
        ? <p className="meta">{s.author ? `${s.author} · ` : ''}<strong>{s.pages}쪽</strong> · {seojiLabel(s)}{s.isbn ? ` · ISBN ${s.isbn}` : ''} · {s.url ? <a href={s.url} rel="noopener">국립중앙도서관 국가서지</a> : '국립중앙도서관 ISBN 서지정보'}</p>
        : <p className="note">이 책의 쪽수는 국립중앙도서관 서지에서 확인하지 못했습니다. 제목과 지은이가 함께 맞는 종이책을 찾지 못했거나, 여러 권으로 나뉜 책이거나, 판마다 쪽수가 크게 다른 경우입니다. 짐작으로 채우지 않습니다.</p>}
      {s && !picture && (<><SpeedPanel compact /><Planner slug={b.slug} title={b.title} pages={s.pages} url={`${SITE.url}/b/${encodeURIComponent(b.slug)}`} /></>)}
      {s && picture && <p className="note">그림책·만화·단편은 쪽수로 읽는 시간을 셈하기 어려워 밤 수를 내지 않습니다.</p>}
      <section className="why">
        <h2>AI는 어떤 질문에 이 책을 권했나</h2>
        <p className="muted">측정 주 {weekLabel(WEEK)} · 언급 횟수는 {WINDOW.from}~{WINDOW.to} 4주 합계 · <a href={genrank.entity(b.slug)} rel="noopener">출처 GenRank.com의 이 책 페이지</a></p>
        <ul className="qs">
          {qs.map((q) => (
            <li key={q.slug}>
              <Link href={`/q/${q.slug}`}>{q.text}</Link>
              <span className="row-meta">{q.s.length ? `이번 주 ${q.s.map((i) => SURFACES[i].short).join(', ')}` : '이번 주에는 안 나옴'} · 최근 4주 {q.m4}회{q.r ? ` · 답변 안 순서 ${q.r}번째` : ''} · <a href={genrank.question(q.slug)} rel="noopener">GenRank.com 질문 페이지</a></span>
            </li>
          ))}
        </ul>
      </section>
      <p className="muted">도서 질문 {QUESTIONS.length}개 가운데 {b.qs.length}개에서 나왔습니다. AI가 자주 권했다는 뜻이며 책의 품질이나 판매 순위가 아닙니다.</p>
    </>
  )
}
