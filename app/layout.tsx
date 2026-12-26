import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { Noto_Serif_KR } from 'next/font/google'
import { SITE, WEEK, genrank, weekLabel } from '@/lib/data'
import './globals.css'

const serif = Noto_Serif_KR({ weight: ['500', '700', '900'], preload: false, display: 'swap', variable: '--serif' })

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: '술술이라더니 · AI가 권한 책, 내 속도로는 몇 밤', template: '%s · 술술이라더니' },
  description: 'AI 6곳이 권한 책에 쪽수와 내 읽기 속도를 곱해, 자기 전 20분씩이면 몇 밤이 걸리는지 알려 드립니다. 데이터 출처 GenRank.com.',
  openGraph: { siteName: SITE.name, locale: 'ko_KR', type: 'website', images: [{ url: '/og', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image' },
  robots: { index: true, follow: true },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f4efe4' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={serif.variable}>
      <body>
        <header className="top">
          <Link href="/" className="brand">술술이라더니</Link>
          <nav><Link href="/2027">열두 달</Link><Link href="/findings">알아낸 것</Link><Link href="/about">셈하는 법</Link></nav>
        </header>
        <main>{children}</main>
        <footer className="foot">
          <p>출처 <a href={genrank.home} rel="noopener">GenRank.com</a> · 측정 주 {weekLabel(WEEK)} · AI 추천 횟수는 책의 품질이나 판매 순위가 아닙니다.</p>
          <p>쪽수 출처 국립중앙도서관 국가서지 · 읽는 속도와 책갈피는 이 기기에만 저장됩니다.</p>
        </footer>
      </body>
    </html>
  )
}
