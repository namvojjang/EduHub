import { Stack, Text } from '@mantine/core';
import type { ReactNode } from 'react';

interface StatItemProps {
  label: string;
  value: ReactNode;
}

// 상세 요약 카드 안의 "라벨 + 값" 한 칸.
export function StatItem({ label, value }: StatItemProps) {
  return (
    <Stack gap={4}>
      <Text size="xs" fw={500} c="dimmed">
        {label}
      </Text>
      <Text size="xl" fw={700} style={{ fontVariantNumeric: 'tabular-nums' }}>
        {value}
      </Text>
    </Stack>
  );
}
