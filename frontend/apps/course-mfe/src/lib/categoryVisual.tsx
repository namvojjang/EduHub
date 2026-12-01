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

// 커버 키 → 오로라 빛 색(주색, 보조색). Mantine 팔레트 이름
const AURORA: Record<string, [string, string]> = {
  dev: ['indigo', 'cyan'],
  data: ['cyan', 'blue'],
  lead: ['grape', 'pink'],
  common: ['orange', 'yellow'],
};

/**
 * 커버 배경(시안 A 오로라): 분류 그라데이션(-a) 위에 분류색 빛 네 점을 번지게 겹친다.
 * 빛은 투명도로 섞어 라이트·다크 모두 바탕색을 따른다.
 */
export function coverBackground(key: string): string {
  const [main, sub] = AURORA[key] ?? AURORA.common;
  const glow = (color: string, pct: number) =>
    `color-mix(in srgb, var(--mantine-color-${color}-4) ${pct}%, transparent)`;
  return [
    `radial-gradient(at 15% 10%, var(--eduhub-cover-${key}-b) 0, transparent 55%)`,
    // 유리 도형이 보이도록 오른쪽 빛을 조금 진하게(시안 D 바탕 정도)
    `radial-gradient(at 75% 0%, ${glow(main, 45)} 0, transparent 60%)`,
    `radial-gradient(at 100% 100%, ${glow(sub, 50)} 0, transparent 65%)`,
    `radial-gradient(at 35% 110%, ${glow(main, 22)} 0, transparent 55%)`,
    `var(--eduhub-cover-${key}-a)`,
  ].join(', ');
}

/**
 * 커버 위 유리 도형(시안 D): 반투명 흰 원 두 개·고리 하나·점 하나. 오른쪽에 붙고 장식이라 aria-hidden.
 * 색은 테마의 `--eduhub-cover-glass-fill/-line`(다크에서 더 옅음). 좌표는 커버 400×92 기준 시안 값.
 */
export function CoverGlass() {
  const fill = 'var(--eduhub-cover-glass-fill)';
  const line = 'var(--eduhub-cover-glass-line)';
  return (
    <svg
      aria-hidden
      data-testid="course-cover-glass"
      viewBox="0 0 400 92"
      preserveAspectRatio="xMaxYMid slice"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
    >
      <circle cx="330" cy="10" r="70" fill={fill} stroke={line} strokeWidth="1" />
      <circle cx="250" cy="96" r="44" fill={fill} stroke={line} strokeWidth="1" />
      <circle cx="180" cy="22" r="16" fill="none" stroke={line} strokeWidth="6" />
      <circle cx="372" cy="78" r="6" fill={line} />
    </svg>
  );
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
