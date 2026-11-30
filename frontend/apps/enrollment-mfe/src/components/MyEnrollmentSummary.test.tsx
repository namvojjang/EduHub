import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { enrollmentApi } from '@eduhub/http';
import { renderWithProviders } from '../test/render';
import { MyEnrollmentSummary } from './MyEnrollmentSummary';

vi.mock('@eduhub/http', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@eduhub/http')>()),
  enrollmentApi: { listMyEnrollments: vi.fn() },
}));

const listMock = vi.mocked(enrollmentApi.listMyEnrollments);

beforeEach(() => {
  listMock.mockReset();
});

describe('MyEnrollmentSummary', () => {
  it('상태별 개수 카드 4개를 보여 준다', async () => {
    listMock.mockResolvedValue({
      data: [
        { enrollmentId: 1, status: 'CONFIRMED', sessionStartAt: '2000-01-01T09:00:00' },
        { enrollmentId: 2, status: 'CONFIRMED', sessionStartAt: '2000-01-02T09:00:00' },
        { enrollmentId: 3, status: 'WAITING', sessionStartAt: '2000-01-03T09:00:00' },
        { enrollmentId: 4, status: 'COMPLETED' },
      ],
    } as never);
    renderWithProviders(<MyEnrollmentSummary />);

    expect(await screen.findByText('신청 확정')).toBeInTheDocument();
    expect(screen.getByText('대기 중')).toBeInTheDocument();
    expect(screen.getByText('수료 완료')).toBeInTheDocument();
    expect(screen.getByText('이번 달 회차')).toBeInTheDocument();
    // 확정 2, 대기 1, 수료 1, 이번 달 0
    expect(screen.getAllByText('2')).toHaveLength(1);
    expect(screen.getAllByText('1')).toHaveLength(2);
    expect(screen.getByText('0')).toBeInTheDocument();
  });

  it('불러오는 중에는 로딩 표시를 한다', () => {
    listMock.mockReturnValue(new Promise(() => {}) as never);
    renderWithProviders(<MyEnrollmentSummary />);
    expect(screen.getByRole('status', { name: '불러오는 중' })).toBeInTheDocument();
  });

  it('실패하면 짧은 안내만 보인다', async () => {
    listMock.mockRejectedValue(new Error('x'));
    renderWithProviders(<MyEnrollmentSummary />);
    expect(await screen.findByText('내 신청 요약을 불러오지 못했습니다.')).toBeInTheDocument();
  });
});
