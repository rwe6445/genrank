'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { buildYearIcs, nightsFor, nightsText, planYear, speedText } from '@/lib/reading'
import { useReader } from '@/lib/store'
import { genrank } from '@/lib/links'
import { NightStrip } from './Nights'

export type YearCand = { slug: string; title: string; pages: number; picked: number; cat: string; catName: string }
const MONTH_NIGHTS = 28 // 어느 달에 놓아도 그 달 안에 끝나도록, 가장 짧은 달에 맞춘다

// 열두 달 책장: AI가 많이 권한 책 가운데 내 속도로 한 달 안에 끝나는 책을 분야를 돌아가며 달마다 한 권씩 놓는다.
// 고른 책은 이 기기에만 저장한다. 달마다 '다른 책'으로 같은 분야의 다음 책으로 바꿀 수 있다.
export function YearPlan({ cands, year, site }: { cands: YearCand[]; year: number; site: string }) {
  const { speed, minutes, plan, setPlan } = useReader()
  const [msg, setMsg] = useState('')
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  const withN = cands.map((c) => { const n = nightsFor(c.pages, speed, minutes); return { ...c, n, hi: n.hi } })
  const bySlug = new Map(withN.map((c) => [c.slug, c]))
  const auto = planYear(withN, MONTH_NIGHTS, 12)
  // 저장해 둔 책장이 있으면 그대로 쓴다. 단, 지금 속도로 한 달을 넘기는 책이나 이번 주 데이터에 없는 책은 자동으로 고른 책으로 되돌린다.
  const saved = ready && plan && plan.length === auto.length ? plan.map((s, i) => { const c = bySlug.get(s); return c && c.hi <= MONTH_NIGHTS ? c : auto[i] }) : null
  const list = saved ?? auto
  if (list.length === 0) return <p className="empty">지금 속도로 한 달 안에 끝나는 책을 찾지 못했습니다. 하루 읽는 시간을 늘리면 책장이 채워집니다.</p>
  const total = list.reduce((s, b) => s + b.hi, 0)
  const swap = (i: number) => {
    const used = new Set(list.map((b) => b.slug))
    const pool = withN.filter((c) => c.cat === list[i].cat && c.hi <= MONTH_NIGHTS)
    const at = pool.findIndex((c) => c.slug === list[i].slug)
    const next = [...pool.slice(at + 1), ...pool.slice(0, Math.max(0, at))].find((c) => !used.has(c.slug))
    if (!next) { setMsg(`${list[i].catName} 분야에는 한 달 안에 끝나는 다른 책이 없습니다.`); return }
    setPlan(list.map((b, j) => (j === i ? next.slug : b.slug))); setMsg('')
  }
  const books = () => list.map((b) => ({ title: b.title, pages: b.pages, nights: b.hi, url: `${site}/b/${encodeURIComponent(b.slug)}` }))
  const download = () => {
    try {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([buildYearIcs(books(), year, minutes)], { type: 'text/calendar;charset=utf-8' }))
      a.download = `${year}년 열두 달 책장.ics`; a.click(); URL.revokeObjectURL(a.href)
      setMsg(`달력 파일을 받았습니다. ${year}년 달마다 1일부터, 밤 10시에 그날 읽을 쪽이 뜹니다.`)
    } catch { setMsg('이 브라우저에서는 파일을 만들지 못했습니다. 책을 하나씩 열어 달력에 넣어 주세요.') }
  }
  const share = async () => {
    const text = `${year}년 열두 달 책장 (자기 전 ${minutes}분): ` + list.map((b, i) => `${i + 1}월 『${b.title}』`).join(', ')
    try {
      if (navigator.share) { await navigator.share({ title: `${year}년 열두 달 책장`, text, url: `${site}/${year}` }); return }
      await navigator.clipboard.writeText(`${text} ${site}/${year}`); setMsg('책장을 복사했습니다. 같이 읽을 사람에게 붙여 넣어 보내세요.')
    } catch (e) { if ((e as Error)?.name !== 'AbortError') setMsg('이 브라우저에서는 보내기를 쓸 수 없습니다. 주소창의 주소를 복사해 주세요.') }
  }
  return (
    <section className="year" aria-label={`${year}년 열두 달 책장`}>
      <p className="verdict" role="status">{speedText(speed)}, 자기 전 {minutes}분씩이면 {year}년에 <strong>{list.length}권</strong>을 읽습니다. 읽는 밤은 모두 {total}밤, 쉬는 밤이 {Math.max(0, 365 - total)}밤 남습니다.</p>
      <ol className="rows plain months">
        {list.map((b, i) => (
          <li key={`${i}-${b.slug}`}>
            <Link href={`/b/${encodeURIComponent(b.slug)}`} className="row">
              <span className="row-main">
                <span className="month">{i + 1}월 · {b.catName}</span>
                <span className="row-title">{b.title}</span>
                <span className="row-meta">{b.pages}쪽 · AI {b.picked}곳이 권함</span>
              </span>
              <span className="row-side"><strong>{nightsText(b.n)}</strong><NightStrip n={b.n} max={28} /></span>
            </Link>
            <a className="row-src" href={genrank.entity(b.slug)} rel="noopener">출처 GenRank.com의 이 책 페이지</a>
            <button className="swap" onClick={() => swap(i)} aria-label={`${i + 1}월 책을 같은 분야의 다른 책으로 바꾸기`}>다른 책</button>
          </li>
        ))}
      </ol>
      <div className="actions">
        <button className="btn primary" onClick={download}>열두 달을 달력에 넣기</button>
        <button className="btn" onClick={share}>이 책장 보내기</button>
        {saved && <button className="btn" onClick={() => { setPlan(null); setMsg('AI가 많이 권한 순으로 다시 골랐습니다.') }}>처음 고른 대로</button>}
      </div>
      {msg && <p className="note" role="status">{msg}</p>}
    </section>
  )
}
