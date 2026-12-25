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
