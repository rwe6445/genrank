'use client'
import { useState } from 'react'
import { buildBundleIcs, nightsFor, nightsText, pickBundle } from '@/lib/reading'
import { useReader } from '@/lib/store'

export type BundleRow = { slug: string; title: string; pages: number; picked: number }

// 대출 꾸러미: 한 번 빌려 기한 안에 다 읽을 수 있는 책 조합 가운데 AI가 가장 많이 권한 책들.
// 밤 수는 늦은 쪽(넉넉히 잡은 값)으로 더한다. 얇은 책부터 읽는 순서로 달력 파일을 만든다.
export function Bundle({ rows, days, site }: { rows: BundleRow[]; days: number; site: string }) {
  const { speed, minutes } = useReader()
  const [msg, setMsg] = useState('')
  const withN = rows.map((r) => { const n = nightsFor(r.pages, speed, minutes); return { ...r, n, hi: n.hi } })
  const picked = pickBundle(withN, days).sort((a, b) => a.hi - b.hi)
  if (picked.length < 2) return null
  const total = picked.reduce((s, b) => s + b.hi, 0)
  const download = () => {
    try {
      const ics = buildBundleIcs(picked.map((b) => ({ title: b.title, pages: b.pages, nights: b.hi, url: `${site}/b/${encodeURIComponent(b.slug)}` })), new Date(), minutes)
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
      a.download = `대출 꾸러미 ${picked.length}권-${total}밤.ics`; a.click(); URL.revokeObjectURL(a.href)
      setMsg(`달력 파일을 받았습니다. 오늘부터 ${total}일 동안 밤 10시에 그날 읽을 책과 쪽이 뜹니다.`)
    } catch { setMsg('이 브라우저에서는 파일을 만들지 못했습니다. 책을 하나씩 열어 달력에 넣어 주세요.') }
  }
  return (
    <section className="bundle" aria-label="대출 꾸러미">
      <h3>대출 {days}일 꾸러미</h3>
      <p>한 번 빌려 {days}일 안에 다 읽을 수 있는 조합 가운데 AI가 가장 많이 권한 책 {picked.length}권입니다. 얇은 책부터 읽습니다.</p>
      <ol>
        {picked.map((b) => <li key={b.slug}><a href={`/b/${encodeURIComponent(b.slug)}`}>{b.title}</a> <span className="row-meta">{b.pages}쪽 · {nightsText(b.n)} · AI {b.picked}곳</span></li>)}
      </ol>
      <p className="bundle-sum">자기 전 {minutes}분씩, 늦어도 <strong>{total}밤</strong>에 {picked.length}권을 마칩니다.</p>
      <button className="btn" onClick={download}>꾸러미를 달력에 넣기</button>
      {msg && <p className="note" role="status">{msg}</p>}
    </section>
  )
}
