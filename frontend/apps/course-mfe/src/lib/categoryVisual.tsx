import { ICON } from '@eduhub/ui';
import {
  IconBooks,
  IconChartBar,
  IconMessageCircle,
  IconSchool,
  IconUsers,
} from '@tabler/icons-react';
import type { ReactNode } from 'react';

// 분류 → 커버 그라데이션 키(--eduhub-cover-{key}-a/-b). 그 밖의 분류는 공통 색을 쓴다.
const COVER_KEY: Record<string, string> = {
  개발: 'dev',
  데이터: 'data',
  리더십: 'lead',
  직무공통: 'common',
};

export function coverKey(category?: string): string {
  return (category && COVER_KEY[category]) || 'common';
}

/** 분류 아이콘. size는 놓이는 타일 크기에 맞춰 호출하는 쪽이 정한다(카드 26, 요약 40). */
export function categoryIcon(category: string | undefined, size: number): ReactNode {
  const props = { size, stroke: ICON.stroke };
  switch (category) {
    case '개발':
      return <IconBooks {...props} />;
    case '데이터':
      return <IconChartBar {...props} />;
    case '리더십':
      return <IconUsers {...props} />;
    case '직무공통':
      return <IconMessageCircle {...props} />;
    default:
      return <IconSchool {...props} />;
  }
}
