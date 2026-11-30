import {
  Alert,
  Anchor,
  Badge,
  Box,
  Button,
  Chip,
  Flex,
  Group,
  Pagination,
  Paper,
  SegmentedControl,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Table,
  Text,
} from '@mantine/core';
import { IconBooks, IconLayoutGrid, IconList, IconSearchOff } from '@tabler/icons-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CourseCard } from '../components/CourseCard';
import {
  categoryColor,
  col,
  dataTableProps,
  EmptyState,
  ICON,
  PageHeader,
  Panel,
  tableLinkProps,
} from '@eduhub/ui';
import { CATEGORIES } from '../constants/categories';
import { useCourses } from '../hooks/useCourses';

const PAGE_SIZE_OPTIONS = ['10', '20', '50'];
const ALL_CATEGORIES = '전체';
const SKELETON_COUNT = 6;
const CARD_SKELETON_HEIGHT = 196; // 실제 카드(커버 92 + 본문) 높이에 맞춤
const ASIDE_WIDTH = 368;

type ViewMode = 'card' | 'table';

interface CourseListPageProps {
  /** 머리말 아래 요약 영역(shell이 다른 remote 화면을 끼운다) */
  renderSummary?: () => ReactNode;
  /** 카드 그리드 오른쪽 368px 영역. 없으면 카드가 전체 폭을 쓴다 */
  renderAside?: () => ReactNode;
}

/** 과정 목록 화면 (FR-01). 검색어는 URL의 keyword가 기준이다. */
export function CourseListPage({ renderSummary, renderAside }: CourseListPageProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const keyword = (searchParams.get('keyword') ?? '').trim();
  // 보기 방식은 검색어가 바뀌어도 유지한다.
  const [view, onViewChange] = useState<ViewMode>('card');
  const [category, setCategory] = useState('');
  // page는 훅에 넘기는 값이라 0부터. 화면의 Pagination에는 +1해서 보여 준다.
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);

  // 검색어가 바뀌면 page·category·size를 처음 값으로 돌린다(렌더 중 상태 초기화).
  // key={keyword}로 다시 마운트하면 슬롯(다른 remote 컴포넌트)까지 재마운트·재조회되므로 쓰지 않는다.
  const [prevKeyword, setPrevKeyword] = useState(keyword);
  if (prevKeyword !== keyword) {
    setPrevKeyword(keyword);
    setCategory('');
    setPage(0);
    setSize(20);
  }

  const { data, loading, error } = useCourses({ keyword, category, page, size });

  const clearKeyword = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('keyword');
    setSearchParams(next);
  };

  const clearFilters = () => {
    // keyword가 있을 때만 URL을 바꿔 불필요한 히스토리를 쌓지 않는다.
    if (keyword !== '') clearKeyword();
    setCategory('');
    setPage(0);
  };

  const courses = data?.content ?? [];
  const total = data?.totalElements ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / size));
  const from = total === 0 ? 0 : page * size + 1;
  const to = Math.min((page + 1) * size, total);
  const hasFilter = keyword !== '' || category !== '';
  // 슬롯은 보기·검색어와 상관없이 항상 같은 자리에 렌더해 재마운트를 막는다(표 보기에서는 display none으로 숨김).
  const summary = renderSummary?.();
  const aside = renderAside?.();
  const cardCols = aside && view === 'card' ? { base: 1, sm: 2 } : { base: 1, sm: 2, lg: 3 };

  const cards = (
    <div
      aria-busy={loading}
      role={loading ? 'status' : undefined}
      aria-label={loading ? '불러오는 중' : undefined}
    >
      {loading ? (
        <SimpleGrid cols={cardCols} spacing="md">
          {Array.from({ length: SKELETON_COUNT }, (_, i) => (
            <Skeleton key={i} height={CARD_SKELETON_HEIGHT} radius="lg" />
          ))}
        </SimpleGrid>
      ) : courses.length === 0 ? (
        !error && (
          <Paper withBorder shadow="sm">
            <EmptyList hasFilter={hasFilter} onClear={clearFilters} />
          </Paper>
        )
      ) : (
        <SimpleGrid cols={cardCols} spacing="md">
          {courses.map((course) => (
            <CourseCard
              key={course.id ?? course.title}
              id={course.id}
              title={course.title}
              category={course.category}
            />
          ))}
        </SimpleGrid>
      )}
    </div>
  );

  const tableView = (
    <Panel title="과정 목록" icon={<IconBooks size={ICON.lg} stroke={ICON.stroke} />}>
      <Table.ScrollContainer minWidth={480}>
        <Table {...dataTableProps} aria-label="과정 목록" aria-busy={loading}>
          <Table.Thead>
            <Table.Tr>
              <Table.Th {...col.text}>과정명</Table.Th>
              <Table.Th {...col.status}>분류</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {loading ? (
              Array.from({ length: SKELETON_COUNT }, (_, i) => (
                <Table.Tr key={i}>
                  <Table.Td>
                    <Skeleton height={16} />
                  </Table.Td>
                  <Table.Td {...col.status}>
                    <Skeleton height={16} />
                  </Table.Td>
                </Table.Tr>
              ))
            ) : courses.length === 0 ? (
              <Table.Tr>
                <Table.Td colSpan={2}>
                  {error ? (
                    <Text c="dimmed" ta="center">
                      -
                    </Text>
                  ) : (
                    <EmptyList hasFilter={hasFilter} onClear={clearFilters} />
                  )}
                </Table.Td>
              </Table.Tr>
            ) : (
              courses.map((course) => {
                // id가 없으면 이동할 곳이 없으니 카드처럼 행 클릭·링크를 만들지 않는다.
                const id = course.id;
                return (
                  <Table.Tr
                    key={id ?? course.title}
                    style={id == null ? undefined : { cursor: 'pointer' }}
                    onClick={id == null ? undefined : () => navigate(`/courses/${id}`)}
                  >
                    <Table.Td {...col.text}>
                      {/* 행 전체는 마우스용, 키보드는 제목 링크로 이동 */}
                      {id == null ? (
                        course.title
                      ) : (
                        <Anchor
                          component={Link}
                          to={`/courses/${id}`}
                          {...tableLinkProps}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {course.title}
                        </Anchor>
                      )}
                    </Table.Td>
                    <Table.Td {...col.status}>
                      <Badge variant="light" color={categoryColor(course.category)}>
                        {course.category}
                      </Badge>
                    </Table.Td>
                  </Table.Tr>
                );
              })
            )}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Panel>
  );

  return (
    // 바깥 여백·최대 폭은 shell 본문이 준다
    <Stack gap="lg">
      <PageHeader
        breadcrumbs={[{ label: '홈', to: '/' }, { label: '교육과정' }]}
        title="교육과정"
        description="사내 교육과정을 검색하고 일정을 확인하세요."
        actions={
          <SegmentedControl
            aria-label="보기 방식"
            value={view}
            onChange={(value) => onViewChange(value as ViewMode)}
            data={[
              {
                value: 'card',
                label: (
                  <Group gap="xs" wrap="nowrap" justify="center">
                    <IconLayoutGrid size={ICON.sm} stroke={ICON.stroke} />
                    <span>카드</span>
                  </Group>
                ),
              },
              {
                value: 'table',
                label: (
                  <Group gap="xs" wrap="nowrap" justify="center">
                    <IconList size={ICON.sm} stroke={ICON.stroke} />
                    <span>표</span>
                  </Group>
                ),
              },
            ]}
          />
        }
      />

      {summary}

      <Group justify="space-between" wrap="wrap">
        <Chip.Group
          multiple={false}
          value={category === '' ? ALL_CATEGORIES : category}
          onChange={(value) => {
            setCategory(!value || value === ALL_CATEGORIES ? '' : value);
            setPage(0);
          }}
        >
          <Group gap="xs">
            {[ALL_CATEGORIES, ...CATEGORIES].map((name) => (
              <Chip key={name} value={name} variant="light">
                {name}
              </Chip>
            ))}
          </Group>
        </Chip.Group>
        {!loading && !error && (
          <Text size="sm" c="dimmed">
            {`과정 ${total}개`}
          </Text>
        )}
      </Group>

      {keyword !== '' && (
        <Group gap="xs">
          <Text size="sm">{`‘${keyword}’ 검색 결과`}</Text>
          <Anchor component="button" type="button" size="sm" onClick={clearKeyword}>
            검색 지우기
          </Anchor>
        </Group>
      )}

      {error && <Alert color="red">과정 목록을 불러오지 못했습니다. ({error.message})</Alert>}

      {renderAside ? (
        // 왼쪽 카드 그리드(또는 표) + 오른쪽 고정 폭 aside(모바일에서는 아래로)
        <Flex gap="lg" direction={{ base: 'column', md: 'row' }} align="flex-start">
          <Box style={{ flex: 1, minWidth: 0, width: '100%' }}>
            {view === 'card' ? cards : tableView}
          </Box>
          {/* 내용이 비면(remote 실패로 null) :empty로 열을 숨긴다. 한계: 카드 열 수(2열)는 그대로다. */}
          <style>{'.eduhub-list-aside:empty{display:none}'}</style>
          <Box
            className="eduhub-list-aside"
            w={{ base: '100%', md: ASIDE_WIDTH }}
            style={{ flexShrink: 0, display: view === 'card' ? undefined : 'none' }}
          >
            {aside}
          </Box>
        </Flex>
      ) : view === 'card' ? (
        cards
      ) : (
        tableView
      )}

      {/* 오류일 때는 "0–0 / 전체 0" 같은 거짓 요약을 보여 주지 않는다 */}
      {!error && (
        <Group justify="space-between" wrap="wrap">
          <Text size="sm" c="dimmed">
            {`${from}–${to} / 전체 ${total}`}
          </Text>
          <Group wrap="wrap">
            <Select
              aria-label="페이지당"
              data={PAGE_SIZE_OPTIONS}
              value={String(size)}
              allowDeselect={false}
              onChange={(value) => {
                if (!value) return;
                setSize(Number(value));
                setPage(0);
              }}
              w={90}
            />
            <Pagination
              total={totalPages}
              value={page + 1}
              onChange={(next) => setPage(next - 1)}
            />
          </Group>
        </Group>
      )}
    </Stack>
  );
}

// 빈 결과 안내. 검색어나 분류가 있으면 조건 지우기 버튼을 함께 보여 준다.
function EmptyList({ hasFilter, onClear }: { hasFilter: boolean; onClear: () => void }) {
  return (
    <EmptyState
      icon={<IconSearchOff size={28} stroke={ICON.stroke} />}
      title="조건에 맞는 과정이 없습니다."
      action={
        hasFilter ? (
          <Button variant="default" onClick={onClear}>
            조건 지우기
          </Button>
        ) : undefined
      }
    />
  );
}
