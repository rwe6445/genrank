'use client'

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="hero">
      <h1>화면을 그리다 멈췄습니다</h1>
      <p className="lede">저장해 둔 측정 데이터를 읽는 중에 문제가 생겼습니다. 다시 시도해도 같으면 잠시 뒤에 와 주세요.</p>
      <p><button className="btn primary" onClick={reset}>다시 시도</button></p>
    </section>
  )
}
