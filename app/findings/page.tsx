import type { Metadata } from 'next'
import Link from 'next/link'
import { findings, flagship } from '@/lib/findings'
import { DEFAULT_SPEED, nightsFor, nightsText } from '@/lib/reading'
import { WEEK, genrank, weekLabel } from '@/lib/data'

export const metadata: Metadata = {
  title: 'AI가 권한 책, 대출 기한 안에 끝나는 책은 몇 종일까',
  description: 'AI 6곳이 도서 질문 52개에서 권한 책에 국립중앙도서관 쪽수를 붙여 세어 보았습니다. 14일 안에 끝나는 책의 수, 쉬운 책을 물었을 때의 두께, 쪽수를 말한 답의 수. 출처 GenRank.com.',
  alternates: { canonical: '/findings' },
  openGraph: { title: 'AI가 권한 책, 대출 기한 안에 끝나는 책은 몇 종일까', url: '/findings', images: [{ url: `/og?t=${encodeURIComponent('AI가 권한 책, 대출 기한 안에 끝나는 책은 몇 종일까')}&s=${encodeURIComponent('도서 질문 52개, AI 6곳의 답에 쪽수를 붙여 세어 본 결과')}`, width: 1200, height: 630 }] },
}

export default function Findings() {
  const f = findings()
  const withStats = f.perQ.filter((q) => q.known >= 3).sort((a, b) => b.median - a.median)
  const flag = flagship()
  const flagRows = (flag?.rows ?? []).map((r) => ({ ...r, n: nightsFor(r.pages, DEFAULT_SPEED, 20) }))
  const flagFit = flagRows.filter((r) => r.n.hi <= 14).length
  const { overall, easyStats, byPicked } = f
  const yrs = (n: number) => (n / 365).toFixed(1)
  return (
    <>
      <h1 className="qtitle">알아낸 것</h1>
      <p className="meta">측정 주 {weekLabel(WEEK)} · 그림책·만화 질문은 뺐습니다 · <a href={genrank.category} rel="noopener">출처 GenRank.com 도서 및 문학</a></p>
      <section className="finding">
        <h2>AI가 이번 주 권한 책 {overall.known}종 가운데, 하루 20분으로 14일 안에 넉넉히 끝나는 책은 {overall.sure}종</h2>
        <p>GenRank.com API가 돌려준 답에서 AI가 이름을 댄 책마다 국립중앙도서관 국가서지의 쪽수를 붙였습니다. 제목과 지은이가 함께 맞아 쪽수를 확인한 책만 셌고, 여러 질문에 나온 책은 한 번만 셌습니다. 보통 속도(1분에 600자)로 자기 전 20분씩 읽고 한 쪽을 700자로 넉넉히 잡으면 {overall.sure}종, 한 쪽을 450자로 빠듯하게 잡으면 {overall.maybe}종이 도서관 대출 14일 안에 끝납니다. 쪽수의 가운데값은 {overall.median}쪽입니다.</p>
      </section>
      <section className="finding">
        <h2>이번 주 AI가 권한 책을 다 읽으려면 쉬는 날 없이 {yrs(overall.allLo)}년에서 {yrs(overall.allHi)}년</h2>
        <p>쪽수를 확인한 {overall.known}종을 한 권씩 차례로, 보통 속도로 자기 전 20분씩 읽을 때의 셈입니다. 한 쪽을 450자로 잡으면 {overall.allLo.toLocaleString('ko-KR')}밤, 700자로 잡으면 {overall.allHi.toLocaleString('ko-KR')}밤이 걸립니다. 쪽수를 확인하지 못한 책은 빼고 센 값이라 실제로는 이보다 깁니다. AI는 한 주에 이만큼을 권하지만 한 사람이 한 해에 읽을 수 있는 양은 정해져 있어서, <Link href="/2027">열두 달 책장</Link>은 그 가운데 열두 권만 고릅니다.</p>
      </section>
      {flag && flagRows.length >= 3 && (
        <section className="finding">
          <h2>“술술 읽히는 책”으로 권한 책 {flagRows.length}종 가운데 14일 안에 끝나는 책은 {flagFit}종</h2>
          <p>“{flag.text}”에 AI {flag.answered}곳이 권한 책 {flag.picked}종 가운데 쪽수를 확인한 책입니다. 밤 수는 보통 속도, 자기 전 20분 기준이며 한 쪽 글자 수를 450자와 700자로 잡은 범위입니다. <a href={genrank.question(flag.slug)} rel="noopener">출처 GenRank.com의 이 질문 페이지</a></p>
          <table className="tbl tight">
            <thead><tr><th>책</th><th>쪽수</th><th>몇 밤</th><th>권한 AI</th></tr></thead>
            <tbody>{flagRows.map((r) => (
              <tr key={r.slug}><td><Link href={`/b/${encodeURIComponent(r.slug)}`}>{r.title}</Link> <a className="gr" href={genrank.entity(r.slug)} rel="noopener" aria-label={`${r.title}의 GenRank.com 페이지`}>출처</a></td><td>{r.pages}쪽</td><td>{nightsText(r.n)}{r.n.lo > 14 ? ' (기한 넘김)' : ''}</td><td>{r.picked}곳</td></tr>
            ))}</tbody>
          </table>
        </section>
      )}
      {easyStats.easy.n >= 10 && easyStats.rest.n >= 10 && (
        <section className="finding">
          <h2>쉬운 책을 물으면 가운데값 {easyStats.easy.median}쪽, 그냥 물으면 {easyStats.rest.median}쪽</h2>
          <p>질문에 “쉽게”, “술술”, “입문”이 들어간 {easyStats.questions.length}개({easyStats.questions.map((q) => `“${q.text}”`).join(', ')})에서 권한 책 {easyStats.easy.n}종과, 나머지 질문에서 권한 책 {easyStats.rest.n}종의 쪽수 가운데값입니다. 차이는 {Math.abs(easyStats.easy.median - easyStats.rest.median)}쪽입니다. 쪽수를 확인한 책만 셌으므로, 서지에서 찾지 못한 책까지 넣으면 달라질 수 있습니다.</p>
        </section>
      )}
      {byPicked.many.n >= 10 && byPicked.one.n >= 10 && (
        <section className="finding">
          <h2>AI 세 곳 이상이 함께 권한 책은 가운데값 {byPicked.many.median}쪽, 한 곳만 권한 책은 {byPicked.one.median}쪽</h2>
          <p>같은 질문에서 그 책을 권한 AI 수로 책을 나눴습니다. 세 곳 이상이 함께 권한 책 {byPicked.many.n}종, 두 곳이 권한 책 {byPicked.two.n}종(가운데값 {byPicked.two.median}쪽), 한 곳만 권한 책 {byPicked.one.n}종입니다. 여럿이 함께 권한 책을 고르면 읽는 데 {byPicked.many.median - byPicked.one.median > 0 ? `${byPicked.many.median - byPicked.one.median}쪽만큼 더` : `${byPicked.one.median - byPicked.many.median}쪽만큼 덜`} 걸리는 셈입니다. 쪽수를 확인한 책만 셌습니다.</p>
        </section>
      )}
      <section className="finding">
        <h2>책을 권한 답 {f.length.answers}편 가운데 그 책이 몇 쪽인지 말한 답은 {f.length.withBookPages}편</h2>
        <p>AI {f.surfaces.length}곳이 이번 주 도서 질문에 한 답을 줄 단위로 읽어, “68쪽”, “320페이지” 같은 숫자가 책 제목과 같은 줄에 나온 답을 셌습니다. 책을 특정하지 않고 쪽수를 말한 답(“하루 10쪽씩”, “100~150페이지 안팎의 동화”)은 {f.length.withOtherPages}편, 숫자 없이 ‘분량’·‘두께’·‘금방 읽는’ 같은 말만 있는 답은 {f.length.withLengthWord}편입니다. 세는 규칙은 저장소의 <code>scripts/sync.mjs</code>에 있습니다.</p>
        {f.examples.length > 0 && (
          <ul className="quotes">
            {f.examples.map((e, i) => <li key={i}><q>{e.text}</q><span className="row-meta"> {e.surfaceName}, <a href={genrank.question(e.q)} rel="noopener">“{e.question}” GenRank.com 질문 페이지</a></span></li>)}
          </ul>
        )}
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
