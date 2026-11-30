import { Anchor, Breadcrumbs, Group, Stack, Text, Title } from '@mantine/core';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export interface BreadcrumbItem {
  label: string;
  to?: string; // 없으면 현재 위치(링크 아님)
}

export interface PageHeaderProps {
  breadcrumbs?: BreadcrumbItem[];
  title: string;
  description?: string;
  /** 제목 옆(배지 등) */
  meta?: ReactNode;
  actions?: ReactNode;
}

// 화면 상단 공통 영역: 경로(12) → 8 → 제목(h2)+meta+오른쪽 동작 → 4 → 설명(dimmed).
// 아래 여백은 쓰는 쪽 Stack gap이 정한다.
export function PageHeader({ breadcrumbs, title, description, meta, actions }: PageHeaderProps) {
  return (
    <Stack gap="xs">
      {breadcrumbs && breadcrumbs.length > 0 && (
        <Breadcrumbs>
          {breadcrumbs.map((item, index) =>
            item.to ? (
              <Anchor key={index} component={Link} to={item.to} size="xs">
                {item.label}
              </Anchor>
            ) : (
              <Text
                key={index}
                size="xs"
                c="dimmed"
                aria-current={index === breadcrumbs.length - 1 ? 'page' : undefined}
              >
                {item.label}
              </Text>
            ),
          )}
        </Breadcrumbs>
      )}
      {/* 좁은 화면에서는 동작(버튼·보기 전환)이 제목 아래로 내려간다 */}
      <Group justify="space-between" align="flex-end" wrap="wrap" gap="sm">
        <Stack gap={4} style={{ minWidth: 0, flex: '1 1 280px' }}>
          <Group gap="sm" align="center">
            <Title order={2}>{title}</Title>
            {meta}
          </Group>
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
