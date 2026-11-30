import { Group, Paper, Text, ThemeIcon } from '@mantine/core';
import type { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  unit?: string;
  /** 아이콘 엘리먼트 */
  icon: ReactNode;
  /** Mantine 색 이름 */
  color: string;
}

// 메인 요약 줄의 숫자 카드: 44px 아이콘 타일 + 라벨 + 값(자릿수 정렬).
export function StatCard({ label, value, unit, icon, color }: StatCardProps) {
  return (
    <Paper p="lg">
      <Group wrap="nowrap" gap="md">
        <ThemeIcon size={44} radius="md" variant="light" color={color}>
          {icon}
        </ThemeIcon>
        <div>
          <Text size="sm" c="dimmed">
            {label}
          </Text>
          <Group gap={4} align="baseline" wrap="nowrap">
            <Text fz={26} fw={700} lh={1.2} style={{ fontVariantNumeric: 'tabular-nums' }}>
              {value}
            </Text>
            {unit && (
              <Text size="sm" c="dimmed">
                {unit}
              </Text>
            )}
          </Group>
        </div>
      </Group>
    </Paper>
  );
}
