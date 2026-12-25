import { cacheLife } from 'next/cache'
import { connection } from 'next/server'
import { WEEK } from '@/lib/data'

// 서버에서만 GenRank.com API(/runs)를 부른다. 키는 환경 변수에만 둔다.
// 성공한 답만 한 시간 저장한다. 실패는 던져서 저장하지 않는다.
async function latestWeek(): Promise<string> {
  'use cache'
  cacheLife('hours')
  const key = process.env.GENRANK_API_KEY
  if (!key) throw new Error('no_key')
  let res: Response
  try {
    res = await fetch('https://www.genrank.com/api/v2/runs?language=ko&weeks=2', { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(8000) })
  } catch (e) {
    throw new Error(e instanceof Error && e.name === 'TimeoutError' ? 'timeout' : 'upstream')
  }
  if (res.status === 429) throw new Error('quota')
  if (!res.ok) throw new Error('upstream')
  const body = (await res.json()) as { runs: { week_start: string; status: string }[] }
  const run = body.runs.find((r) => r.status === 'completed')
  if (!run) throw new Error('upstream')
  return run.week_start
}

const CODES = new Set(['no_key', 'timeout', 'quota', 'upstream'])
export async function GET() {
  await connection() // 빌드 때 부르지 않고 요청이 올 때만 부른다
  try {
    const latest = await latestWeek()
    return Response.json({ ok: true, latest, snapshot: WEEK, fresh: latest === WEEK })
  } catch (e) {
    const code = e instanceof Error && CODES.has(e.message) ? e.message : 'upstream'
    return Response.json({ ok: false, code }, { status: code === 'no_key' ? 503 : 502 })
  }
}
