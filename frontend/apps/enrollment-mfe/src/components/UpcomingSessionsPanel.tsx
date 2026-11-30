import type { MyEnrollmentResponse } from '@eduhub/api-client';
import { Badge, Box, Group, Skeleton, Stack, Text } from '@mantine/core';
import { IconCalendarEvent, IconClock, IconMapPin } from '@tabler/icons-react';
import {
  DateTile,
  ENROLLMENT_STATUS_COLOR,
  ENROLLMENT_STATUS_LABEL,
  formatDateTime,
  ICON,
  Panel,
  waitingLabel,
} from '@eduhub/ui';
import { useMyEnrollments } from '../hooks/useMyEnrollments';
import { upcomingSessions } from '../lib/myEnrollmentStats';

function statusText(e: MyEnrollmentResponse): string {
  if (e.status === 'WAITING' && typeof e.waitingNumber === 'number') {
    return waitingLabel(e.waitingNumber);
  }
  return ENROLLMENT_STATUS_LABEL[e.status ?? ''] ?? e.status ?? '-';
}

/** 메인 오른쪽 "다가오는 회차": 시작 전 확정·대기 신청 최대 3건 (FR-07). shell이 과정 목록의 aside 슬롯으로 넣는다. */
export function UpcomingSessionsPanel() {
  const { data, loading, error } = useMyEnrollments();
  const items = data === null ? [] : upcomingSessions(data, new Date());

  return (
    <Panel title="다가오는 회차" icon={<IconCalendarEvent size={ICON.lg} stroke={ICON.stroke} />}>
      <Box p="lg">
        {error !== null ? (
          <Text size="sm" c="dimmed" role="status">
            다가오는 회차를 불러오지 못했습니다.
          </Text>
        ) : data === null || loading ? (
          <Stack role="status" aria-label="불러오는 중" aria-busy="true">
            <Skeleton height={56} />
            <Skeleton height={56} />
          </Stack>
        ) : items.length === 0 ? (
          <Text size="sm" c="dimmed">
            다가오는 회차가 없습니다.
          </Text>
        ) : (
          <Stack component="ul" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {items.map((e, index) => (
              <li key={e.enrollmentId ?? index}>
                <Group wrap="nowrap" align="center">
                  <DateTile date={e.sessionStartAt ?? ''} />
                  <Box style={{ flex: 1, minWidth: 0 }}>
                    <Text fw={600} truncate="end">
                      {e.courseTitle}
                    </Text>
                    <Group gap="xs" wrap="nowrap" c="dimmed">
                      <IconClock size={ICON.xs} stroke={ICON.stroke} aria-hidden />
                      {/* 날짜는 왼쪽 DateTile에 있으니 시각(HH:mm)만 보여 좁은 패널에서 줄이 넘어가지 않게 한다 */}
                      <Text
                        size="xs"
                        c="dimmed"
                        style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
                      >
                        {formatDateTime(e.sessionStartAt).slice(-5)}
                      </Text>
                      {e.place && (
                        <>
                          <IconMapPin size={ICON.xs} stroke={ICON.stroke} aria-hidden />
                          <Text size="xs" c="dimmed" truncate="end">
                            {e.place}
                          </Text>
                        </>
                      )}
                    </Group>
                  </Box>
                  <Badge variant="light" color={ENROLLMENT_STATUS_COLOR[e.status ?? ''] ?? 'gray'}>
                    {statusText(e)}
                  </Badge>
                </Group>
              </li>
            ))}
          </Stack>
        )}
      </Box>
    </Panel>
  );
}
