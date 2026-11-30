import type { MyEnrollmentResponse } from '@eduhub/api-client';
import { describe, expect, it } from 'vitest';
import { summarizeMyEnrollments, upcomingSessions } from './myEnrollmentStats';

const NOW = new Date(2026, 11, 10, 12, 0, 0); // 2026-12-10 12:00 로컬

function row(
  id: number,
  status: MyEnrollmentResponse['status'],
  sessionStartAt?: string,
): MyEnrollmentResponse {
  return { enrollmentId: id, courseTitle: `과정${id}`, status, sessionStartAt };
}

describe('summarizeMyEnrollments', () => {
  it('상태별 개수와 이번 달 회차(확정·대기만)를 센다', () => {
    const list = [
      row(1, 'CONFIRMED', '2026-12-15T09:00:00'),
      row(2, 'CONFIRMED', '2026-12-02T09:00:00'), // 지난 회차도 같은 달이면 센다
      row(3, 'WAITING', '2026-12-20T09:00:00'),
      row(4, 'WAITING', '2027-01-05T09:00:00'),
      row(5, 'CANCELLED', '2026-12-18T09:00:00'),
      row(6, 'COMPLETED', '2026-12-01T09:00:00'),
      row(7, 'NOT_COMPLETED', '2026-11-01T09:00:00'),
    ];
    expect(summarizeMyEnrollments(list, NOW)).toEqual({
      confirmed: 2,
      waiting: 2,
      completed: 1,
      thisMonth: 3,
    });
  });

  it('비어 있으면 모두 0이다', () => {
    expect(summarizeMyEnrollments([], NOW)).toEqual({
      confirmed: 0,
      waiting: 0,
      completed: 0,
      thisMonth: 0,
    });
  });
});

describe('upcomingSessions', () => {
  const list = [
    row(1, 'CONFIRMED', '2026-12-25T09:00:00'),
    row(2, 'WAITING', '2026-12-11T09:00:00'),
    row(3, 'CONFIRMED', '2026-12-09T09:00:00'), // 지난 회차
    row(4, 'CANCELLED', '2026-12-12T09:00:00'),
    row(5, 'COMPLETED', '2026-12-13T09:00:00'),
    row(6, 'CONFIRMED', '2026-12-20T09:00:00'),
    row(7, 'CONFIRMED', '2027-01-03T09:00:00'),
    row(8, 'CONFIRMED'), // 시작 일시 없음
  ];

  it('시작 전 확정·대기만 시작 빠른 순으로 최대 3건', () => {
    expect(upcomingSessions(list, NOW).map((e) => e.enrollmentId)).toEqual([2, 6, 1]);
  });

  it('limit를 바꿀 수 있다', () => {
    expect(upcomingSessions(list, NOW, 4).map((e) => e.enrollmentId)).toEqual([2, 6, 1, 7]);
  });

  it('원본 배열을 바꾸지 않는다', () => {
    const copy = [...list];
    upcomingSessions(list, NOW);
    expect(list).toEqual(copy);
  });
});

describe('경계 조건', () => {
  it('시작 일시가 now와 같으면 다가오는 회차에서 제외한다', () => {
    const list = [
      row(1, 'CONFIRMED', '2026-12-10T12:00:00'),
      row(2, 'CONFIRMED', '2026-12-10T12:00:01'),
    ];
    expect(upcomingSessions(list, NOW).map((e) => e.enrollmentId)).toEqual([2]);
  });

  it('초가 없는 문자열도 비교된다', () => {
    const list = [row(1, 'CONFIRMED', '2026-12-10T12:00'), row(2, 'CONFIRMED', '2026-12-10T12:01')];
    expect(upcomingSessions(list, NOW).map((e) => e.enrollmentId)).toEqual([2]);
  });

  it('6건 이상이어도 limit(기본 3)까지만 돌려준다', () => {
    const list = [1, 2, 3, 4, 5, 6, 7].map((d) =>
      row(d, 'CONFIRMED', `2026-12-${10 + d}T09:00:00`),
    );
    expect(upcomingSessions(list, NOW)).toHaveLength(3);
    expect(upcomingSessions(list, NOW, 6)).toHaveLength(6);
  });

  it('월 경계: 12-31 시각의 now에서 1-01 회차는 이번 달이 아니다', () => {
    const endOfYear = new Date(2026, 11, 31, 23, 59, 0);
    const list = [
      row(1, 'CONFIRMED', '2026-12-31T23:59:30'),
      row(2, 'CONFIRMED', '2027-01-01T00:00:00'),
    ];
    expect(summarizeMyEnrollments(list, endOfYear).thisMonth).toBe(1);
    expect(upcomingSessions(list, endOfYear).map((e) => e.enrollmentId)).toEqual([1, 2]);
  });

  it('연도 경계: 같은 달이어도 해가 다르면 이번 달이 아니다', () => {
    const list = [
      row(1, 'WAITING', '2025-12-15T09:00:00'),
      row(2, 'WAITING', '2026-12-15T09:00:00'),
    ];
    expect(summarizeMyEnrollments(list, NOW).thisMonth).toBe(1);
  });
});
