import { describe, expect, it } from 'vitest';
import {
  ENROLLMENT_STATUS_COLOR,
  SESSION_STATUS_COLOR,
  categoryColor,
  isSeatsLow,
  seatColor,
  waitingLabel,
} from './statusLabels';

describe('statusLabels', () => {
  it('상태 색은 명세 2.1 표와 같다', () => {
    expect(SESSION_STATUS_COLOR.COMPLETED).toBe('grape');
    expect(SESSION_STATUS_COLOR.RECRUITING).toBe('indigo');
    expect(ENROLLMENT_STATUS_COLOR.WAITING).toBe('yellow');
    expect(ENROLLMENT_STATUS_COLOR.NOT_COMPLETED).toBe('red');
    expect(ENROLLMENT_STATUS_COLOR.COMPLETED).toBe('indigo');
  });

  it('waitingLabel은 "대기 n번"', () => {
    expect(waitingLabel(3)).toBe('대기 3번');
  });

  it('seatColor 경계', () => {
    expect(seatColor(0, 10)).toBe('red');
    expect(seatColor(2, 10)).toBe('orange'); // 20%
    expect(seatColor(3, 10)).toBe('teal'); // 30%
    expect(seatColor(21, 100)).toBe('teal'); // 21%
    expect(seatColor(20, 100)).toBe('orange');
    expect(seatColor(5, 0)).toBe('teal');
    expect(seatColor(5, undefined)).toBe('teal');
    expect(seatColor(0, 0)).toBe('red');
    expect(seatColor(undefined, 10)).toBe('gray');
  });

  it('isSeatsLow는 모집 중이고 1 이상 20% 이하일 때만', () => {
    expect(isSeatsLow(2, 10, 'RECRUITING')).toBe(true);
    expect(isSeatsLow(3, 10, 'RECRUITING')).toBe(false);
    expect(isSeatsLow(0, 10, 'RECRUITING')).toBe(false);
    expect(isSeatsLow(2, 10, 'CLOSED')).toBe(false);
    expect(isSeatsLow(2, 0, 'RECRUITING')).toBe(false);
    expect(isSeatsLow(2, undefined, 'RECRUITING')).toBe(false);
  });

  it('categoryColor는 분류별 색, 모르면 gray', () => {
    expect(categoryColor('개발')).toBe('indigo');
    expect(categoryColor('데이터')).toBe('cyan');
    expect(categoryColor('리더십')).toBe('grape');
    expect(categoryColor('직무공통')).toBe('orange');
    expect(categoryColor('기타')).toBe('gray');
    expect(categoryColor(undefined)).toBe('gray');
    expect(categoryColor(null)).toBe('gray');
  });
});
