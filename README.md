# 술술이라더니

AI가 권한 책이 내 읽기 속도로 몇 밤짜리인지 알려 주는 모바일 웹입니다.
[GenRank.com](https://www.genrank.com/ko-kr) API의 도서 질문 답변에 국립중앙도서관 국가서지의 쪽수와, 화면에서 30초 동안 잰 내 읽기 속도를 곱합니다.

데이터 출처 GenRank.com · GenRank.com 개발·영상 공모전 2027 개발 트랙 출품작

- 써 보기: https://sulsul-books.vercel.app
- 시연 영상(78초): https://youtube.com/shorts/0Ig_NMG7x1g

## 무엇을 하나

1. 30초 동안 글을 읽고 마지막 문장을 누르면 1분에 읽는 글자 수가 나옵니다. 들고 있는 책 한 쪽을 재는 방법도 있습니다.
2. "책 잘 안 읽는 사람도 술술 읽히는 책 추천해 줘" 같은 질문을 고르면, AI 6곳이 권한 책마다 몇 곳이 권했는지, 몇 쪽인지, 자기 전 20분씩이면 몇 밤인지 나옵니다.
3. 도서관 대출 14일 같은 기한을 고르면 그 안에 끝나는 책만 남습니다.
4. 책을 고르면 밤마다 읽을 쪽 범위가 든 달력 파일을 받고, 책갈피로 남은 밤을 다시 셈합니다.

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

## 구조

- `data/genrank.json`: GenRank.com API 응답 저장본. `scripts/sync.mjs`가 만들고, GitHub Actions가 주마다 새 측정 주를 확인해 갱신합니다(`.github/workflows/sync.yml`).
- `data/seoji.json`: 국립중앙도서관 국가서지 LOD(SPARQL)와 ISBN 서지정보 Open API에서 확인한 쪽수. `scripts/seoji.mjs`가 만듭니다. 제목이 같고, 서지의 지은이가 AI 답변에 나온 지은이와 맞는 종이책만 넣습니다. 판이 여럿이면 가운데값을 쓰고, 여러 권짜리와 판마다 크게 다른 책은 비워 둡니다. 비운 책은 화면에 '쪽수 확인 전'으로 나오고 사유는 `missed`에 남습니다.
- `app/`: Next.js App Router. 질문 `/q/[slug]`, 책 `/b/[slug]`, 알아낸 것 `/findings`, 셈하는 법 `/about`. 페이지마다 제목·설명·공유 이미지(`/og`)가 다릅니다.
- `app/api/week`: 서버에서 GenRank.com API에 최신 측정 주를 물어 화면의 저장본이 최신인지 알립니다. 느린 응답, 한도 초과, 키 없음, 연결 끊김을 화면에 따로 알립니다.
- `lib/reading.ts`: 밤 수 계산과 달력 파일. `test/reading.test.mjs`로 시험합니다.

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
