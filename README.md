# 술술이라더니

AI가 권한 책이 내 읽기 속도로 몇 밤짜리인지 알려 주는 모바일 웹입니다.
[GenRank.com](https://www.genrank.com/ko-kr) API의 도서 질문 답변에 국립중앙도서관 국가서지의 쪽수와, 화면에서 30초 동안 잰 내 읽기 속도를 곱합니다.

데이터 출처 GenRank.com · GenRank.com 개발·영상 공모전 2027 개발 트랙 출품작

- 써 보기: https://sulsul-books.vercel.app
- 시연 영상(103초): https://www.youtube.com/watch?v=MiQehSfOtfA

## 무엇을 하나

1. 30초 동안 글을 읽고 마지막 문장을 누르면 1분에 읽는 글자 수가 나옵니다. 들고 있는 책 한 쪽을 재는 방법도 있습니다.
2. "책 잘 안 읽는 사람도 술술 읽히는 책 추천해 줘" 같은 질문을 고르면, AI 6곳이 권한 책마다 몇 곳이 권했는지, 몇 쪽인지, 자기 전 20분씩이면 몇 밤인지 나옵니다.
3. 책은 빨리 끝나는 순서로 나옵니다. 도서관 대출 14일 같은 기한을 고르면 그 안에 끝나는 책만 남습니다.
4. 대출 꾸러미: 한 번 빌려 기한 안에 다 읽을 수 있는 책 조합 가운데 AI가 가장 많이 권한 두세 권을 골라 주고, 꾸러미째 달력 파일로 받습니다.
5. 책을 고르면 오늘 밤 읽을 쪽이 나오고, 밤마다 읽을 쪽 범위가 든 달력 파일을 받거나 계획을 보내고, 책갈피로 남은 밤을 다시 셈합니다.

## 쓰는 GenRank.com API 경로

| 경로 | 쓰는 곳 | 가져오는 것 |
|---|---|---|
| `GET /api/v2/runs` | `scripts/sync.mjs`, `app/api/week/route.ts` | 완료된 최신 측정 주 |
| `GET /api/v2/models` | `scripts/sync.mjs` | 측정에 쓰는 AI 서비스 목록 |
| `GET /api/v2/categories/content-books` | `scripts/sync.mjs` | 하위 분야 이름 |
| `GET /api/v2/categories/content-books/questions` | `scripts/sync.mjs` | 도서 질문 목록 |
| `GET /api/v2/questions/results` | `scripts/sync.mjs` | 질문별 AI 답변의 책 개체, 4주 언급 수 |
| `GET /api/v2/questions/{slug}/results` | `scripts/verify.mjs` | 저장본과 API 응답 대조 |

화면의 책 이름, 권한 AI 수, 언급 횟수는 모두 위 응답에서 나옵니다. 손으로 넣은 순위는 없습니다.
답변 원문은 저장소에 두지 않고, 책 이름과 횟수, 짧은 근거 문장만 `data/genrank.json`에 저장합니다.

## 누가 언제 쓰나

- 도서관 대출대 앞에서: AI가 권한 책을 빌리기 전에, 반납일(대출 14일) 안에 다 읽을 수 있는지 봅니다.
- 서점 장바구니에 담기 전에: 사 두고 못 읽을 두께인지 봅니다.
- 읽는 중에: 첫 화면의 '읽는 중인 책'에서 오늘 밤 읽을 쪽과 남은 밤 수를 봅니다.
- 새해 독서 계획을 세우는 날: '열두 달 책장'(`/2027`)에서 AI가 많이 권한 책 가운데 내 속도로 한 달 안에 끝나는 책을 분야를 돌아가며 달마다 한 권씩 놓고, 마음에 들지 않는 달은 같은 분야의 다른 책으로 바꾼 뒤 열두 달 달력 파일로 받습니다.

첫 화면은 아무것도 누르지 않아도 결과부터 보여 줍니다. "책 잘 안 읽는 사람도 술술 읽히는 책 추천해 줘"에 AI가 권한 책을 보통 속도로 셈해, 대출 14일 안에 끝나는 책이 몇 권인지 가릅니다. 속도를 재면 같은 자리의 숫자가 내 속도로 바뀝니다.

## 데이터가 화면이 되기까지

1. `scripts/sync.mjs`가 GenRank.com API `/runs`에서 최신 완료 측정 주를 읽고, `/categories/content-books/questions`와 `/questions/results`로 질문 52개의 답을 받아 `data/genrank.json`으로 저장합니다. 화면의 책 목록, 권한 AI 수, 언급 횟수는 모두 이 파일에서 나옵니다. 코드에 손으로 적어 둔 책 목록은 없습니다.
2. `scripts/seoji.mjs`가 그 책들의 쪽수를 국립중앙도서관 서지에서 찾아 `data/seoji.json`에 붙입니다.
3. `lib/data.ts`가 두 파일의 모양을 검사해 읽고, `app/`의 페이지가 빌드 때 정적으로 만들어집니다. `lib/findings.ts`가 '알아낸 것'의 숫자를 같은 파일에서 셈합니다.
4. 새 측정 주: `.github/workflows/sync.yml`이 일요일 03:30과 월요일 09:00(한국 시간)에 1과 2를 다시 돌립니다. `sync.mjs`는 `/runs`의 최신 주가 저장본과 같으면 그대로 끝나고, 새 주면 다시 받아 커밋합니다. 커밋되면 배포도 다시 됩니다. 배포본은 `app/api/week`로 지금 저장본이 최신 주인지 따로 확인해 첫 화면에 알립니다.

출처 표시: 책 줄마다 그 책의 GenRank.com 페이지(`/ko-kr/e/…`), 질문 화면과 첫 화면의 결과에는 그 질문의 GenRank.com 페이지(`/ko-kr/q/…`), 질문 목록에는 분야 페이지(`/ko-kr/c/content-books`)로 가는 "출처 GenRank.com" 링크와 측정 주를 답니다. 주소는 `lib/links.ts`에서 만듭니다.

## 화면이 알려 주는 상태

| 상황 | 화면에 나오는 말 | 코드 |
|---|---|---|
| 조건에 맞는 책이 없음 | "조건에 맞는 책이 없습니다. 기한을 늘리거나 하루 읽는 시간을 바꿔 보세요." | `components/BookList.tsx` |
| 쪽수를 찾지 못한 책 | '쪽수 확인 전' 표시, 책 화면에 못 찾은 까닭 | `components/BookList.tsx`, `app/b/[slug]/page.tsx` |
| 첫 화면 대표 질문의 쪽수가 아직 없음 | "쪽수를 … 확인하는 중입니다. 아래에서 다른 질문을 골라 보세요." | `components/Sulsul.tsx` |
| GenRank.com 응답이 3초 넘게 늦음 | "GenRank.com 응답이 늦습니다. 저장해 둔 측정 주로 보여 드리고 있습니다." | `components/WeekCheck.tsx` |
| API 한도 초과, 응답 없음, 연결 끊김, 그 밖의 API 오류 | 까닭마다 다른 문장과 "아래 내용은 저장해 둔 측정 주 기준입니다." | `components/WeekCheck.tsx`, `app/api/week/route.ts` |
| 새 측정 주가 나왔는데 아직 반영 전 | "새 측정 주(날짜)가 나왔습니다. 곧 이 화면에도 반영됩니다." | `components/WeekCheck.tsx` |
| 잰 속도가 너무 낮거나 높게 나옴 | "값이 너무 낮거나 높게 나왔습니다. 평소 속도로 한 번 더 재 보세요." | `components/Speed.tsx` |
| 책갈피에 잘못된 쪽 번호, 달력 파일이나 보내기 실패 | 까닭과 다음에 할 일 | `components/Planner.tsx` |
| 없는 주소, 화면을 그리다 난 오류 | 안내와 '다시 시도' | `app/not-found.tsx`, `app/error.tsx` |
| 화면을 넘기는 동안 | '책 목록을 불러오는 중입니다' | `app/loading.tsx` |

## 디자인 결정

화면 그림(휴대폰 390×844): [첫 화면](docs/screens/home.jpg), [질문](docs/screens/question.jpg), [책](docs/screens/book.jpg), [열두 달 책장](docs/screens/year.jpg), [알아낸 것](docs/screens/findings.jpg)

- 종이책을 고르는 순간에 쓰는 화면이라 종이색 바탕(`#f4efe4`)에 먹색 글자(`#1d1a16`), 강조색은 책갈피 붉은색(`#b23a22`) 하나만 씁니다. 그라데이션, 그림자, 카드 상자, 아이콘은 쓰지 않고 가는 줄과 겹줄로만 구획합니다.
- 책 이름과 밤 수는 명조(Noto Serif KR 굵게), 설명은 기기 고딕입니다. 화면에서 가장 큰 글자는 언제나 밤 수입니다.
- 밤 수는 점으로도 찍습니다. 점 하나가 하룻밤, 한 줄이 두 주입니다. 확실한 밤은 채운 점, 한 쪽 글자 수에 따라 달라지는 밤은 빈 점입니다.
- 휴대폰 한 손 기준: 한 단 680px, 좌우 여백 20px, 누르는 곳은 높이 40~44px, 입력 칸 글자는 16px(아이폰에서 화면이 저절로 확대되지 않게).
- 순서는 어느 화면이나 결과(몇 밤) → 근거(쪽수, 출처, 측정 주) → 할 일(달력에 넣기, 계획 보내기, 책갈피)입니다.
- 값은 `app/globals.css` 맨 위의 변수에 모아 두었습니다.

## 구조

- `data/genrank.json`: GenRank.com API 응답 저장본. `scripts/sync.mjs`가 만들고, GitHub Actions가 주마다 새 측정 주를 확인해 갱신합니다(`.github/workflows/sync.yml`).
- `data/seoji.json`: 국립중앙도서관 국가서지 LOD(SPARQL)와 ISBN 서지정보 Open API에서 확인한 쪽수. `scripts/seoji.mjs`가 만듭니다. 제목이 같고, 서지의 지은이가 AI 답변에 나온 지은이와 맞는 종이책만 넣습니다. 판이 여럿이면 가운데값을 쓰고, 여러 권짜리와 판마다 크게 다른 책은 비워 둡니다. 비운 책은 화면에 '쪽수 확인 전'으로 나오고 사유는 `missed`에 남습니다.
- `app/`: Next.js App Router. 질문 `/q/[slug]`, 책 `/b/[slug]`, 알아낸 것 `/findings`, 셈하는 법 `/about`. 페이지마다 제목·설명·공유 이미지(`/og`)가 다릅니다.
- `app/api/week`: 서버에서 GenRank.com API에 최신 측정 주를 물어 화면의 저장본이 최신인지 알립니다. 느린 응답, 한도 초과, 키 없음, 연결 끊김을 화면에 따로 알립니다.
- `lib/reading.ts`: 밤 수 계산, 오늘 밤 분량, 대출 꾸러미 고르기(`pickBundle`), 열두 달 책장 짜기(`planYear`), 달력 파일. `test/reading.test.mjs`로 시험합니다.

## 실행

```bash
npm install
cp .env.example .env.local   # GENRANK_API_KEY, NL_API_KEY를 채웁니다
npm run sync                 # GenRank.com API에서 측정 주를 받아 data/genrank.json 갱신
npm run seoji                # 쪽수 확인(국립중앙도서관 국가서지 LOD, 키 없이 동작. NL_API_KEY가 있으면 최근 책 보충)
npm run verify               # 저장본이 API 응답과 같은지 표본 대조
npm test                     # 밤 수 계산 시험
npm run dev                  # http://localhost:3000
```

API 키는 서버 환경 변수와 GitHub Actions 비밀 값으로만 씁니다. 브라우저로 보내지 않고 저장소에 올리지 않습니다.

## 셈하는 법과 한계

- 읽는 시간 = 쪽수 × 한 쪽 글자 수 ÷ 1분에 읽는 글자 수. 한 쪽 글자 수는 책마다 달라 450자와 700자 두 값으로 셈해 범위로 보여 줍니다. 이 두 값은 가정입니다. 책 한 쪽을 직접 재면 범위가 사라집니다.
- 그림책과 만화는 밤 수를 내지 않습니다.
- AI가 자주 권했다는 것은 책의 품질이나 판매 순위가 아닙니다.
- 읽는 속도와 책갈피는 브라우저 저장소(localStorage)에만 둡니다.

## 만든 도구와 범위

- 기획, 코드, 화면 문구, 데이터 처리 스크립트, 시연 영상 녹화·편집: Claude(Anthropic)를 써서 만들었습니다
- 글꼴: Noto Serif KR(SIL Open Font License 1.1). `assets/NotoSerifKR-Bold.otf`는 공유 이미지용
- 속도 재는 글: 현진건(1900~1943) 「운수 좋은 날」(1924), 위키문헌 수록본
- 쪽수: 국립중앙도서관 국가서지 LOD(SPARQL 질의)와 ISBN 서지정보 Open API(발급받은 키). 화면을 긁어 모으지 않았습니다

## 라이선스

코드는 MIT. 데이터는 각 출처의 이용 조건을 따릅니다(GenRank.com 이용약관, 국립중앙도서관 국가서지 LOD·Open API 이용 조건).
