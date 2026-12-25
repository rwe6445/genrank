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
