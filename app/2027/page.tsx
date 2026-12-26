import type { Metadata } from 'next'
import { SpeedPanel } from '@/components/Speed'
import { YearPlan } from '@/components/YearPlan'
import { WeekCheck } from '@/components/WeekCheck'
import { yearCandidates } from '@/lib/findings'
import { SITE, SURFACES, WEEK, genrank, weekLabel } from '@/lib/data'

const YEAR = 2027
const TITLE = `${YEAR}년 열두 달 책장: AI가 권한 책을 내 속도로 달마다 한 권`
export const metadata: Metadata = {
  title: TITLE,
  description: `AI ${SURFACES.length}곳이 권한 책 가운데 내 읽기 속도로 한 달 안에 끝나는 책을 분야를 돌아가며 달마다 한 권씩 놓습니다. 열두 달 달력 파일로 받습니다. 출처 GenRank.com.`,
  alternates: { canonical: `/${YEAR}` },
  openGraph: { title: TITLE, url: `/${YEAR}`, images: [{ url: `/og?t=${encodeURIComponent(`${YEAR}년 열두 달 책장`)}&s=${encodeURIComponent('AI가 권한 책을 내 속도로, 달마다 한 권')}`, width: 1200, height: 630 }] },
}

export default function Year() {
  const cands = yearCandidates()
  return (
    <>
      <section className="hero">
        <h1>{YEAR}년 열두 달 책장</h1>
        <p className="lede">새해 독서 계획을 세우는 날 엽니다. AI {SURFACES.length}곳이 권한 책 가운데 내 속도로 한 달 안에 끝나는 책을, 분야를 돌아가며 달마다 한 권씩 놓았습니다. 마음에 들지 않는 달은 같은 분야의 다른 책으로 바꿉니다.</p>
      </section>
      <SpeedPanel compact />
      <YearPlan cands={cands} year={YEAR} site={SITE.url} />
      <p className="muted src"><a href={genrank.category} rel="noopener">출처 GenRank.com 도서 및 문학</a> · 측정 주 {weekLabel(WEEK)}<WeekCheck /> · 쪽수는 국립중앙도서관 국가서지</p>
      <section className="how">
        <h2>고르는 법</h2>
        <p>이번 측정 주에 AI가 권한 책 가운데 쪽수를 확인한 책 {cands.length}종이 후보입니다. 같은 질문에서 더 많은 AI가 권한 책부터, 분야를 한 바퀴씩 돌며 한 권씩 고릅니다. 지금 속도로 28밤(가장 짧은 달) 안에 끝나지 않는 책은 넣지 않습니다. 고른 열두 권은 짧은 책과 긴 책이 번갈아 오게 놓아 1월을 가장 빨리 끝나는 책으로 엽니다. AI가 많이 권했다는 것은 책의 품질이나 판매 순위가 아닙니다.</p>
      </section>
    </>
  )
}
