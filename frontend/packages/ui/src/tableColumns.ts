import type { CSSProperties } from 'react';

// 표 열 정렬·폭 프리셋 (설계 UI-polish 2-3). 폭은 승인된 시안(docs/design/mockups/ui-polish.html) 기준이다.
// 새 컴포넌트가 아니라 Table.Th / Table.Td에 펼쳐 넘기는 props다.
// 머리글과 칸에 같은 프리셋을 써서 "머리글 정렬 = 칸 정렬"을 지킨다. 폭만 다르면 뒤에서 덮어쓴다: <Table.Th {...col.action} w={72}>.
//   text   : 왼쪽, 남는 폭(이름 열 하나만 늘어난다). 최소 160px — 좁은 화면에서 글자가 한두 자씩 줄바꿈되지 않게,
//            모자라면 표를 감싼 Table.ScrollContainer가 가로 스크롤한다
//   날짜·숫자·상태·동작 열은 줄바꿈하지 않는다
//   num    : 오른쪽, 고정 96px, tabular-nums
//   date   : 왼쪽, 고정 170px, tabular-nums
//   status : 가운데, 고정 112px (배지)
//   check  : 가운데, 고정 48px (체크박스)
//   action : 가운데, 고정 128px (링크·동작 버튼)
const tabularNums: CSSProperties = { fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' };
const noWrap: CSSProperties = { whiteSpace: 'nowrap' };

export const col = {
  text: { ta: 'left', miw: 160 },
  num: { ta: 'right', w: 96, style: tabularNums },
  date: { ta: 'left', w: 170, style: tabularNums },
  status: { ta: 'center', w: 112, style: noWrap },
  check: { ta: 'center', w: 48 },
  action: { ta: 'center', w: 128, style: noWrap },
} as const;

// 모든 표에 펼치는 공통 모양: 머리글 배경·13px 600·보조 색, 행 hover, 칸 위아래 12px(sm). 색은 토큰만 쓴다.
export const dataTableProps = {
  highlightOnHover: true,
  verticalSpacing: 'sm',
  styles: {
    thead: {
      backgroundColor: 'light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-6))',
    },
    th: {
      fontSize: 13,
      fontWeight: 600,
      color: 'var(--mantine-color-dimmed)',
      whiteSpace: 'nowrap',
    },
  },
} as const;
