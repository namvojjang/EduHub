import { SimpleGrid, Skeleton, Text } from '@mantine/core';
import { IconAward, IconCalendarEvent, IconCircleCheck, IconClock } from '@tabler/icons-react';
import { ICON, StatCard } from '@eduhub/ui';
import { useMyEnrollments } from '../hooks/useMyEnrollments';
import { summarizeMyEnrollments } from '../lib/myEnrollmentStats';

/** 메인 상단 요약 줄: 내 신청 확정·대기·수료와 이번 달 회차 (FR-07). shell이 과정 목록의 슬롯으로 넣는다. */
export function MyEnrollmentSummary() {
  const { data, loading, error } = useMyEnrollments();

  // 요약이 실패해도 메인 목록을 막지 않도록 짧게 안내만 한다.
  if (error !== null) {
    return (
      <Text size="sm" c="dimmed" role="status">
        내 신청 요약을 불러오지 못했습니다.
      </Text>
    );
  }
  if (data === null || loading) {
    return (
      <SimpleGrid cols={{ base: 2, md: 4 }} role="status" aria-label="불러오는 중" aria-busy="true">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} height={84} />
        ))}
      </SimpleGrid>
    );
  }

  const summary = summarizeMyEnrollments(data, new Date());
  return (
    <SimpleGrid cols={{ base: 2, md: 4 }}>
      <StatCard
        label="신청 확정"
        value={summary.confirmed}
        unit="건"
        color="teal"
        icon={<IconCircleCheck size={ICON.lg} stroke={ICON.stroke} />}
      />
      <StatCard
        label="대기 중"
        value={summary.waiting}
        unit="건"
        color="yellow"
        icon={<IconClock size={ICON.lg} stroke={ICON.stroke} />}
      />
      <StatCard
        label="수료 완료"
        value={summary.completed}
        unit="건"
        color="indigo"
        icon={<IconAward size={ICON.lg} stroke={ICON.stroke} />}
      />
      <StatCard
        label="이번 달 회차"
        value={summary.thisMonth}
        unit="회차"
        color="grape"
        icon={<IconCalendarEvent size={ICON.lg} stroke={ICON.stroke} />}
      />
    </SimpleGrid>
  );
}
