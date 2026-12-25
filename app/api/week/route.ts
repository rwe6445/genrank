import { connection } from 'next/server'
import { WEEK } from '@/lib/data'

// 서버에서만 GenRank.com API(/runs)를 부른다. 키는 환경 변수에만 둔다.
// 성공한 답은 CDN이 한 시간 동안 대신 돌려주므로 API는 한 시간에 한 번쯤만 불린다. 실패한 답은 저장하지 않는다.
const fail = (code: 'no_key' | 'timeout' | 'quota' | 'upstream', status: number) =>
  Response.json({ ok: false, code }, { status, headers: { 'Cache-Control': 'no-store' } })

export async function GET() {
  await connection() // 빌드 때 부르지 않고 요청이 올 때만 부른다
  const key = process.env.GENRANK_API_KEY
  // 키를 두지 않은 배포는 오류가 아니라 '확인하지 않음'이다. 화면은 저장해 둔 측정 주만 보여 준다.
  if (!key) return fail('no_key', 200)
  let res: Response
  try {
    res = await fetch('https://www.genrank.com/api/v2/runs?language=ko&weeks=2', { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(8000), cache: 'no-store' })
  } catch (e) {
    return fail(e instanceof Error && e.name === 'TimeoutError' ? 'timeout' : 'upstream', 504)
  }
  if (res.status === 429) return fail('quota', 502)
  if (!res.ok) return fail('upstream', 502)
  const body = (await res.json()) as { runs?: { week_start: string; status: string }[] }
  const latest = body.runs?.find((r) => r.status === 'completed')?.week_start
  if (!latest) return fail('upstream', 502)
  return Response.json({ ok: true, latest, snapshot: WEEK, fresh: latest === WEEK }, { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } })
}
