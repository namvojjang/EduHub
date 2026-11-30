import type { SessionResponse } from '@eduhub/api-client';
import {
  categoryColor,
  COURSE_STATUS_COLOR,
  COURSE_STATUS_LABEL,
  EmptyState,
  ICON,
  PageHeader,
  Panel,
} from '@eduhub/ui';
import { Alert, Badge, Button, Group, Skeleton, Stack } from '@mantine/core';
import { IconArrowLeft, IconCalendar, IconCalendarOff, IconSearchOff } from '@tabler/icons-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CourseSummaryCard } from '../components/CourseSummaryCard';
import { SessionRow } from '../components/SessionRow';
import { sortSessionsByStart } from '../lib/summarizeSessions';
import { useCourseDetail } from '../hooks/useCourseDetail';

/**
 * 신청 버튼을 막는 이유. 없으면 신청할 수 있다.
 * 시작 시각 비교는 하지 않는다. 서버가 409로 판단하고 클라이언트 시계는 믿지 않는다.
 */
function disabledReason(courseStatus?: string, sessionStatus?: string): string | undefined {
  if (courseStatus === 'CLOSED') return '종료된 과정입니다';
  // 상태 Badge("모집 마감", "교육 완료")와 문구가 겹치지 않게 설명형으로 쓴다.
  if (sessionStatus === 'CLOSED') return '모집이 마감된 회차입니다';
  if (sessionStatus === 'COMPLETED') return '교육이 끝난 회차입니다';
  if (sessionStatus !== 'RECRUITING') return '모집 중이 아닌 회차입니다';
  return undefined;
}

/** 회차 행 안에 그릴 동작(신청 버튼 등)에 넘기는 값. 이 화면이 아는 값만 준다(설계 2-3). */
export type SessionActionContext = { disabledReason?: string; onChanged: () => void };

interface CourseDetailPageProps {
  /** 회차마다 행의 동작 자리에 그린다. course-mfe는 신청을 모른다: shell이 신청 버튼을 끼운다. */
  renderSessionAction?: (session: SessionResponse, ctx: SessionActionContext) => ReactNode;
}

/** 과정 상세 화면 (FR-02, FR-04). 데이터는 useCourseDetail로만 가져온다. */
export function CourseDetailPage({ renderSessionAction }: CourseDetailPageProps) {
  const { id } = useParams();
  // 신청 성공 때 올려서 남은 자리를 다시 받는다. 다시 받는 동안에도 이전 data가 유지된다.
  const [reloadKey, setReloadKey] = useState(0);
  const { data, loading, notFound, error } = useCourseDetail(Number(id), reloadKey);
  const sessions = sortSessionsByStart(data?.sessions ?? []);
  const color = categoryColor(data?.category);
  const recruiting = sessions.filter((session) => session.status === 'RECRUITING').length;

  return (
    <Stack gap="lg">
      {data ? (
        <PageHeader
          breadcrumbs={[{ label: '교육과정', to: '/' }, { label: data.title ?? '과정 상세' }]}
          title={data.title ?? '과정 상세'}
          meta={
            <Group gap="xs">
              <Badge color={color}>{data.category}</Badge>
              {data.status && (
                <Badge color={COURSE_STATUS_COLOR[data.status] ?? 'gray'}>
                  {COURSE_STATUS_LABEL[data.status] ?? data.status}
                </Badge>
              )}
            </Group>
          }
          description={data.description}
          actions={
            <Button
              component={Link}
              to="/"
              variant="default"
              leftSection={<IconArrowLeft size={ICON.sm} stroke={ICON.stroke} />}
            >
              목록으로
            </Button>
          }
        />
      ) : (
        <PageHeader
          breadcrumbs={[{ label: '교육과정', to: '/' }, { label: '과정 상세' }]}
          title="과정 상세"
        />
      )}

      {loading && !data && (
        <Stack role="status" aria-label="불러오는 중" aria-busy="true" gap="md">
          <Skeleton height={136} radius="lg" />
          <Skeleton height={110} radius="lg" />
          <Skeleton height={110} radius="lg" />
        </Stack>
      )}

      {notFound && (
        <EmptyState
          icon={<IconSearchOff size={ICON.lg} stroke={ICON.stroke} />}
          title="과정을 찾을 수 없습니다."
          action={
            <Button component={Link} to="/" variant="default">
              목록으로
            </Button>
          }
        />
      )}

      {error && <Alert color="red">과정 정보를 불러오지 못했습니다. ({error.message})</Alert>}

      {data && (
        <>
          <CourseSummaryCard category={data.category} sessions={sessions} />
          <Panel
            title="회차"
            description={`모집 중 ${recruiting} · 시작 일시 순`}
            icon={<IconCalendar size={ICON.lg} stroke={ICON.stroke} />}
          >
            {sessions.length === 0 ? (
              <EmptyState
                icon={<IconCalendarOff size={ICON.lg} stroke={ICON.stroke} />}
                title="등록된 회차가 없습니다."
              />
            ) : (
              <div role="list" aria-label="회차 목록">
                {sessions.map((session, index) => (
                  <div key={session.id} role="listitem">
                    <SessionRow
                      startAt={session.startAt}
                      place={session.place}
                      capacity={session.capacity}
                      remainingSeats={session.remainingSeats}
                      status={session.status}
                      last={index === sessions.length - 1}
                      action={renderSessionAction?.(session, {
                        disabledReason: disabledReason(data.status, session.status),
                        onChanged: () => setReloadKey((k) => k + 1),
                      })}
                    />
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </>
      )}
    </Stack>
  );
}
