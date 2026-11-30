import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { AxiosError, AxiosHeaders } from 'axios';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import type { NavigateFunction } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { enrollmentApi } from '@eduhub/http';
import { renderWithRouter } from '../test/render';
import { MyEnrollmentsPage } from './MyEnrollmentsPage';

// getErrorMessage 등 나머지 export는 실제 것을 쓰고 API 객체만 대체한다.
vi.mock('@eduhub/http', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@eduhub/http')>()),
  enrollmentApi: { listMyEnrollments: vi.fn(), cancelEnrollment: vi.fn() },
}));

// 테스트에서 화면을 이동시키기 위해 navigate를 밖으로 꺼낸다.
const navigateRef: { current: NavigateFunction | null } = { current: null };
function NavCapture() {
  navigateRef.current = useNavigate();
  return null;
}

const listMock = vi.mocked(enrollmentApi.listMyEnrollments);
const cancelMock = vi.mocked(enrollmentApi.cancelEnrollment);

const rows = [
  {
    enrollmentId: 11,
    courseId: 1,
    courseTitle: 'Java 기초',
    sessionStartAt: '2026-12-01T09:00:00',
    place: '3층',
    status: 'CONFIRMED',
    promoted: true,
    appliedAt: '2026-11-01T10:00:00',
  },
  {
    enrollmentId: 12,
    courseId: 2,
    courseTitle: 'Spring 심화',
    sessionStartAt: '2026-12-05T09:00:00',
    place: '온라인',
    status: 'WAITING',
    waitingNumber: 3,
    appliedAt: '2026-11-02T10:00:00',
  },
  {
    enrollmentId: 13,
    courseId: 3,
    courseTitle: 'SQL',
    status: 'CANCELLED',
    appliedAt: '2026-11-03T10:00:00',
  },
];

function listResult(data: unknown[]) {
  return { data } as never;
}

function renderPage() {
  return renderWithRouter(<MyEnrollmentsPage />, { route: '/my/enrollments' });
}

beforeEach(() => {
  listMock.mockReset();
  cancelMock.mockReset();
});

describe('MyEnrollmentsPage', () => {
  it('M1 목록: 대기 N번, 승급 표시, 취소 버튼은 확정·대기에만 있다', async () => {
    listMock.mockResolvedValue(listResult(rows));
    renderPage();

    expect(await screen.findByRole('link', { name: 'Java 기초' })).toHaveAttribute(
      'href',
      '/courses/1',
    );
    expect(screen.getByText('대기 3번')).toBeInTheDocument();
    expect(screen.getByLabelText('대기에서 승급')).toBeInTheDocument();
    expect(screen.getByText('2026-12-01 09:00')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Java 기초 신청 취소' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Spring 심화 신청 취소' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'SQL 신청 취소' })).not.toBeInTheDocument();
  });

  it('대기 번호가 숫자가 아니면 "대기"만 쓴다', async () => {
    listMock.mockResolvedValue(
      listResult([{ ...rows[1], waitingNumber: undefined, courseTitle: 'X' }]),
    );
    renderPage();
    const row = (await screen.findByRole('link', { name: 'X' })).closest('tr') as HTMLElement;
    expect(within(row).getByText('대기')).toBeInTheDocument();
    expect(within(row).queryByText(/번/)).not.toBeInTheDocument();
  });

  it('M2 필터 "대기"를 누르면 대기 신청만 보이고, 칩에 상태별 개수가 있다', async () => {
    listMock.mockResolvedValue(listResult(rows));
    renderPage();
    await screen.findByRole('link', { name: 'Java 기초' });
    expect(listMock).toHaveBeenLastCalledWith(undefined);
    expect(screen.getByRole('radio', { name: '전체 3', hidden: true })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: '대기 1', hidden: true }));
    await waitFor(() =>
      expect(screen.queryByRole('link', { name: 'Java 기초' })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('link', { name: 'Spring 심화' })).toBeInTheDocument();
    // 개수를 위해 전체를 한 번만 불러오고 필터는 화면에서 적용한다
    expect(listMock).toHaveBeenCalledTimes(1);
  });

  it('M3 취소 확인 → cancelEnrollment(id) → 알림 → 재조회', async () => {
    listMock.mockResolvedValue(listResult(rows));
    cancelMock.mockResolvedValue({ data: {} } as never);
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Java 기초 신청 취소' }));
    expect(await screen.findByText(/대기 1순위가 있으면 자동으로 확정됩니다/)).toBeInTheDocument();
    expect(cancelMock).not.toHaveBeenCalled();

    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: '신청 취소' }));

    await waitFor(() => expect(cancelMock).toHaveBeenCalledWith(11));
    expect(await screen.findByText('신청을 취소했습니다.')).toBeInTheDocument();
    await waitFor(() => expect(listMock).toHaveBeenCalledTimes(2));
  });

  it('대기 신청의 확인 문구에는 자동 확정 안내가 없다', async () => {
    listMock.mockResolvedValue(listResult(rows));
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Spring 심화 신청 취소' }));
    expect(await screen.findByText('신청을 취소할까요?')).toBeInTheDocument();
    expect(screen.queryByText(/자동으로 확정/)).not.toBeInTheDocument();
  });

  it('409로 취소가 실패하면 알림 문구를 보이고 목록을 다시 불러온다', async () => {
    listMock.mockResolvedValue(listResult(rows));
    const config = { headers: new AxiosHeaders() };
    cancelMock.mockRejectedValue(
      new AxiosError('fail', 'ERR_BAD_REQUEST', config, null, {
        status: 409,
        statusText: '',
        headers: {},
        config,
        data: { code: 'SESSION_ALREADY_STARTED', message: 'x' },
      }),
    );
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Java 기초 신청 취소' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: '신청 취소' }));

    expect(await screen.findByText('이미 시작된 회차라 취소할 수 없습니다.')).toBeInTheDocument();
    await waitFor(() => expect(listMock).toHaveBeenCalledTimes(2));
  });

  it('409가 아닌 취소 실패는 알림만 띄우고 재조회하지 않는다', async () => {
    listMock.mockResolvedValue(listResult(rows));
    cancelMock.mockRejectedValue(new Error('네트워크 오류'));
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Java 기초 신청 취소' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: '신청 취소' }));
    expect(await screen.findByText('네트워크 오류')).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledTimes(1);
  });

  it('확인 모달에서 닫기를 누르면 취소하지 않는다', async () => {
    listMock.mockResolvedValue(listResult(rows));
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Java 기초 신청 취소' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: '닫기' }));
    expect(cancelMock).not.toHaveBeenCalled();
  });

  it('확인 버튼을 같은 act 안에서 두 번 눌러도 취소 요청은 한 번만 나간다', async () => {
    listMock.mockResolvedValue(listResult(rows));
    cancelMock.mockResolvedValue({ data: {} } as never);
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Java 기초 신청 취소' }));
    const dialog = await screen.findByRole('dialog');
    const confirm = within(dialog).getByRole('button', { name: '신청 취소' });
    act(() => {
      confirm.click();
      confirm.click();
    });
    await waitFor(() => expect(cancelMock).toHaveBeenCalledTimes(1));
  });

  it('요청이 끝난 뒤(모달이 닫히는 동안) 같은 확인 버튼을 다시 눌러도 취소는 한 번만 나간다', async () => {
    listMock.mockResolvedValue(listResult(rows));
    cancelMock.mockResolvedValue({ data: {} } as never);
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Java 기초 신청 취소' }));
    const dialog = await screen.findByRole('dialog');
    const confirm = within(dialog).getByRole('button', { name: '신청 취소' });
    fireEvent.click(confirm);
    await waitFor(() => expect(cancelMock).toHaveBeenCalledTimes(1));
    await screen.findByText('신청을 취소했습니다.');
    fireEvent.click(confirm);
    expect(cancelMock).toHaveBeenCalledTimes(1);
  });

  it('404로 취소가 실패하면 고정 문구를 보이고 다시 불러온다', async () => {
    listMock.mockResolvedValue(listResult(rows));
    const config = { headers: new AxiosHeaders() };
    cancelMock.mockRejectedValue(
      new AxiosError('fail', 'ERR_BAD_REQUEST', config, null, {
        status: 404,
        statusText: '',
        headers: {},
        config,
        data: { code: 'ENROLLMENT_NOT_FOUND', message: '신청 없음: 11' },
      }),
    );
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Java 기초 신청 취소' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: '신청 취소' }));
    expect(await screen.findByText('신청을 찾을 수 없습니다.')).toBeInTheDocument();
    await waitFor(() => expect(listMock).toHaveBeenCalledTimes(2));
  });

  it('페이지를 떠나면 열려 있던 확인 모달도 닫힌다', async () => {
    listMock.mockResolvedValue(listResult(rows));
    renderWithRouter(
      <>
        <NavCapture />
        <Routes>
          <Route path="/my/enrollments" element={<MyEnrollmentsPage />} />
          <Route path="/" element={<Link to="/my/enrollments">내역</Link>} />
        </Routes>
      </>,
      { route: '/my/enrollments' },
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Java 기초 신청 취소' }));
    await screen.findByRole('dialog');
    // 페이지만 내리고 ModalsProvider는 남긴다: 스스로 닫지 않으면 모달이 남는다.
    act(() => {
      void navigateRef.current?.('/');
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('M4 빈 목록이면 안내와 교육과정 보기 링크를 보인다', async () => {
    listMock.mockResolvedValue(listResult([]));
    renderPage();
    expect(await screen.findByText('신청 내역이 없습니다.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '교육과정 보기' })).toHaveAttribute('href', '/');
  });

  it('조회가 axios 오류면 서버 message를 Alert에 보인다', async () => {
    const config = { headers: new AxiosHeaders() };
    listMock.mockRejectedValue(
      new AxiosError('Request failed with status code 500', 'ERR_BAD_RESPONSE', config, null, {
        status: 500,
        statusText: '',
        headers: {},
        config,
        data: { code: 'INTERNAL', message: '잠시 후 다시 시도하세요.' },
      }),
    );
    renderPage();
    expect(await screen.findByText('잠시 후 다시 시도하세요.')).toBeInTheDocument();
    expect(screen.queryByText(/status code 500/)).not.toBeInTheDocument();
  });

  it('조회가 실패하면 오류 Alert를 보인다', async () => {
    listMock.mockRejectedValue(new Error('서버 오류'));
    renderPage();
    expect(await screen.findByText('서버 오류')).toBeInTheDocument();
  });

  it('필터 결과가 0건이면 "이 상태의 신청이 없습니다."를 보인다', async () => {
    listMock.mockResolvedValue(listResult(rows));
    renderPage();
    await screen.findByRole('link', { name: 'Java 기초' });
    fireEvent.click(screen.getByRole('radio', { name: '수료 0', hidden: true }));
    expect(await screen.findByText('이 상태의 신청이 없습니다.')).toBeInTheDocument();
    expect(screen.queryByText('신청 내역이 없습니다.')).not.toBeInTheDocument();
  });

  it('조회 오류 시 칩에는 개수를 붙이지 않는다', async () => {
    listMock.mockRejectedValue(new Error('서버 오류'));
    renderPage();
    await screen.findByText('서버 오류');
    expect(screen.getByRole('radio', { name: '전체', hidden: true })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '대기', hidden: true })).toBeInTheDocument();
  });
});
