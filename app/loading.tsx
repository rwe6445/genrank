// 화면을 넘기는 동안 보이는 자리. 데이터는 저장본이라 대개 바로 지나간다.
export default function Loading() {
  return (
    <section className="hero" aria-busy="true" aria-live="polite">
      <p className="meta">책 목록을 불러오는 중입니다.</p>
    </section>
  )
}
