import { Anchor, Breadcrumbs, Group, Stack, Text, Title } from '@mantine/core';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export interface BreadcrumbItem {
  label: string;
  to?: string; // 없으면 현재 위치(링크 아님)
}

interface PageHeaderProps {
  breadcrumbs?: BreadcrumbItem[];
  title: string;
  description?: string;
  /** 제목 아래 한 줄(배지 등). 설명보다 먼저 놓인다. */
  meta?: ReactNode;
  actions?: ReactNode;
}

// 화면 상단 공통 영역(설계 UI-polish 2-2): 경로 → 제목(28/700) + 오른쪽 주요 버튼 → 메타·설명(dimmed).
// 지금은 course-mfe만 쓴다. enrollment-mfe도 쓰게 되면 @eduhub/ui로 옮긴다(ui에 react-router-dom 의존이 생긴다).
export function PageHeader({ breadcrumbs, title, description, meta, actions }: PageHeaderProps) {
  return (
    <Stack gap="xs" mb="xl">
      {breadcrumbs && breadcrumbs.length > 0 && (
        <Breadcrumbs>
          {breadcrumbs.map((item, index) =>
            item.to ? (
              <Anchor key={index} component={Link} to={item.to} size="sm">
                {item.label}
              </Anchor>
            ) : (
              <Text
                key={index}
                size="sm"
                c="dimmed"
                aria-current={index === breadcrumbs.length - 1 ? 'page' : undefined}
              >
                {item.label}
              </Text>
            ),
          )}
        </Breadcrumbs>
      )}
      <Group justify="space-between" align="flex-start" wrap="nowrap">
        <Stack gap="xs">
          <Title order={2} fz={28} fw={700}>
            {title}
          </Title>
          {meta}
          {description && (
            <Text c="dimmed" style={{ whiteSpace: 'pre-line' }}>
              {description}
            </Text>
          )}
        </Stack>
        {actions}
      </Group>
    </Stack>
  );
}
