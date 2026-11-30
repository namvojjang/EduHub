import type { SessionResponse } from '@eduhub/api-client';
import { categoryColor, StatItem } from '@eduhub/ui';
import { Box, Divider, Flex, Paper } from '@mantine/core';
import { categoryIcon, coverKey } from '../lib/categoryVisual';
import { formatMonthDayWeekday, summarizeSessions } from '../lib/summarizeSessions';

interface Props {
  category?: string;
  sessions: SessionResponse[];
}

/** 과정 상세·과정별 관리 공통 요약 카드(설계 4.2, 4.4): 커버 타일 + 회차·가장 빠른 일정·남은 자리·주 장소. */
export function CourseSummaryCard({ category, sessions }: Props) {
  const key = coverKey(category);
  const color = categoryColor(category);
  const summary = summarizeSessions(sessions);

  return (
    <Paper p="lg" aria-label="과정 요약">
      <Flex gap="lg" align="center" wrap="wrap">
        <Box
          w={88}
          h={88}
          c={`var(--mantine-color-${color}-light-color)`}
          data-testid="course-cover"
          data-cover={key}
          style={{
            borderRadius: 'var(--mantine-radius-xl)',
            background: `linear-gradient(135deg, var(--eduhub-cover-${key}-a), var(--eduhub-cover-${key}-b))`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {categoryIcon(category, 40)}
        </Box>
        <Flex gap="lg" align="center" wrap="wrap" style={{ flex: 1, minWidth: 0 }}>
          <StatItem label="회차" value={`${summary.count}개`} />
          <Divider orientation="vertical" visibleFrom="sm" />
          <StatItem label="가장 빠른 일정" value={formatMonthDayWeekday(summary.earliestStartAt)} />
          <Divider orientation="vertical" visibleFrom="sm" />
          <StatItem
            label="남은 자리 (모집 중)"
            value={
              summary.remainingTotal === null
                ? '–'
                : `${summary.remainingTotal} / ${summary.capacityTotal}`
            }
          />
          <Divider orientation="vertical" visibleFrom="sm" />
          <StatItem label="주 장소" value={summary.mainPlace ?? '-'} />
        </Flex>
      </Flex>
    </Paper>
  );
}
