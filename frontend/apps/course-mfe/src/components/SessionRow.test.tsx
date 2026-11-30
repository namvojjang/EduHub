import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/render';
import { SessionRow } from './SessionRow';

type Status = 'RECRUITING' | 'CLOSED';

function renderRow(capacity?: number, remainingSeats?: number, status: Status = 'RECRUITING') {
  return renderWithProviders(
    <SessionRow
      startAt="2026-12-01T09:00:00"
      place="본사 3층"
      capacity={capacity}
      remainingSeats={remainingSeats}
      status={status}
    />,
  );
}

describe('SessionRow', () => {
  it('일정·장소·상태·남은 자리를 보여 주고 action이 없으면 버튼도 없다', () => {
    renderRow(20, 10);

    expect(screen.getByText('2026-12-01 09:00')).toBeInTheDocument();
    expect(screen.getByText('본사 3층')).toBeInTheDocument();
    expect(screen.getByText('모집 중')).toBeInTheDocument();
    expect(screen.getByText('남은 자리')).toBeInTheDocument();
    expect(screen.getByText('10 / 20')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '12월 1일' })).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('action으로 받은 내용을 그 자리에 그린다', () => {
    renderWithProviders(<SessionRow action={<button type="button">신청하기</button>} />);

    expect(screen.getByRole('button', { name: '신청하기' })).toBeInTheDocument();
  });

  it('정원·남은 자리가 없어도 깨지지 않는다', () => {
    renderWithProviders(<SessionRow />);

    expect(screen.getByText('- / -')).toBeInTheDocument();
    expect(screen.queryByText('마감 임박')).not.toBeInTheDocument();
  });

  it('정원이 0이면 마감 임박 없이 0 / 0으로 보여 준다', () => {
    renderRow(0, 0);

    expect(screen.getByText('0 / 0')).toBeInTheDocument();
    expect(screen.queryByText('마감 임박')).not.toBeInTheDocument();
  });

  it('정원이 없고 남은 자리만 있어도 마감 임박을 띄우지 않는다', () => {
    renderRow(undefined, 3);

    expect(screen.getByText('3 / -')).toBeInTheDocument();
    expect(screen.queryByText('마감 임박')).not.toBeInTheDocument();
  });

  it('4/20은 마감 임박, 5/20은 아니다', () => {
    const { unmount } = renderRow(20, 4);
    expect(screen.getByText('마감 임박')).toBeInTheDocument();
    unmount();

    renderRow(20, 5);
    expect(screen.queryByText('마감 임박')).not.toBeInTheDocument();
  });

  it('모집 중이 아니면(CLOSED) 마감 임박 비율이어도 Badge를 띄우지 않는다', () => {
    renderRow(20, 2, 'CLOSED');

    expect(screen.queryByText('마감 임박')).not.toBeInTheDocument();
  });

  it('남은 자리가 0이면 빨강, 임박이면 주황, 넉넉하면 청록으로 보여 준다', () => {
    const { unmount } = renderRow(20, 0, 'CLOSED');
    expect(screen.getByText('0 / 20')).toHaveAttribute(
      'style',
      expect.stringContaining('--mantine-color-red'),
    );
    unmount();
    const second = renderRow(20, 4);
    expect(screen.getByText('4 / 20')).toHaveAttribute(
      'style',
      expect.stringContaining('--mantine-color-orange'),
    );
    second.unmount();
    renderRow(20, 10);
    expect(screen.getByText('10 / 20')).toHaveAttribute(
      'style',
      expect.stringContaining('--mantine-color-teal'),
    );
  });

  it('Progress는 확정 비율(정원 - 남은)/정원을 값으로 가진다', () => {
    renderRow(20, 5);

    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '75');
  });
});
