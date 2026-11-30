import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/render';
import { CourseSummaryCard } from './CourseSummaryCard';

describe('CourseSummaryCard', () => {
  it('회차 수·가장 빠른 일정·남은 자리 합계·주 장소를 보여 주고 분류 커버 키를 쓴다', () => {
    renderWithProviders(
      <CourseSummaryCard
        category="데이터"
        sessions={[
          {
            id: 1,
            startAt: '2099-12-01T09:00:00',
            place: '본사',
            capacity: 20,
            remainingSeats: 12,
            status: 'RECRUITING',
          },
          {
            id: 2,
            startAt: '2099-12-15T13:00:00',
            place: '본사',
            capacity: 30,
            remainingSeats: 2,
            status: 'RECRUITING',
          },
          {
            id: 3,
            startAt: '2099-12-20T13:00:00',
            place: '본사',
            capacity: 10,
            remainingSeats: 0,
            status: 'CLOSED',
          },
        ]}
      />,
    );

    expect(screen.getByText('3개')).toBeInTheDocument();
    expect(screen.getByText('남은 자리 (모집 중)')).toBeInTheDocument();
    expect(screen.getByText('12월 1일 (화)')).toBeInTheDocument();
    expect(screen.getByText('14 / 50')).toBeInTheDocument();
    expect(screen.getByText('본사')).toBeInTheDocument();
    expect(screen.getByTestId('course-cover')).toHaveAttribute('data-cover', 'data');
  });

  it('회차가 없으면 0개와 -로 보여 준다', () => {
    renderWithProviders(<CourseSummaryCard category="알 수 없음" sessions={[]} />);

    expect(screen.getByText('0개')).toBeInTheDocument();
    expect(screen.getByText('–')).toBeInTheDocument();
    expect(screen.getAllByText('-')).toHaveLength(2);
    expect(screen.getByTestId('course-cover')).toHaveAttribute('data-cover', 'common');
  });
});
