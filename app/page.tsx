import Link from 'next/link'
import { SpeedPanel } from '@/components/Speed'
import { Marks } from '@/components/Planner'
import { WeekCheck } from '@/components/WeekCheck'
import { ALL_BOOKS, CATS, LENGTH, SURFACES, WEEK, displayTitle, genrank, getSeoji, weekLabel } from '@/lib/data'

export default function Home() {
  const titles = Object.fromEntries(ALL_BOOKS.flatMap((b) => { const s = getSeoji(b.slug); return s ? [[b.slug, { title: b.title, pages: s.pages }]] : [] }))
  return (
    <>
      <section className="hero">
        <h1>AI가 권한 책,<br />내 속도로는 몇 밤일까요</h1>
        <p className="lede">AI {SURFACES.length}곳이 권한 책에 쪽수와 내 읽기 속도를 곱합니다. 자기 전에 읽으면 며칠 걸리는지, 대출 기간 안에 끝나는지 바로 봅니다.</p>
      </section>
      <SpeedPanel />
      <Marks titles={titles} />
      <section className="ask">
        <h2>AI에게 이렇게 물었다면</h2>
        <p className="muted">질문을 누르면 AI가 권한 책이 밤 수와 함께 나옵니다. <a href={genrank.category} rel="noopener">출처 GenRank.com</a> · 측정 주 {weekLabel(WEEK)} · <WeekCheck /></p>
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
        <p>이번 주 AI가 책을 권한 답 {LENGTH.answers}편 가운데 그 책이 몇 쪽인지 말한 답은 <strong>{LENGTH.withBookPages}편</strong>입니다. <Link href="/findings">알아낸 것 보기</Link></p>
      </section>
    </>
  )
}
