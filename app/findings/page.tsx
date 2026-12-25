import type { Metadata } from 'next'
import Link from 'next/link'
import { findings } from '@/lib/findings'
import { WEEK, genrank, weekLabel } from '@/lib/data'

export const metadata: Metadata = {
  title: 'AI는 책을 권하면서 몇 쪽인지 말하지 않는다',
  description: 'AI 6곳이 도서 질문 52개에 한 답을 세어 보았습니다. 쪽수를 말한 답의 수, 한 곳만 권한 책의 비율, 질문마다 권한 책의 쪽수. 출처 GenRank.com.',
  alternates: { canonical: '/findings' },
  openGraph: { title: 'AI는 책을 권하면서 몇 쪽인지 말하지 않는다', url: '/findings', images: [{ url: `/og?t=${encodeURIComponent('AI는 책을 권하면서 몇 쪽인지 말하지 않는다')}&s=${encodeURIComponent('도서 질문 52개, AI 6곳의 답을 세어 본 결과')}`, width: 1200, height: 630 }] },
}

export default function Findings() {
  const f = findings()
  const withStats = f.perQ.filter((q) => q.known >= 3).sort((a, b) => b.median - a.median)
  return (
    <>
      <h1 className="qtitle">알아낸 것</h1>
      <p className="meta">측정 주 {weekLabel(WEEK)} · 그림책·만화 질문은 뺐습니다 · <a href={genrank.category} rel="noopener">출처 GenRank.com 도서 및 문학</a></p>
      <section className="finding">
        <h2>답변 {f.length.answers}편 가운데 쪽수를 숫자로 말한 답은 {f.length.withPages}편</h2>
        <p>AI {f.surfaces.length}곳이 이번 주 도서 질문에 한 답을 모두 읽어, “320쪽”, “150페이지”처럼 숫자와 쪽이 붙어 나온 답을 셌습니다. ‘분량’, ‘두께’, ‘금방 읽는’ 같은 말만 있고 숫자가 없는 답은 {f.length.withLengthWord}편입니다. 세는 규칙은 저장소의 <code>scripts/sync.mjs</code>에 있습니다.</p>
        {f.examples.length > 0 && (
          <ul className="quotes">
            {f.examples.map((e, i) => <li key={i}><q>…{e.text}…</q><span className="row-meta"> {e.surfaceName}, <a href={genrank.question(e.q)} rel="noopener">“{e.question}” GenRank.com 질문 페이지</a></span></li>)}
          </ul>
        )}
        <p className="muted">위 문장에는 책의 쪽수가 아니라 “하루 10쪽씩” 같은 조언도 섞여 있습니다. 숫자와 쪽이 함께 나온 답을 가리지 않고 모두 센 값입니다.</p>
      </section>
      <section className="finding">
        <h2>이번 주 권한 책 {f.totalPicked}종 가운데 {f.totalSolo}종은 AI 한 곳만 권했다</h2>
        <p>질문 {f.perQ.length}개에서 AI가 이름을 댄 책을 질문별로 센 뒤 더했습니다. 같은 질문에 두 곳 이상이 함께 권한 책은 {f.totalPicked - f.totalSolo}종입니다. 어느 AI에게 묻느냐에 따라 읽을 책이 달라집니다.</p>
      </section>
      <section className="finding">
        <h2>질문마다 권한 책은 몇 쪽인가</h2>
        {withStats.length === 0
          ? <p className="note">쪽수는 국립중앙도서관 서지에서 확인하는 중입니다. 확인이 끝나면 질문별 가운데값, 가장 두꺼운 책, 대출 기간 안에 끝나는 책 수가 여기에 나옵니다.</p>
          : (
            <table className="tbl">
              <thead><tr><th>질문</th><th>쪽수 가운데값</th><th>가장 두꺼운 책</th><th>14일 안에 끝나는 책</th></tr></thead>
              <tbody>{withStats.map((q) => (
                <tr key={q.slug}><td><Link href={`/q/${q.slug}`}>{q.text}</Link></td><td>{q.median}쪽</td><td>{q.thick ? <Link href={`/b/${encodeURIComponent(q.thick.slug)}`}>{q.thick.title} {q.thick.pages}쪽</Link> : ''}</td><td>{q.known}권 중 {q.fit14}권</td></tr>
              ))}</tbody>
            </table>
          )}
        <p className="muted">14일 기준은 보통 속도(1분에 600자), 하루 20분, 한 쪽 700자로 잡은 넉넉한 셈입니다. 내 속도로 다시 셈하려면 질문을 눌러 보세요.</p>
      </section>
    </>
  )
}
