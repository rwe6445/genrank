import type { Metadata } from 'next'
import Link from 'next/link'
import { SpeedPanel } from '@/components/Speed'
import { Marks } from '@/components/Planner'
import { Sulsul } from '@/components/Sulsul'
import { WeekCheck } from '@/components/WeekCheck'
import { findings, flagship } from '@/lib/findings'
import { ALL_BOOKS, CATS, LENGTH, SITE, SURFACES, WEEK, displayTitle, genrank, getSeoji, weekLabel } from '@/lib/data'

// 첫 화면의 제목과 설명은 layout의 기본값을 쓰고, 대표 주소만 여기서 정한다.
export const metadata: Metadata = { alternates: { canonical: '/' } }

export default function Home() {
  const titles = Object.fromEntries(ALL_BOOKS.flatMap((b) => { const s = getSeoji(b.slug); return s ? [[b.slug, { title: b.title, pages: s.pages }]] : [] }))
  const flag = flagship()
  const { overall } = findings()
  return (
    <>
      <section className="hero">
        <h1>AI가 권한 책,<br />내 속도로는 몇 밤일까요</h1>
        <p className="lede">도서관 대출대 앞에서, 서점 장바구니에 담기 전에 엽니다. AI {SURFACES.length}곳이 권한 그 책이 자기 전 20분씩 몇 밤짜리인지, 반납일 전에 끝나는지 바로 봅니다.</p>
      </section>
      {/* 다시 온 사람에게는 읽는 중인 책과 오늘 밤 분량이 먼저 보인다 */}
      <Marks titles={titles} />
      {/* 처음 온 사람은 아무것도 누르지 않아도 결과부터 본다 */}
      {flag && (
        <>
          <Sulsul q={flag} rows={flag.rows} site={SITE.url} />
          <p className="muted src"><a href={genrank.question(flag.slug)} rel="noopener">출처 GenRank.com의 이 질문 페이지</a> · 측정 주 {weekLabel(WEEK)}<WeekCheck /> · 쪽수는 국립중앙도서관 국가서지</p>
        </>
      )}
      <section className="yearlink">
        <h2>새해 열두 달 책장</h2>
        <p>AI가 많이 권한 책 가운데 내 속도로 한 달 안에 끝나는 책을, 분야를 돌아가며 달마다 한 권씩 놓아 드립니다. <Link href="/2027">2027년 열두 달 책장 짜기</Link></p>
      </section>
      <SpeedPanel />
      <section className="ask">
        <h2>AI에게 이렇게 물었다면</h2>
        <p className="muted">질문을 누르면 AI가 권한 책이 빨리 끝나는 순서로 나옵니다. <a href={genrank.category} rel="noopener">출처 GenRank.com</a> · 측정 주 {weekLabel(WEEK)}</p>
        {CATS.map((c) => (
          <div key={c.key} className="cat">
            <h3>{c.name}</h3>
            <ul>
              {c.qs.map((q) => (
                <li key={q.slug}>
                  <Link href={`/q/${q.slug}`}><span className="q">{q.text}</span>
                    <span className="row-meta">{q.books[0] ? `가장 많이 권한 책 『${displayTitle(q.books[0].name)}』 · ` : ''}책 {q.books.filter((b) => b.s.length).length}종</span></Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      <section className="teaser">
        <p>이번 주 AI가 권한 책 가운데 쪽수를 확인한 {overall.known}종을 보통 속도로 셈하면, 하루 20분으로 14일 안에 넉넉히 끝나는 책은 <strong>{overall.sure}종</strong>입니다. 그런데 책을 권한 답 {LENGTH.answers}편 가운데 그 책이 몇 쪽인지 말한 답은 <strong>{LENGTH.withBookPages}편</strong>뿐입니다. <Link href="/findings">알아낸 것 보기</Link></p>
      </section>
    </>
  )
}
