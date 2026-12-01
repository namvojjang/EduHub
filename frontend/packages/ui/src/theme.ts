import { createTheme, type CSSVariablesResolver } from '@mantine/core';

// 화면 공통 테마 (설계명세 UI-design-system 2장). 값 기준은 docs/design/UI-style-guide.md 1장·eduhub-tokens.css.
// 테마는 여기 한 곳에서 정의하고, shell Provider와 각 앱 테스트 render가 같은 값을 쓴다.
const FONT_FAMILY =
  '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Malgun Gothic", sans-serif';

export const eduhubTheme = createTheme({
  primaryColor: 'indigo',
  defaultRadius: 'md',
  fontFamily: FONT_FAMILY,
  spacing: { xs: '8px', sm: '12px', md: '16px', lg: '24px', xl: '32px' },
  radius: { sm: '6px', md: '8px', lg: '14px', xl: '20px' },
  fontSizes: { xs: '12px', sm: '13px', md: '14px', lg: '16px', xl: '20px' },
  // 가이드 1.4절: 12/16, 13/20, 14/22, 16/24, 20/28
  lineHeights: { xs: '1.33', sm: '1.54', md: '1.57', lg: '1.5', xl: '1.4' },
  // sm: 카드 기본 2겹 그림자, md: 강조용(떠 있는 면)
  shadows: {
    sm: '0 1px 2px rgba(0, 0, 0, 0.04), 0 6px 16px rgba(0, 0, 0, 0.05)',
    md: '0 2px 4px rgba(0, 0, 0, 0.05), 0 10px 24px rgba(0, 0, 0, 0.08)',
  },
  headings: {
    fontFamily: FONT_FAMILY,
    fontWeight: '700',
    sizes: {
      // 페이지 제목 <Title order={2}> 28/36, 섹션 제목 <Title order={3}> 20/28
      h2: { fontSize: '28px', lineHeight: '36px' },
      h3: { fontSize: '20px', lineHeight: '28px' },
    },
  },
  components: {
    Container: { defaultProps: { size: 'lg' } },
    Card: { defaultProps: { withBorder: true, radius: 'lg', padding: 20, shadow: 'sm' } },
    Paper: { defaultProps: { radius: 'lg' } },
    Button: { defaultProps: { size: 'sm' } },
    Badge: { defaultProps: { size: 'sm', variant: 'light', radius: 'sm', fw: 600 } },
    ActionIcon: { defaultProps: { variant: 'subtle' } },
    // 왼쪽 메뉴 항목 높이 40px
    NavLink: {
      styles: {
        root: { height: 40, borderRadius: 'var(--mantine-radius-md)' },
        label: { fontSize: 14 },
      },
    },
    Table: { defaultProps: { verticalSpacing: 'sm', horizontalSpacing: 'md' } },
  },
});

// 시안 토큰 중 Mantine에 없는 것(떠 있는 면, 카드 표지 그라디언트)을 CSS 변수로 둔다. 값은 eduhub-tokens.css.
export const eduhubCssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: {
    '--eduhub-surface-raised': '#FFFFFF',
    '--eduhub-cover-dev-a': '#EDF2FF',
    '--eduhub-cover-dev-b': '#E3FAFC',
    '--eduhub-cover-data-a': '#E3FAFC',
    '--eduhub-cover-data-b': '#E7F5FF',
    '--eduhub-cover-lead-a': '#F8F0FC',
    '--eduhub-cover-lead-b': '#FFF0F6',
    '--eduhub-cover-common-a': '#FFF4E6',
    '--eduhub-cover-common-b': '#FFF9DB',
    // 과정 카드 커버의 유리 도형(반투명 흰 면·테두리)
    '--eduhub-cover-glass-fill': '#FFFFFF59',
    '--eduhub-cover-glass-line': '#FFFFFFCC',
  },
  dark: {
    '--eduhub-surface-raised': '#2E2E2E',
    '--eduhub-cover-dev-a': '#242A48',
    '--eduhub-cover-dev-b': '#1B3238',
    '--eduhub-cover-data-a': '#173238',
    '--eduhub-cover-data-b': '#1A2B40',
    '--eduhub-cover-lead-a': '#33223A',
    '--eduhub-cover-lead-b': '#3A2230',
    '--eduhub-cover-common-a': '#3A2C1C',
    '--eduhub-cover-common-b': '#36321A',
    // 다크: 어두운 바탕에서 도드라지지 않게 흰색을 훨씬 옅게
    '--eduhub-cover-glass-fill': '#FFFFFF0F',
    '--eduhub-cover-glass-line': '#FFFFFF38',
  },
});
