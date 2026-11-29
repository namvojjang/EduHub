// 표 안 과정 이름 링크의 모양(설계 UI-polish 2-3, 시안 ①②): 본문 색 + 굵게, 마우스를 올리면 밑줄.
// <Anchor component={Link} {...tableLinkProps}> 처럼 쓴다.
// CSS 파일(모듈)을 쓰지 않는 이유: Module Federation 빌드에서 remote의 CSS 파일은 shell이 불러오지 않아
// 배포 화면에서 스타일이 빠진다. Mantine 속성만 쓰면 JS와 함께 적용된다.
export const tableLinkProps = {
  c: 'var(--mantine-color-text)',
  fw: 600,
  underline: 'hover',
} as const;
