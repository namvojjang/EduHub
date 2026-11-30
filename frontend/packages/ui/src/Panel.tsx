import { Box, Group, Paper, Text, ThemeIcon, Title } from '@mantine/core';
import { useId } from 'react';
import type { ReactNode } from 'react';

interface PanelProps {
  title: string;
  description?: string;
  /** 아이콘 엘리먼트. 예: <IconCalendar size={ICON.lg} stroke={ICON.stroke} /> */
  icon?: ReactNode;
  /** 머리 오른쪽 동작(버튼 등) */
  action?: ReactNode;
  children: ReactNode;
}

// 머리(아이콘 타일 36·제목·보조·동작) + 본문(여백 0)으로 된 영역. 표·목록을 담는다.
export function Panel({ title, description, icon, action, children }: PanelProps) {
  const titleId = useId();
  return (
    <Paper component="section" aria-labelledby={titleId} p={0} style={{ overflow: 'hidden' }}>
      <Group
        justify="space-between"
        wrap="nowrap"
        px="lg"
        py="md"
        style={{ borderBottom: '1px solid var(--mantine-color-default-border)' }}
      >
        <Group gap="sm" wrap="nowrap">
          {icon && (
            <ThemeIcon size={36} radius="md" variant="light">
              {icon}
            </ThemeIcon>
          )}
          <Box>
            <Title order={3} id={titleId} fz="lg" fw={700} lh="md">
              {title}
            </Title>
            {description && (
              <Text size="sm" c="dimmed">
                {description}
              </Text>
            )}
          </Box>
        </Group>
        {action}
      </Group>
      {children}
    </Paper>
  );
}
