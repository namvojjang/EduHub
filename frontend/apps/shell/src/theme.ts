import { createTheme } from '@mantine/core';

// 화면 공통 테마 (설계명세 6.2, UI-polish 2-0): Pretendard 우선 글꼴, 주색 indigo, 둥근 모서리 md(카드·종이는 lg).
// 간격 체계(8px): 페이지 바깥 32(xl) · 섹션 사이 32 · 카드 안 24(lg) · 요소 사이 16(md). 색은 토큰만 쓴다.
// 표 머리글·행 간격은 @eduhub/ui의 dataTableProps가 맡는다(두 곳에서 정하지 않는다).
const FONT_FAMILY =
  '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Malgun Gothic", sans-serif';

export const theme = createTheme({
  primaryColor: 'indigo',
  defaultRadius: 'md',
  fontFamily: FONT_FAMILY,
  headings: {
    fontFamily: FONT_FAMILY,
    fontWeight: '700',
    sizes: {
      // 실제 마크업 기준: 페이지 제목은 <Title order={2}> 28/700, 섹션 제목은 <Title order={3}> 20/700
      h2: { fontSize: '28px', lineHeight: '1.3' },
      h3: { fontSize: '20px', lineHeight: '1.4' },
    },
  },
  components: {
    Container: { defaultProps: { size: 'lg' } },
    // 카드: 흰 면(다크 dark.7) + 1px 테두리 + 옅은 그림자, 모서리 12px, 안쪽 24px
    Card: { defaultProps: { withBorder: true, radius: 'lg', shadow: 'xs', padding: 'lg' } },
    Paper: { defaultProps: { radius: 'lg' } },
    // 버튼 기본 크기는 Mantine sm = 36px(8.3의 --button-height-sm: 2.25rem, 시안 높이). 표 안은 size="xs"
    Button: { defaultProps: { radius: 'md' } },
    Badge: { styles: { root: { fontWeight: 600 } } },
    // 왼쪽 메뉴 항목: 높이 40px, 14px
    NavLink: {
      styles: {
        root: { height: 40, borderRadius: 'var(--mantine-radius-md)' },
        label: { fontSize: 14 },
      },
    },
  },
});
