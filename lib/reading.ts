// 읽기 속도와 밤 수 계산. 화면 지문으로 잰 속도(분당 글자 수)는 책 한 쪽의 글자 수를 몰라 범위로 낸다.
// 내 책 한 쪽을 직접 잰 속도(분당 쪽 수)는 범위 없이 낸다.
export type Speed =
  | { kind: 'preset'; id: 'slow' | 'mid' | 'fast'; cpm: number }
  | { kind: 'screen'; cpm: number; at: string }
  | { kind: 'page'; secPerPage: number; at: string }

export const PRESETS = {
  slow: { label: '느긋하게', cpm: 400 },
  mid: { label: '보통', cpm: 600 },
  fast: { label: '빠르게', cpm: 900 },
} as const
export const DEFAULT_SPEED: Speed = { kind: 'preset', id: 'mid', cpm: PRESETS.mid.cpm }
// 가정: 단행본 한 쪽의 글자 수(공백 제외). 책마다 다르므로 낮은 값과 높은 값 두 개로 셈한다.
export const CHARS_PER_PAGE = { low: 450, high: 700 }
export const MINUTES = [10, 20, 30, 60] as const

export type Nights = { lo: number; hi: number; minutesLo: number; minutesHi: number; exact: boolean }
export function nightsFor(pages: number, speed: Speed, minutesPerNight: number, fromPage = 0): Nights {
  const left = Math.max(0, pages - fromPage)
  let minutesLo: number, minutesHi: number
  if (speed.kind === 'page') minutesLo = minutesHi = (left * speed.secPerPage) / 60
  else { minutesLo = (left * CHARS_PER_PAGE.low) / speed.cpm; minutesHi = (left * CHARS_PER_PAGE.high) / speed.cpm }
  const n = (m: number) => Math.max(left > 0 ? 1 : 0, Math.ceil(m / minutesPerNight))
  return { lo: n(minutesLo), hi: n(minutesHi), minutesLo, minutesHi, exact: speed.kind === 'page' }
}
// 오늘 밤 읽을 쪽 범위. 남은 쪽을 밤 수로 나눠 올린 만큼(달력 파일의 하루 분량과 같다).
export function tonightPages(pages: number, fromPage: number, nights: number) {
  const per = Math.ceil(Math.max(0, pages - fromPage) / Math.max(1, nights))
  return { from: Math.min(pages, fromPage + 1), to: Math.min(pages, fromPage + per) }
}
export const nightsText = (n: Nights) => (n.lo === n.hi ? `${n.hi}밤` : `${n.lo}~${n.hi}밤`)
export const hoursText = (m: number) => (m < 60 ? `${Math.round(m)}분` : `${(m / 60).toFixed(m < 600 ? 1 : 0)}시간`)
export function speedText(s: Speed) {
  if (s.kind === 'page') return `한 쪽에 ${Math.round(s.secPerPage)}초`
  return `1분에 ${Math.round(s.cpm)}자`
}
export const countChars = (t: string) => t.replace(/\s/g, '').length
export function addDays(d: Date, n: number) { const x = new Date(d); x.setDate(x.getDate() + n); return x }
export const ymd = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`

// 밤마다 읽을 쪽 범위가 든 달력 파일(.ics)
export function buildIcs(opts: { title: string; pages: number; fromPage: number; nights: number; start: Date; minutes: number; url: string }) {
  const { title, pages, fromPage, nights, start, minutes, url } = opts
  const per = Math.ceil((pages - fromPage) / nights)
  const esc = (s: string) => s.replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//sulsul//reading plan//KO', 'CALSCALE:GREGORIAN']
  for (let i = 0; i < nights; i++) {
    const a = fromPage + i * per + 1, b = Math.min(pages, fromPage + (i + 1) * per)
    if (a > pages) break
    const day = addDays(start, i)
    lines.push('BEGIN:VEVENT', `UID:${ymd(day)}-${i}-${encodeURIComponent(title).slice(0, 40)}@sulsul`, `DTSTAMP:${ymd(new Date())}T000000Z`,
      `DTSTART;TZID=Asia/Seoul:${ymd(day)}T220000`, `DURATION:PT${minutes}M`,
      `SUMMARY:${esc(`『${title}』 ${a}~${b}쪽 (${i + 1}/${nights}밤)`)}`, `DESCRIPTION:${esc(`오늘 ${minutes}분, ${a}쪽부터 ${b}쪽까지.\n${url}`)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:읽을 시간', 'TRIGGER:-PT10M', 'END:VALARM', 'END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

// 대출 꾸러미: 밤 수(늦은 쪽) 합이 기한을 넘지 않는 두 권 이상의 조합 가운데 권한 AI 수의 합이 가장 큰 것.
// 합이 같으면 기한을 더 채우는 조합. 후보는 많이 권한 순으로 24권까지만 본다.
export function pickBundle<T extends { hi: number; picked: number }>(items: T[], days: number, maxBooks = 3): T[] {
  const c = items.filter((x) => x.picked > 0 && x.hi > 0 && x.hi <= days).sort((a, b) => b.picked - a.picked || a.hi - b.hi).slice(0, 24)
  let best: T[] = [], bv = 0, bn = 0
  const go = (i: number, cur: T[], v: number, n: number) => {
    if (cur.length >= 2 && (v > bv || (v === bv && n > bn))) { best = cur; bv = v; bn = n }
    if (cur.length === maxBooks) return
    for (let j = i; j < c.length; j++) if (n + c[j].hi <= days) go(j + 1, [...cur, c[j]], v + c[j].picked, n + c[j].hi)
  }
  go(0, [], 0, 0)
  return best
}
// 꾸러미의 책을 차례로 이어 붙인 달력 파일. 앞 책이 끝난 다음 날 다음 책을 시작한다.
export function buildBundleIcs(books: { title: string; pages: number; nights: number; url: string }[], start: Date, minutes: number) {
  const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//sulsul//reading plan//KO', 'CALSCALE:GREGORIAN']
  let day = 0
  for (const b of books) {
    const lines = buildIcs({ title: b.title, pages: b.pages, fromPage: 0, nights: b.nights, start: addDays(start, day), minutes, url: b.url }).split('\r\n')
    out.push(...lines.slice(4, -1)); day += b.nights
  }
  out.push('END:VCALENDAR')
  return out.join('\r\n')
}

// 열두 달 책장: 한 달 안에 끝나는 책 가운데, 들어온 순서(많이 권한 순)를 지키며 분야를 돌아가면서 한 권씩 고른다.
// 고른 책은 짧은 책과 긴 책이 번갈아 오게 놓는다. 1월은 가장 빨리 끝나는 책이다.
export function planYear<T extends { slug: string; hi: number; cat: string }>(items: T[], maxNights = 28, count = 12): T[] {
  const byCat = new Map<string, T[]>()
  for (const x of items) if (x.hi > 0 && x.hi <= maxNights) { if (!byCat.has(x.cat)) byCat.set(x.cat, []); byCat.get(x.cat)!.push(x) }
  const cats = [...byCat.keys()], out: T[] = []
  for (let i = 0; out.length < count && cats.some((c) => byCat.get(c)!.length); i++) { const x = byCat.get(cats[i % cats.length])!.shift(); if (x) out.push(x) }
  const s = [...out].sort((a, b) => a.hi - b.hi), arranged: T[] = []
  for (let l = 0, r = s.length - 1; l <= r; ) { arranged.push(s[l++]); if (l <= r) arranged.push(s[r--]) }
  return arranged
}
// 열두 달 책장의 달력 파일. i번째 책은 그 해 (i+1)월 1일에 시작한다.
export function buildYearIcs(books: { title: string; pages: number; nights: number; url: string }[], year: number, minutes: number) {
  const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//sulsul//reading plan//KO', 'CALSCALE:GREGORIAN']
  books.forEach((b, i) => {
    const lines = buildIcs({ title: b.title, pages: b.pages, fromPage: 0, nights: b.nights, start: new Date(year, i, 1), minutes, url: b.url }).split('\r\n')
    out.push(...lines.slice(4, -1))
  })
  out.push('END:VCALENDAR')
  return out.join('\r\n')
}
