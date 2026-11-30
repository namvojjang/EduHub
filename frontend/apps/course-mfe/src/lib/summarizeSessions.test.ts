import { describe, expect, it } from 'vitest';
import { formatMonthDayWeekday, sortSessionsByStart, summarizeSessions } from './summarizeSessions';

const NOW = new Date(2026, 11, 1, 10, 0, 0); // 2026-12-01 10:00 (로컬)

describe('summarizeSessions', () => {
  it('빈 배열이나 undefined면 0과 null', () => {
    const empty = {
      count: 0,
      earliestStartAt: null,
      remainingTotal: null,
      capacityTotal: null,
      mainPlace: null,
    };
    expect(summarizeSessions([], NOW)).toEqual(empty);
    expect(summarizeSessions(undefined, NOW)).toEqual(empty);
  });

  it('합계와 가장 빠른 시작 전 일정, 가장 많이 쓰인 장소를 계산한다', () => {
    const result = summarizeSessions(
      [
        {
          startAt: '2026-12-15T13:00:00',
          place: '별관',
          capacity: 25,
          remainingSeats: 2,
          status: 'RECRUITING',
        },
        {
          startAt: '2026-12-02T09:00:00',
          place: '본사',
          capacity: 20,
          remainingSeats: 12,
          status: 'RECRUITING',
        },
        {
          startAt: '2027-01-08T09:00:00',
          place: '본사',
          capacity: 5,
          remainingSeats: 0,
          status: 'RECRUITING',
        },
      ],
      NOW,
    );
    expect(result).toEqual({
      count: 3,
      earliestStartAt: '2026-12-02T09:00:00',
      remainingTotal: 14,
      capacityTotal: 50,
      mainPlace: '본사',
    });
  });

  it('남은 자리·정원 합은 모집 중이고 시작 전인 회차만 센다(마감·완료·지난 회차 제외)', () => {
    const result = summarizeSessions(
      [
        {
          startAt: '2026-12-10T09:00:00',
          place: 'A',
          capacity: 10,
          remainingSeats: 4,
          status: 'RECRUITING',
        },
        {
          startAt: '2026-12-11T09:00:00',
          place: 'A',
          capacity: 30,
          remainingSeats: 0,
          status: 'CLOSED',
        },
        {
          startAt: '2026-12-12T09:00:00',
          place: 'A',
          capacity: 40,
          remainingSeats: 5,
          status: 'COMPLETED',
        },
        {
          startAt: '2026-11-01T09:00:00',
          place: 'A',
          capacity: 50,
          remainingSeats: 6,
          status: 'RECRUITING',
        },
      ],
      NOW,
    );
    expect(result.remainingTotal).toBe(4);
    expect(result.capacityTotal).toBe(10);
  });

  it('모집 중인 시작 전 회차가 없으면 합계는 null', () => {
    const result = summarizeSessions(
      [{ startAt: '2026-12-11T09:00:00', capacity: 30, remainingSeats: 0, status: 'CLOSED' }],
      NOW,
    );
    expect(result.remainingTotal).toBeNull();
    expect(result.capacityTotal).toBeNull();
  });

  it('지난 회차는 가장 빠른 일정에서 빼지만 합계에는 센다', () => {
    const result = summarizeSessions(
      [
        { startAt: '2026-11-01T09:00:00', place: 'A', capacity: 10, remainingSeats: 0 },
        { startAt: '2026-12-01T09:00:00', place: 'B', capacity: 10, remainingSeats: 3 },
      ],
      NOW,
    );
    expect(result.earliestStartAt).toBeNull();
    expect(result.count).toBe(2);
    expect(result.capacityTotal).toBeNull();
  });

  it('값이 없는 필드는 0으로 세고 장소가 같으면 먼저 나온 것을 고른다', () => {
    const result = summarizeSessions([{ place: 'A' }, { place: 'B', capacity: 5 }, {}], NOW);
    expect(result).toEqual({
      count: 3,
      earliestStartAt: null,
      remainingTotal: null,
      capacityTotal: null,
      mainPlace: 'A',
    });
  });
});

describe('formatMonthDayWeekday', () => {
  it('월·일·요일로 바꾼다', () => {
    expect(formatMonthDayWeekday('2026-12-01T09:00:00')).toBe('12월 1일 (화)');
  });
  it('없거나 이상한 값은 -', () => {
    expect(formatMonthDayWeekday(undefined)).toBe('-');
    expect(formatMonthDayWeekday('abc')).toBe('-');
  });
});

describe('sortSessionsByStart', () => {
  it('시작 일시 순으로 정렬하고 startAt이 없으면 맨 뒤, 원본은 바꾸지 않는다', () => {
    const input = [
      { id: 1, startAt: '2026-12-15T13:00:00' },
      { id: 2 },
      { id: 3, startAt: '2026-12-02T09:00:00' },
      { id: 4 },
    ];
    expect(sortSessionsByStart(input).map((s) => s.id)).toEqual([3, 1, 2, 4]);
    expect(input.map((s) => s.id)).toEqual([1, 2, 3, 4]);
  });
});
