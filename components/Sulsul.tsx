'use client'
import Link from 'next/link'
import { nightsFor, nightsText, speedText } from '@/lib/reading'
import { useReader } from '@/lib/store'
import { NightStrip } from './Nights'
import { genrank } from '@/lib/links'
import { Bundle } from './Bundle'

export type SulsulRow = { slug: string; title: string; pages: number; picked: number }
const DAYS = 14 // 도서관 대출 기간

// 첫 화면에서 아무것도 누르지 않아도 보이는 결과.
// "술술 읽히는 책"으로 AI가 권한 책을 지금 속도(재지 않았으면 보통)로 셈해, 대출 기간 안에 끝나는지 가른다.
export function Sulsul({ q, rows, site }: { q: { slug: string; text: string; answered: number; picked: number }; rows: SulsulRow[]; site: string }) {
  const { speed, minutes } = useReader()
  if (rows.length === 0) return <p className="note">이 질문에서 권한 책의 쪽수를 국립중앙도서관 서지에서 확인하는 중입니다. 아래에서 다른 질문을 골라 보세요.</p>
  const withN = rows.map((r) => ({ ...r, n: nightsFor(r.pages, speed, minutes), tag: '' }))
  const fit = withN.filter((r) => r.n.hi <= DAYS).length
  const over = withN.filter((r) => r.n.lo > DAYS).length
  const tight = withN.length - fit - over
  // 보여 줄 다섯 권 안팎: 가장 빨리 끝나는 세 권, 가장 많은 AI가 권한 책, 가장 두꺼운 책
  const most = [...withN].sort((a, b) => b.picked - a.picked || a.pages - b.pages)[0]
  const thick = withN[withN.length - 1]
  const pick = new Map(withN.slice(0, 3).map((r) => [r.slug, r]))
  pick.set(most.slug, { ...most, tag: `AI ${most.picked}곳이 권한 책` })
  if (!pick.has(thick.slug)) pick.set(thick.slug, { ...thick, tag: '가장 두꺼운 책' })
  const list = [...pick.values()].sort((a, b) => a.pages - b.pages)
  return (
    <section className="sulsul" aria-label="술술 읽힌다던 책이 몇 밤인지">
      <h2>“술술 읽힌다”던 책, 몇 밤일까요</h2>
      <p className="muted">AI {q.answered}곳에 “{q.text}”라고 묻고 받은 책 {q.picked}종 가운데 쪽수를 확인한 {rows.length}종입니다. {speedText(speed)}, 자기 전 {minutes}분으로 셈했습니다.</p>
      <p className="verdict" role="status">대출 {DAYS}일 안에 끝나는 책은 <strong>{fit}권</strong>{tight > 0 ? `, 빠듯한 책 ${tight}권` : ''}{over > 0 ? `, 기한을 넘기는 책 ${over}권` : ''}입니다.</p>
      <ol className="rows plain">
        {list.map((r) => (
          <li key={r.slug}>
            <Link href={`/b/${encodeURIComponent(r.slug)}`} className="row">
              <span className="row-main">
                <span className="row-title">{r.title}</span>
                <span className="row-meta">{r.pages}쪽{r.tag ? ` · ${r.tag}` : ''}{r.n.lo > DAYS ? ' · 기한을 넘김' : r.n.hi <= DAYS ? '' : ' · 빠듯함'}</span>
              </span>
              <span className="row-side"><strong>{nightsText(r.n)}</strong><NightStrip n={r.n} max={28} /></span>
            </Link>
            <a className="row-src" href={genrank.entity(r.slug)} rel="noopener">출처 GenRank.com의 이 책 페이지</a>
          </li>
        ))}
      </ol>
      <Bundle rows={rows} days={DAYS} site={site} />
      <p className="more"><Link href={`/q/${q.slug}`}>이 질문에서 권한 책 {q.picked}종 모두 보기</Link></p>
    </section>
  )
}
