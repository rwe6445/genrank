// GenRank.com의 해당 페이지 주소. 데이터 파일을 끌어오지 않도록 따로 둔다(브라우저에서 도는 컴포넌트도 쓴다).
export const genrank = {
  home: 'https://www.genrank.com/ko-kr',
  category: 'https://www.genrank.com/ko-kr/c/content-books',
  question: (slug: string) => `https://www.genrank.com/ko-kr/q/${slug}`,
  entity: (slug: string) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`,
}
