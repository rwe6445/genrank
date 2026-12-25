'use client'
import { useEffect, useState } from 'react'
import { addDays, buildIcs, hoursText, nightsFor, nightsText, tonightPages } from '@/lib/reading'
import { useReader } from '@/lib/store'
import { NightStrip } from './Nights'

export function Planner({ slug, title, pages, url }: { slug: string; title: string; pages: number; url: string }) {
  const { speed, minutes, marks, setMark } = useReader()
  const mark = marks[slug]?.page ?? 0
  const [draft, setDraft] = useState('')
  const [msg, setMsg] = useState('')
  const n = nightsFor(pages, speed, minutes, mark)
  // 오늘 날짜는 화면이 열린 뒤에만 읽는다(미리 만들어 둔 HTML에는 날짜를 넣지 않는다)
  const [today, setToday] = useState<Date | null>(null)
  useEffect(() => { setToday(new Date()) }, [])
  const end = today ? addDays(today, Math.max(0, n.hi - 1)) : null
  // 오늘 밤 분량: 달력 파일과 같은 셈(남은 쪽을 밤 수로 나눠 올림)
  const tonight = tonightPages(pages, mark, n.hi)
  const save = () => {
    const p = Number(draft)
    if (!Number.isInteger(p) || p < 0 || p > pages) { setMsg(`0부터 ${pages} 사이의 쪽 번호를 넣어 주세요.`); return }
    setMark(slug, p === 0 ? null : p); setDraft(''); setMsg(p >= pages ? '다 읽으셨네요.' : `책갈피를 ${p}쪽에 꽂았습니다. 이 기기에만 저장됩니다.`)
  }
  const download = () => {
    try {
      const ics = buildIcs({ title, pages, fromPage: mark, nights: n.hi, start: new Date(), minutes, url })
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
      a.download = `${title.replace(/[^\p{L}\p{N} ._-]/gu, '').slice(0, 40) || 'reading'}-${n.hi}밤.ics`; a.click(); URL.revokeObjectURL(a.href)
      setMsg(`달력 파일을 받았습니다. 열면 오늘부터 ${n.hi}일 동안 밤 10시에 읽을 쪽이 뜹니다.`)
    } catch { setMsg('이 브라우저에서는 파일을 만들지 못했습니다. 다른 브라우저에서 다시 시도해 주세요.') }
  }
  const share = async () => {
    const text = `『${title}』 ${pages}쪽, 자기 전 ${minutes}분씩 ${nightsText(n)}. 오늘 밤은 ${tonight.from}~${tonight.to}쪽.`
    try {
      if (navigator.share) { await navigator.share({ title: `『${title}』 읽기 계획`, text, url }); return }
      await navigator.clipboard.writeText(`${text} ${url}`)
      setMsg('계획을 복사했습니다. 같이 읽을 사람에게 붙여 넣어 보내세요.')
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') setMsg('이 브라우저에서는 보내기를 쓸 수 없습니다. 주소창의 주소를 복사해 주세요.')
    }
  }
  if (mark >= pages) return (
    <section className="planner"><p className="big">다 읽은 책입니다.</p><button className="btn" onClick={() => { setMark(slug, null); setMsg('') }}>책갈피 빼기</button></section>
  )
  return (
    <section className="planner" aria-label="몇 밤">
      <p className="big"><strong>{nightsText(n)}</strong><span> 자기 전 {minutes}분씩{mark ? `, ${mark}쪽부터` : ''}</span></p>
      <NightStrip n={n} max={84} />
      <p className="tonight">오늘 밤은 <strong>{tonight.from}~{tonight.to}쪽</strong></p>
      <p className="muted">읽는 시간은 모두 {hoursText(n.minutesLo)}{n.exact ? '' : `~${hoursText(n.minutesHi)}`}. {end ? ` 오늘 시작하면 늦어도 ${end.getMonth() + 1}월 ${end.getDate()}일에 끝납니다.` : ''}{n.exact ? '' : ' 한 쪽 글자 수를 몰라 범위로 냈습니다. 책 한 쪽을 직접 재면 범위가 사라집니다.'}</p>
      <div className="speed-actions">
        <button className="btn primary" onClick={download}>밤마다 읽을 쪽을 달력에 넣기</button>
        <button className="btn" onClick={share}>이 계획 보내기</button>
      </div>
      <div className="mark">
        <label htmlFor="mark">책갈피 <input id="mark" inputMode="numeric" pattern="[0-9]*" placeholder={mark ? `${mark}` : '읽은 쪽'} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} /> / {pages}쪽</label>
        <button className="btn" onClick={save}>꽂기</button>
      </div>
      {msg && <p className="note" role="status">{msg}</p>}
    </section>
  )
}

export function Marks({ titles }: { titles: Record<string, { title: string; pages: number }> }) {
  const { marks, speed, minutes } = useReader()
  const list = Object.entries(marks).filter(([s]) => titles[s])
  if (!list.length) return null
  return (
    <section className="marks" aria-label="읽는 중인 책">
      <h2>읽는 중인 책</h2>
      <ul>{list.map(([s, m]) => { const t = titles[s]; const n = nightsFor(t.pages, speed, minutes, m.page); return (
        <li key={s}><a href={`/b/${encodeURIComponent(s)}`}>{t.title}</a><span className="row-meta"> 오늘 밤 {tonightPages(t.pages, m.page, n.hi).from}~{tonightPages(t.pages, m.page, n.hi).to}쪽 · {m.page}/{t.pages}쪽 · 남은 {nightsText(n)}</span></li>) })}</ul>
    </section>
  )
}
