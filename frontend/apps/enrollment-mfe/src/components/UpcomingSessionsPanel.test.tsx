import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { enrollmentApi } from '@eduhub/http';
import { renderWithProviders } from '../test/render';
import { UpcomingSessionsPanel } from './UpcomingSessionsPanel';

vi.mock('@eduhub/http', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@eduhub/http')>()),
  enrollmentApi: { listMyEnrollments: vi.fn() },
}));

const listMock = vi.mocked(enrollmentApi.listMyEnrollments);

beforeEach(() => {
  listMock.mockReset();
});

describe('UpcomingSessionsPanel', () => {
  it('시작 전 확정·대기만 시작 순으로 최대 3건 보여 준다', async () => {
    listMock.mockResolvedValue({
      data: [
        {
          enrollmentId: 1,
          courseTitle: '넷째',
          status: 'CONFIRMED',
          sessionStartAt: '2999-04-01T09:00:00',
        },
        {
          enrollmentId: 2,
          courseTitle: '둘째',
          status: 'WAITING',
          waitingNumber: 2,
          place: '3층',
          sessionStartAt: '2999-02-01T09:00:00',
        },
        {
          enrollmentId: 3,
          courseTitle: '지난 회차',
          status: 'CONFIRMED',
          sessionStartAt: '2000-01-01T09:00:00',
        },
        {
          enrollmentId: 4,
          courseTitle: '취소됨',
          status: 'CANCELLED',
          sessionStartAt: '2999-01-01T09:00:00',
        },
        {
          enrollmentId: 5,
          courseTitle: '첫째',
          status: 'CONFIRMED',
          sessionStartAt: '2999-01-05T09:00:00',
        },
        {
          enrollmentId: 6,
          courseTitle: '셋째',
          status: 'CONFIRMED',
          sessionStartAt: '2999-03-01T09:00:00',
        },
      ],
    } as never);
    renderWithProviders(<UpcomingSessionsPanel />);

    expect(await screen.findByRole('heading', { name: '다가오는 회차' })).toBeInTheDocument();
    const items = await screen.findAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent('첫째');
    expect(items[1]).toHaveTextContent('둘째');
    expect(items[1]).toHaveTextContent('3층');
    expect(items[1]).toHaveTextContent('대기 2번');
    expect(items[2]).toHaveTextContent('셋째');
    expect(screen.queryByText('지난 회차')).not.toBeInTheDocument();
    expect(screen.queryByText('취소됨')).not.toBeInTheDocument();
  });

  it('없으면 빈 안내를 보인다', async () => {
    listMock.mockResolvedValue({ data: [] } as never);
    renderWithProviders(<UpcomingSessionsPanel />);
    expect(await screen.findByText('다가오는 회차가 없습니다.')).toBeInTheDocument();
  });

  it('실패해도 짧은 안내만 보인다', async () => {
    listMock.mockRejectedValue(new Error('x'));
    renderWithProviders(<UpcomingSessionsPanel />);
    expect(await screen.findByText('다가오는 회차를 불러오지 못했습니다.')).toBeInTheDocument();
  });
});
