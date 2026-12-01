import { Badge, Box, Button, Card, Group, Text } from '@mantine/core';
import { categoryColor } from '@eduhub/ui';
import { Link } from 'react-router-dom';
import { CoverGlass, categoryIcon, coverBackground, coverKey } from '../lib/categoryVisual';

interface CourseCardProps {
  id?: number; // 생성된 API 타입이 모두 선택값이라 그대로 받는다
  title?: string;
  category?: string;
}

// 과정 목록의 카드 한 장(시안 ①): 커버(오로라 배경 + 유리 도형, 분류 배지 + 아이콘 타일) + 제목 + "자세히".
// 커버 배경 시안 비교: docs/design/card-cover-options.html(A 오로라 + D 유리 도형을 합침).
// 키보드는 "자세히" 링크로 접근한다.
// 설명·회차·남은 자리는 목록 API에 없어서 넣지 않는다(설계 Q3: 회차 요약은 백엔드 작업으로 따로).
export function CourseCard({ id, title, category }: CourseCardProps) {
  const color = categoryColor(category);
  const key = coverKey(category);
  const label = `${title ?? ''} 자세히 보기`;
  return (
    <Card
      withBorder
      radius="lg"
      shadow="md"
      padding={0}
      h="100%"
      style={{ display: 'flex', flexDirection: 'column' }}
    >
      <Box
        h={92}
        pos="relative"
        data-testid="course-cover"
        style={{ background: coverBackground(key), overflow: 'hidden' }}
      >
        <CoverGlass />
        <Badge
          variant="filled"
          bg="var(--eduhub-surface-raised)"
          // 라이트·다크 모두 읽히는 분류 글자색(테마 변수)
          c={`var(--mantine-color-${color}-light-color)`}
          // top/left 스타일 prop은 테마 간격 키를 CSS로 바꾸지 않아 변수로 직접 준다(커버 안 12px)
          pos="absolute"
          top="var(--mantine-spacing-sm)"
          left="var(--mantine-spacing-sm)"
        >
          {category}
        </Badge>
        <Box
          pos="absolute"
          top="var(--mantine-spacing-sm)"
          right="var(--mantine-spacing-sm)"
          w={52}
          h={52}
          bg="var(--eduhub-surface-raised)"
          c={`var(--mantine-color-${color}-light-color)`}
          data-testid="course-icon-tile"
          style={{
            borderRadius: 'var(--mantine-radius-lg)',
            boxShadow: 'var(--mantine-shadow-sm)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* 26은 ICON 규격 밖 값: 시안의 52px 타일 안 아이콘 크기 */}
          {categoryIcon(category, 26)}
        </Box>
      </Box>
      {/* 본문 여백 16/20/18/20: 스타일 가이드 값(테마 간격 키와 맞지 않아 그대로 씀) */}
      <Box style={{ padding: '16px 20px 18px', flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Text fw={700} fz={17} lineClamp={2} style={{ flex: 1 }}>
          {title}
        </Text>
        <Group justify="flex-end" mt="md">
          {id === undefined ? (
            // id가 없으면 이동할 곳이 없으므로 링크 대신 비활성 버튼
            <Button variant="light" size="xs" disabled aria-label={label}>
              자세히
            </Button>
          ) : (
            <Button
              component={Link}
              to={`/courses/${id}`}
              variant="light"
              size="xs"
              aria-label={label}
            >
              자세히
            </Button>
          )}
        </Group>
      </Box>
    </Card>
  );
}
