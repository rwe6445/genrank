import type { Metadata } from 'next'
import { CHARS_PER_PAGE, PRESETS } from '@/lib/reading'
import { GENERATED_AT, METHODOLOGY, QUESTIONS, SEOJI_CHECKED, SURFACES, WEEK, WINDOW, genrank, weekLabel } from '@/lib/data'

export const metadata: Metadata = { title: '셈하는 법과 데이터 출처', description: '밤 수를 어떻게 셈하는지, 어떤 데이터를 어디서 가져오는지, 무엇을 가정했는지 적었습니다.', alternates: { canonical: '/about' } }

export default function About() {
  return (
    <article className="prose">
      <h1 className="qtitle">셈하는 법</h1>
      <h2>밤 수</h2>
      <p>읽는 시간(분) = 쪽수 × 한 쪽 글자 수 ÷ 내 속도(1분에 읽는 글자 수). 밤 수 = 읽는 시간 ÷ 자기 전에 읽는 분, 올림.</p>
      <p>책 한 쪽의 글자 수는 책마다 다릅니다. 화면에서 속도를 쟀거나 어림값을 골랐을 때는 한 쪽 {CHARS_PER_PAGE.low}자와 {CHARS_PER_PAGE.high}자 두 가지로 셈해 “9~14밤”처럼 범위로 보여 드립니다. 이 두 값은 가정입니다. 들고 있는 책 한 쪽을 직접 재면 글자 수 가정이 필요 없어 범위가 사라집니다.</p>
      <p>재지 않고 고르는 어림값은 느긋하게 {PRESETS.slow.cpm}자, 보통 {PRESETS.mid.cpm}자, 빠르게 {PRESETS.fast.cpm}자입니다. 통계가 아니라 고르기 쉽게 둔 값이니 30초 재기를 권합니다.</p>
      <p>그림책과 만화는 글자 수로 읽는 시간을 셈하기 어려워 밤 수를 내지 않습니다.</p>
      <h2>데이터</h2>
      <ul>
        <li><a href={genrank.home} rel="noopener">출처 GenRank.com</a> API v2. 도서 및 문학 질문 {QUESTIONS.length}개에 AI {SURFACES.length}곳({SURFACES.map((s) => s.short).join(', ')})이 한 답에서 책 이름과 언급 횟수를 가져옵니다. 측정 주 {weekLabel(WEEK)}, 4주 합계는 {WINDOW.from}~{WINDOW.to}, 측정 방법 버전 {METHODOLOGY}. 받아 온 시각 {GENERATED_AT.slice(0, 16).replace('T', ' ')} UTC.</li>
        <li>쪽수는 국립중앙도서관 국가서지 LOD(소장 종이책의 형태사항)에서, 거기 아직 없는 최근 책은 ISBN 서지정보 Open API에서 가져옵니다. {SEOJI_CHECKED ? `확인일 ${SEOJI_CHECKED}.` : '확인 작업 중입니다.'} 제목이 같고, 서지의 지은이가 AI 답변에 나온 지은이와 맞는 책만 넣습니다. 판이 여럿이면 큰글자책·어린이판 등을 빼고 가운데값을 씁니다. 여러 권으로 나뉜 책과 판마다 쪽수가 크게 다른 책은 넣지 않습니다.</li>
        <li>속도 재는 글은 현진건 「운수 좋은 날」(1924) 첫머리, 위키문헌 수록본입니다.</li>
      </ul>
      <h2>갱신</h2>
      <p>GenRank.com은 한국 지수를 주마다 새로 잽니다. 이 사이트는 응답을 저장해 두고 쓰며, 새 측정 주가 완료되면 다시 받아 옵니다. 첫 화면은 열릴 때마다 최신 측정 주인지 GenRank.com API에 물어 알려 드립니다.</p>
      <h2>알아 둘 점</h2>
      <ul>
        <li>AI가 자주 권했다는 것은 책의 품질이나 판매 순위가 아닙니다.</li>
        <li>AI가 말한 제목이 실제 책과 다르거나 서지에서 찾지 못하면 ‘쪽수 확인 전’으로 둡니다. 짐작으로 채우지 않습니다.</li>
        <li>단편을 묻는 질문은 밤 수를 내지 않습니다. 같은 제목의 책이 작품집이기 때문입니다.</li>
        <li>읽는 속도와 책갈피는 이 기기의 브라우저에만 저장하고 서버로 보내지 않습니다.</li>
      </ul>
    </article>
  )
}
