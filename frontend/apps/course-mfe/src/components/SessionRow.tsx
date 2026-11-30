import {
  formatDateTime,
  DateTile,
  ICON,
  isSeatsLow,
  seatColor,
  SESSION_STATUS_COLOR,
  SESSION_STATUS_LABEL,
} from '@eduhub/ui';
import { Badge, Box, Flex, Group, Progress, Stack, Text } from '@mantine/core';
import { IconMapPin } from '@tabler/icons-react';
import type { ReactNode } from 'react';

interface SessionRowProps {
  startAt?: string;
  place?: string;
  capacity?: number; // 생성된 API 타입이 모두 선택값이라 그대로 받는다
  remainingSeats?: number;
  status?: string;
  /** 오른쪽 끝에 그릴 동작(신청 버튼 등). 이 컴포넌트는 내용을 모른다. */
  action?: ReactNode;
  /** 목록의 마지막 행이면 true: 아래 테두리를 그리지 않는다. */
  last?: boolean;
}

// 회차 한 줄(시안 ②): 날짜 타일 · 일시+상태 · 장소 / 남은 자리 블록 220 / 동작 슬롯. 모바일은 줄바꿈해 쌓는다.
export function SessionRow({
  startAt,
  place,
  capacity,
  remainingSeats,
  status,
  action,
  last = false,
}: SessionRowProps) {
  const known = capacity !== undefined && capacity > 0 && remainingSeats !== undefined;
  const color = seatColor(remainingSeats, capacity);
  const low = isSeatsLow(remainingSeats, capacity, status);
  // 진행 막대는 확정된 비율(정원 - 남은) / 정원
  const filled = known
    ? Math.min(100, Math.max(0, ((capacity - remainingSeats) / capacity) * 100))
    : 0;

  return (
    <Flex
      px="lg"
      py="md"
      gap="md"
      align="center"
      wrap="wrap"
      style={{
        borderBottom: last ? undefined : '1px solid var(--mantine-color-default-border)',
      }}
    >
      {startAt && <DateTile date={startAt} />}

      <Stack gap={4} style={{ flex: '1 1 220px', minWidth: 0 }}>
        <Group gap="sm">
          <Text fz="lg" fw={600} style={{ fontVariantNumeric: 'tabular-nums' }}>
            {formatDateTime(startAt)}
          </Text>
          {status && (
            <Badge color={SESSION_STATUS_COLOR[status] ?? 'gray'}>
              {SESSION_STATUS_LABEL[status] ?? status}
            </Badge>
          )}
        </Group>
        <Group gap={4} c="dimmed" wrap="nowrap">
          <IconMapPin size={ICON.xs} stroke={ICON.stroke} aria-hidden />
          <Text size="sm" c="dimmed">
            {place ?? '-'}
          </Text>
        </Group>
      </Stack>

      <Box w={{ base: '100%', sm: 220 }} style={{ flex: 'none' }}>
        <Group justify="space-between" style={{ marginBottom: 'var(--mantine-spacing-xs)' }}>
          <Text size="xs" c="dimmed">
            남은 자리
          </Text>
          <Group gap="xs">
            {low && <Badge color="orange">마감 임박</Badge>}
            <Text size="sm" fw={700} c={color} style={{ fontVariantNumeric: 'tabular-nums' }}>
              {`${remainingSeats ?? '-'} / ${capacity ?? '-'}`}
            </Text>
          </Group>
        </Group>
        <Progress
          value={filled}
          color={color}
          size={6}
          aria-label={`${formatDateTime(startAt)} 회차 신청 현황`}
        />
      </Box>

      {action}
    </Flex>
  );
}
