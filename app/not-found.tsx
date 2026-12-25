import Link from 'next/link'

export default function NotFound() {
  return (
    <section className="hero">
      <h1>이 주소에는 책이 없습니다</h1>
      <p className="lede">측정 주가 바뀌면서 AI 답변에서 빠진 책이거나, 주소가 잘못 적혔습니다.</p>
      <p><Link className="btn primary" href="/">질문 목록으로</Link></p>
    </section>
  )
}
