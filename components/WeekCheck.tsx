'use client'
import { useEffect, useState } from 'react'

type R = { ok: true; latest: string; snapshot: string; fresh: boolean } | { ok: false; code: string }
// GenRank.com API에 지금 측정 주를 물어, 화면의 저장본이 최신인지 알린다.
export function WeekCheck() {
  const [s, setS] = useState<'load' | 'slow' | R>('load')
  useEffect(() => {
    const slow = setTimeout(() => setS((v) => (v === 'load' ? 'slow' : v)), 3000)
    const ac = new AbortController(); const kill = setTimeout(() => ac.abort(), 12000)
    fetch('/api/week', { signal: ac.signal }).then((r) => r.json() as Promise<R>).then(setS).catch(() => setS({ ok: false, code: 'network' })).finally(() => { clearTimeout(slow); clearTimeout(kill) })
    return () => { clearTimeout(slow); clearTimeout(kill); ac.abort() }
  }, [])
  if (s === 'load') return <span className="wk-check"> · 최신 측정 주 확인 중</span>
  if (s === 'slow') return <span className="wk-check"> · GenRank.com 응답이 늦습니다. 저장해 둔 측정 주로 보여 드리고 있습니다.</span>
  if (s.ok) return <span className="wk-check"> · {s.fresh ? '방금 확인: 최신 측정 주입니다.' : `새 측정 주(${s.latest})가 나왔습니다. 곧 이 화면에도 반영됩니다.`}</span>
  // 서버에 키를 두지 않은 배포에서는 저장해 둔 측정 주만 보여 준다(옆의 '측정 주' 표기가 그 값이다).
  if (s.code === 'no_key') return <span className="wk-check"> · 저장해 둔 측정 주입니다.</span>
  const why: Record<string, string> = { quota: 'API 호출 한도에 닿아 최신 여부를 확인하지 못했습니다.', timeout: 'GenRank.com 응답이 없어 최신 여부를 확인하지 못했습니다.', network: '연결이 끊겨 최신 여부를 확인하지 못했습니다.' }
  return <span className="wk-check warn"> · {why[s.code] ?? 'GenRank.com API 오류로 최신 여부를 확인하지 못했습니다.'} 아래 내용은 저장해 둔 측정 주 기준입니다.</span>
}
