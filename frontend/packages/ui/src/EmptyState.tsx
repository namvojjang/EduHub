import { Center, Stack, Text, ThemeIcon } from '@mantine/core';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

// 목록이 비었을 때 보여 주는 안내(위아래 48, 타일 56 → 16 → 제목 → 4 → 설명 → 16 → 동작). 색은 테마 토큰만 쓴다.
export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <Center py={48}>
      <Stack align="center" gap={0} ta="center">
        {icon && (
          <ThemeIcon size={56} radius="xl" variant="light" color="gray" mb="md">
            {icon}
          </ThemeIcon>
        )}
        <Text fz="lg" fw={600}>
          {title}
        </Text>
        {description && (
          <Text size="sm" c="dimmed" mt={4}>
            {description}
          </Text>
        )}
        {action && <div style={{ marginTop: 'var(--mantine-spacing-md)' }}>{action}</div>}
      </Stack>
    </Center>
  );
}
