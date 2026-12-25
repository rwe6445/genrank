'use client'
import Link from 'next/link'
import { useState } from 'react'
import { nightsFor, nightsText } from '@/lib/reading'
import { useReader } from '@/lib/store'
import { NightStrip } from './Nights'
import { genrank } from '@/lib/links'
import { Bundle } from './Bundle'

export type Row = { slug: string; title: string; picked: number; m4: number; pages: number | null }
const DEADLINES = [{ v: 0, label: '기한 없음' }, { v: 14, label: '도서관 대출 14일 안에' }, { v: 30, label: '한 달 안에' }]

export function BookList({ rows, of, picture, site }: { rows: Row[]; of: number; picture: boolean; site: string }) {
  const { speed, minutes } = useReader()
  const [deadline, setDeadline] = useState(0)
  // 이 서비스의 물음은 '어느 책이 먼저 끝나나'이므로 기본 순서는 얇은 책부터다. 밤 수를 내지 않는 그림책·만화만 AI가 권한 순.
  const [sort, setSort] = useState<'ai' | 'short'>(picture ? 'ai' : 'short')
  const [all, setAll] = useState(false)
  const withN = rows.map((r) => ({ ...r, n: r.pages && !picture ? nightsFor(r.pages, speed, minutes) : null }))
  let list = withN
  if (deadline) list = list.filter((r) => r.n && r.n.hi <= deadline)
  if (sort === 'short') list = [...list].sort((a, b) => (a.pages ?? 1e9) - (b.pages ?? 1e9) || b.picked - a.picked)
  const known = withN.filter((r) => r.n)
  const fit = deadline ? known.filter((r) => r.n!.hi <= deadline).length : 0
  const shown = all ? list : list.slice(0, 20)
  return (
    <div className="booklist">
      {!picture && (
        <div className="controls">
          <label>기한 <select value={deadline} onChange={(e) => setDeadline(Number(e.target.value))}>{DEADLINES.map((d) => <option key={d.v} value={d.v}>{d.label}</option>)}</select></label>
          <label>순서 <select value={sort} onChange={(e) => setSort(e.target.value as 'ai' | 'short')}><option value="short">빨리 끝나는 책부터</option><option value="ai">AI가 많이 권한 순</option></select></label>
        </div>
      )}
      {deadline > 0 && (
        <p className="verdict" role="status">쪽수를 확인한 {known.length}권 가운데 하루 {minutes}분으로 {deadline}일 안에 끝나는 책은 <strong>{fit}권</strong>입니다.</p>
      )}
      {deadline > 0 && !picture && <Bundle rows={rows.flatMap((r) => (r.pages ? [{ slug: r.slug, title: r.title, pages: r.pages, picked: r.picked }] : []))} days={deadline} site={site} />}
      {list.length === 0 && <p className="empty">조건에 맞는 책이 없습니다. 기한을 늘리거나 하루 읽는 시간을 바꿔 보세요.</p>}
      <ol className="rows">
        {shown.map((r) => (
          <li key={r.slug}>
            <Link href={`/b/${encodeURIComponent(r.slug)}`} className="row">
              <span className="row-main">
                <span className="row-title">{r.title}</span>
                <span className="row-meta">{r.picked > 0 ? `AI ${of}곳 중 ${r.picked}곳이 권함` : '이번 주에는 안 나옴'} · 4주 {r.m4}회</span>
              </span>
              <span className="row-side">
                {r.n ? (<><strong>{nightsText(r.n)}</strong><span className="row-meta">{r.pages}쪽</span><NightStrip n={r.n} max={28} /></>)
                  : r.pages ? <span className="row-meta">{r.pages}쪽</span> : <span className="row-meta pending">쪽수 확인 전</span>}
              </span>
            </Link>
            <a className="row-src" href={genrank.entity(r.slug)} rel="noopener">출처 GenRank.com의 이 책 페이지</a>
          </li>
        ))}
      </ol>
      {!all && list.length > shown.length && <button className="btn" onClick={() => setAll(true)}>나머지 {list.length - shown.length}권 더 보기</button>}
    </div>
  )
}
