// node --experimental-strip-types --test test/
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildIcs, countChars, nightsFor, nightsText } from '../lib/reading.ts'

test('화면에서 잰 속도는 범위로 나온다', () => {
  const n = nightsFor(300, { kind: 'screen', cpm: 600, at: '' }, 20)
  // 300쪽 × 450자 ÷ 600 = 225분 → 12밤, 300 × 700 ÷ 600 = 350분 → 18밤
  assert.deepEqual([n.lo, n.hi, n.exact], [12, 18, false]); assert.equal(nightsText(n), '12~18밤')
})
test('책 한 쪽으로 잰 속도는 범위가 없다', () => {
  const n = nightsFor(300, { kind: 'page', secPerPage: 60, at: '' }, 30)
  assert.deepEqual([n.lo, n.hi, n.exact], [10, 10, true]); assert.equal(nightsText(n), '10밤')
})
test('책갈피 뒤의 쪽만 센다', () => {
  assert.equal(nightsFor(300, { kind: 'page', secPerPage: 60, at: '' }, 30, 150).hi, 5)
  assert.equal(nightsFor(300, { kind: 'page', secPerPage: 60, at: '' }, 30, 300).hi, 0)
})
test('남은 쪽이 있으면 적어도 하룻밤', () => {
  assert.equal(nightsFor(3, { kind: 'page', secPerPage: 10, at: '' }, 60).hi, 1)
})
test('글자 수는 공백을 빼고 센다', () => { assert.equal(countChars('가 나\n다'), 3) })
test('달력 파일은 밤마다 겹치지 않는 쪽 범위를 준다', () => {
  const ics = buildIcs({ title: '시험', pages: 100, fromPage: 10, nights: 4, start: new Date(2027, 0, 2), minutes: 20, url: 'https://example.test' })
  const sums = ics.split('\r\n').filter((l) => l.startsWith('SUMMARY:'))
  assert.equal(sums.length, 4); assert.match(sums[0], /11~33쪽/); assert.match(sums[3], /80~100쪽/)
  assert.ok(ics.includes('DTSTART;TZID=Asia/Seoul:20270102T220000') && ics.includes('DTSTART;TZID=Asia/Seoul:20270105T220000'))
})

test('오늘 밤 읽을 쪽은 달력 파일의 첫날 분량과 같다', async () => {
  const { tonightPages, buildIcs } = await import('../lib/reading.ts')
  assert.deepEqual(tonightPages(267, 0, 16), { from: 1, to: 17 })
  assert.deepEqual(tonightPages(267, 120, 9), { from: 121, to: 137 })
  assert.deepEqual(tonightPages(100, 100, 1), { from: 100, to: 100 })
  const ics = buildIcs({ title: '시험', pages: 267, fromPage: 120, nights: 9, start: new Date(2027, 0, 2), minutes: 20, url: 'https://example.test' })
  assert.match(ics, /121~137쪽 \(1\/9밤\)/)
})

test('대출 꾸러미는 기한 안에서 AI가 가장 많이 권한 조합을 고른다', async () => {
  const { pickBundle, buildBundleIcs } = await import('../lib/reading.ts')
  const items = [{ id: 'a', hi: 4, picked: 2 }, { id: 'b', hi: 10, picked: 1 }, { id: 'c', hi: 16, picked: 5 }, { id: 'd', hi: 9, picked: 3 }, { id: 'e', hi: 5, picked: 0 }]
  // 14일: c는 혼자서도 넘는다. a+d=13밤(5곳)이 a+b=14밤(3곳)보다 낫다. e는 이번 주에 권한 곳이 없어 뺀다.
  assert.deepEqual(pickBundle(items, 14).map((x) => x.id).sort(), ['a', 'd'])
  assert.deepEqual(pickBundle(items, 7), []) // 두 권이 들어갈 자리가 없으면 꾸러미를 내지 않는다
  assert.ok(pickBundle(items, 30).reduce((s, x) => s + x.hi, 0) <= 30)
  const ics = buildBundleIcs([{ title: '가', pages: 60, nights: 3, url: 'u' }, { title: '나', pages: 100, nights: 4, url: 'u' }], new Date(2027, 0, 2), 20)
  assert.equal(ics.split('BEGIN:VEVENT').length - 1, 7); assert.equal(ics.split('BEGIN:VCALENDAR').length - 1, 1)
  assert.match(ics, /DTSTART;TZID=Asia\/Seoul:20270105T220000\r\n[^]*?『나』 1~25쪽 \(1\/4밤\)/)
})

test('열두 달 책장은 한 달 안에 끝나는 책을 분야를 돌아가며 고르고 1월을 가장 짧은 책으로 연다', async () => {
  const { planYear, buildYearIcs } = await import('../lib/reading.ts')
  const items = [{ slug: 'a', hi: 20, cat: 'x' }, { slug: 'b', hi: 40, cat: 'x' }, { slug: 'c', hi: 5, cat: 'y' }, { slug: 'd', hi: 12, cat: 'x' }, { slug: 'e', hi: 9, cat: 'y' }, { slug: 'f', hi: 28, cat: 'z' }]
  const p = planYear(items, 28, 4)
  assert.equal(p.length, 4); assert.ok(!p.some((x) => x.slug === 'b'))            // 한 달을 넘기는 책은 뺀다
  assert.deepEqual(new Set(p.map((x) => x.cat)), new Set(['x', 'y', 'z']))        // 분야를 돌아가며
  assert.equal(p[0].slug, 'c'); assert.equal(p[1].slug, 'f')                      // 가장 짧은 책, 그다음 가장 긴 책
  assert.equal(planYear(items, 4, 12).length, 0)
  const ics = buildYearIcs([{ title: '가', pages: 40, nights: 2, url: 'u' }, { title: '나', pages: 90, nights: 3, url: 'u' }], 2027, 20)
  assert.match(ics, /DTSTART;TZID=Asia\/Seoul:20270101T220000/); assert.match(ics, /DTSTART;TZID=Asia\/Seoul:20270201T220000/)
  assert.equal(ics.split('BEGIN:VEVENT').length - 1, 5)
})
