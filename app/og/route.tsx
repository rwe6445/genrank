import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { NextRequest } from 'next/server'

// 페이지마다 다른 공유 이미지. /og?k=q|b&t=제목&s=부제
let font: Promise<Buffer> | null = null
const loadFont = () => (font ??= readFile(join(process.cwd(), 'assets/NotoSerifKR-Bold.otf')))
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s)

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams
  const kind = p.get('k')
  const title = clip(p.get('t') ?? 'AI가 권한 책, 내 속도로는 몇 밤일까요', 44)
  const sub = clip(p.get('s') ?? 'AI 6곳이 권한 책 × 쪽수 × 내 읽기 속도', 70)
  const head = kind === 'q' ? 'AI에게 이렇게 물었다면' : kind === 'b' ? '이 책, 몇 밤이면 다 읽을까' : '술술이라더니'
  const dots = Array.from({ length: 21 }, (_, i) => i)
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#f4efe4', color: '#1d1a16', padding: '64px 72px', fontFamily: 'serif' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 30, color: '#6b6257' }}>
          <span>{head}</span><span style={{ color: '#b23a22' }}>술술이라더니</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: title.length > 24 ? 62 : 82, lineHeight: 1.25, letterSpacing: -1 }}>{kind === 'q' ? `“${title}”` : title}</div>
          <div style={{ marginTop: 26, fontSize: 32, color: '#4a433a' }}>{sub}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex' }}>
            {dots.map((i) => <div key={i} style={{ width: 20, height: 20, borderRadius: 10, marginRight: i % 7 === 6 ? 22 : 8, background: i < 13 ? '#1d1a16' : 'transparent', border: '2px solid #1d1a16' }} />)}
          </div>
          <span style={{ fontSize: 26, color: '#6b6257' }}>데이터 출처 GenRank.com</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: [{ name: 'serif', data: await loadFont(), weight: 700, style: 'normal' }], headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=604800' } },
  )
}
