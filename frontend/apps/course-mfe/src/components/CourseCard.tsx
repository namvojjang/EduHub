import { Anchor, Badge, Button, Card, Group, Stack, Text } from '@mantine/core';
import { Link } from 'react-router-dom';
import { categoryColor } from '../constants/categories';

interface CourseCardProps {
  id?: number; // 생성된 API 타입이 모두 선택값이라 그대로 받는다
  title?: string;
  category?: string;
}

// 과정 목록의 카드 한 장(시안 ①): 색 띠, 분류 배지, 제목, 아래 구분선 + "자세히 보기 →".
// 키보드는 "자세히 보기" 링크로 접근한다.
// 설명·회차·남은 자리는 목록 API에 없어서 넣지 않는다(설계 Q3: 회차 요약은 백엔드 작업으로 따로).
export function CourseCard({ id, title, category }: CourseCardProps) {
  const color = categoryColor(category);
  const label = `${title ?? ''} 자세히 보기`;
  return (
    <Card
      withBorder
      radius="lg"
      shadow="xs"
      padding={0}
      h="100%"
      style={{ display: 'flex', flexDirection: 'column' }}
    >
      <Card.Section h={6} bg={`${color}.6`} />
      <Stack gap="md" p="lg" style={{ flex: 1 }}>
        <Group>
          <Badge variant="light" color={color}>
            {category}
          </Badge>
        </Group>
        <Text fw={700} fz="lg" lineClamp={2}>
          {title}
        </Text>
      </Stack>
      <Card.Section withBorder px="lg" py="sm">
        <Group justify="flex-end">
          {id === undefined ? (
            // id가 없으면 이동할 곳이 없으므로 링크 대신 비활성 버튼
            <Button variant="subtle" size="xs" disabled aria-label={label}>
              자세히 보기
            </Button>
          ) : (
            <Anchor component={Link} to={`/courses/${id}`} size="sm" fw={600} aria-label={label}>
              자세히 보기 →
            </Anchor>
          )}
        </Group>
      </Card.Section>
    </Card>
  );
}
