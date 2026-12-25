import type { Nights } from '@/lib/reading'

// 밤 수를 점으로 찍는다. 이레마다 띄운다. 범위일 때 늦은 쪽은 빈 점.
export function NightStrip({ n, max = 42 }: { n: Nights; max?: number }) {
  const shown = Math.min(n.hi, max)
  return (
    <span className="strip" aria-hidden="true">
      {Array.from({ length: shown }, (_, i) => <i key={i} className={`${i < n.lo ? 'on' : 'maybe'}${i % 7 === 6 ? ' wk' : ''}`} />)}
      {n.hi > max && <b>+{n.hi - max}</b>}
    </span>
  )
}
