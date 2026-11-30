import type { MyEnrollmentResponse } from '@eduhub/api-client';

export interface MyEnrollmentSummary {
  confirmed: number;
  waiting: number;
  completed: number;
  /** now와 같은 달에 시작하는 확정·대기 회차 수 */
  thisMonth: number;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

// 서버의 일시는 시간대 없는 문자열("2026-12-01T09:00:00")이라, now도 같은 모양(로컬 시각)으로 만들어 문자열로 비교한다.
function localIso(now: Date): string {
  return (
    `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}` +
    `T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
  );
}

function isActive(e: MyEnrollmentResponse): boolean {
  return e.status === 'CONFIRMED' || e.status === 'WAITING';
}

/**
 * 내 신청 내역의 상태별 개수와 이번 달 회차 수 (FR-07).
 * 이번 달 회차 = 이번 달에 시작하는 확정·대기 회차(이미 지난 것 포함).
 */
export function summarizeMyEnrollments(
  list: MyEnrollmentResponse[],
  now: Date,
): MyEnrollmentSummary {
  const month = localIso(now).slice(0, 7);
  return {
    confirmed: list.filter((e) => e.status === 'CONFIRMED').length,
    waiting: list.filter((e) => e.status === 'WAITING').length,
    completed: list.filter((e) => e.status === 'COMPLETED').length,
    thisMonth: list.filter((e) => isActive(e) && e.sessionStartAt?.slice(0, 7) === month).length,
  };
}

/** 시작 전인 확정·대기 신청을 시작 빠른 순으로 최대 limit건. */
export function upcomingSessions(
  list: MyEnrollmentResponse[],
  now: Date,
  limit = 3,
): MyEnrollmentResponse[] {
  const nowIso = localIso(now);
  return list
    .filter((e) => isActive(e) && !!e.sessionStartAt && e.sessionStartAt > nowIso)
    .sort((a, b) => (a.sessionStartAt ?? '').localeCompare(b.sessionStartAt ?? ''))
    .slice(0, limit);
}
