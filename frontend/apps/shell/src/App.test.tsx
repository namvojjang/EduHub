import { authApi, tokenStore } from '@eduhub/http';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { Suspense } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import type { NavigateFunction } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App, RosterRoute } from './App';
import { renderWithAuth } from './test/render';

vi.mock('@eduhub/http', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@eduhub/http')>()),
  authApi: { login: vi.fn(), getMe: vi.fn() },
}));

// remote 모듈은 vite.config.ts의 테스트용 가상 모듈로 풀리고, 여기서 내용을 채운다.
vi.mock('courseMfe/CourseListPage', () => ({
  // 실제 화면처럼 요약·보조 영역 슬롯을 부른다.
  CourseListPage: ({
    renderSummary,
    renderAside,
  }: {
    renderSummary?: () => React.ReactNode;
    renderAside?: () => React.ReactNode;
  }) => (
    <div>
      <div>과정 목록 화면</div>
      {renderSummary?.()}
      {renderAside?.()}
    </div>
  ),
}));
vi.mock('enrollmentMfe/MyEnrollmentSummary', () => ({
  MyEnrollmentSummary: () => <div>내 신청 요약 슬롯</div>,
}));
vi.mock('enrollmentMfe/UpcomingSessionsPanel', () => ({
  // panelDown이 true인 동안은 이 remote만 불러오기에 실패한다.
  get UpcomingSessionsPanel() {
    if (remote.panelDown) throw new Error('remote down');
    return () => <div>다가오는 회차 슬롯</div>;
  },
}));
vi.mock('courseMfe/CourseDetailPage', () => ({
  // 실제 화면처럼 회차마다 슬롯을 부른다. id가 없는 회차 하나를 섞어 둔다.
  CourseDetailPage: ({
    renderSessionAction,
  }: {
    renderSessionAction?: (
      session: { id?: number },
      ctx: { disabledReason?: string; onChanged: () => void },
    ) => React.ReactNode;
  }) => (
    <div>
      <div>과정 상세 화면</div>
      <div data-testid="slot-open">{renderSessionAction?.({ id: 7 }, { onChanged: () => {} })}</div>
      <div data-testid="slot-closed">
        {renderSessionAction?.(
          { id: 8 },
          { disabledReason: '마감된 회차입니다.', onChanged: () => {} },
        )}
      </div>
      <div data-testid="slot-noid">{renderSessionAction?.({}, { onChanged: () => {} })}</div>
    </div>
  ),
}));
vi.mock('courseMfe/AdminCourseListPage', () => ({
  AdminCourseListPage: () => <div>관리 목록</div>,
}));
// down.value가 true인 동안은 불러오기에 실패하고, false가 되면(복구) 정상 화면을 낸다.
const remote = vi.hoisted(() => ({ down: true, panelDown: false, rosterMounts: 0 }));
vi.mock('courseMfe/AdminCoursePage', () => ({
  get AdminCoursePage() {
    if (remote.down) throw new Error('remote down');
    return () => <div>관리 상세</div>;
  },
}));
vi.mock('enrollmentMfe/EnrollButton', () => ({
  // loggedIn은 받지 않는다(D-06): 신청 버튼은 로그인 후 화면에만 그려진다.
  EnrollButton: (p: { sessionId: number; disabledReason?: string; onChanged?: () => void }) => (
    <div>{`신청:${p.sessionId}:${p.disabledReason ?? '-'}:${typeof p.onChanged}`}</div>
  ),
}));
vi.mock('enrollmentMfe/RosterPage', () => ({
  // 회차 상태를 흉내 낸다: 선택 상태는 컴포넌트 안에 있고, 마운트될 때마다 횟수가 늘어난다.
  RosterPage: () => {
    const [selected, setSelected] = useState(() => {
      remote.rosterMounts += 1;
      return false;
    });
    return (
      <div>
        <div>{selected ? '선택됨' : '선택 없음'}</div>
        <button onClick={() => setSelected(true)}>선택</button>
      </div>
    );
  },
}));
// 이 remote만 불러오기에 실패한다(꺼진 remote를 흉내).
vi.mock('enrollmentMfe/MyEnrollmentsPage', () => ({
  get MyEnrollmentsPage(): never {
    throw new Error('remote down');
  },
}));

const navigateRef: { current: NavigateFunction | null } = { current: null };
function NavCapture() {
  navigateRef.current = useNavigate();
  return null;
}
function LocationDisplay() {
  const { pathname, search } = useLocation();
  return <div data-testid="location">{pathname + search}</div>;
}
const admin = { employeeId: 9, employeeNo: 'A0001', name: '관리자', role: 'ADMIN' } as never;
const employee = { employeeId: 1, employeeNo: 'E1001', name: '김사원', role: 'EMPLOYEE' } as never;

// 로그인 상태로 시작한다(보호 레이아웃 라우트를 통과해야 화면이 그려진다).
function loginAs(user: never) {
  tokenStore.save('tok-1', user);
  vi.mocked(authApi.getMe).mockResolvedValue({ data: user } as never);
}

beforeEach(() => {
  localStorage.clear();
  vi.mocked(authApi.login).mockReset();
  vi.mocked(authApi.getMe).mockReset();
  remote.down = true;
  remote.panelDown = false;
  remote.rosterMounts = 0;
  // 오류 경계가 잡은 오류를 React가 console.error로 남긴다. 테스트 출력만 조용히 한다.
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('shell App 라우트', () => {
  it('F4 로그인 상태의 과정 목록 경로는 레이아웃과 courseMfe 화면을 그린다', async () => {
    loginAs(employee);
    renderWithAuth(<App />, { route: '/' });

    expect(await screen.findByText('과정 목록 화면')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'EduHub 홈' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('과정명으로 검색')).toBeInTheDocument();
  });

  it('메인에는 요약·다가오는 회차 슬롯이 들어가고 과정 상세에는 들어가지 않는다', async () => {
    loginAs(employee);
    renderWithAuth(<App />, { route: '/' });

    expect(await screen.findByText('내 신청 요약 슬롯')).toBeInTheDocument();
    expect(await screen.findByText('다가오는 회차 슬롯')).toBeInTheDocument();
  });

  it('과정 상세에는 요약·다가오는 회차 슬롯이 없다', async () => {
    loginAs(employee);
    renderWithAuth(<App />, { route: '/courses/3' });

    await screen.findByText('과정 상세 화면');
    expect(screen.queryByText('내 신청 요약 슬롯')).not.toBeInTheDocument();
    expect(screen.queryByText('다가오는 회차 슬롯')).not.toBeInTheDocument();
  });

  it('보조 슬롯 remote 하나가 실패해도 목록과 다른 슬롯은 남고 오류 안내는 없다', async () => {
    // lazy는 모듈 전역에 남으므로, 앞선 테스트의 성공 결과를 물려받지 않게 모듈을 새로 불러와 격리한다.
    vi.resetModules();
    const rtl = await import('@testing-library/react');
    const http = await import('@eduhub/http');
    const { App: FreshApp } = await import('./App');
    const { renderWithAuth: renderFresh } = await import('./test/render');
    remote.panelDown = true;
    http.tokenStore.save('tok-1', employee);
    vi.mocked(http.authApi.getMe).mockResolvedValue({ data: employee } as never);
    renderFresh(<FreshApp />, { route: '/' });

    expect(await rtl.screen.findByText('내 신청 요약 슬롯')).toBeInTheDocument();
    expect(rtl.screen.getByText('과정 목록 화면')).toBeInTheDocument();
    // 실패가 실제로 경계에 잡혔는지(React가 오류를 console.error로 남김) 기다린 뒤 확인한다.
    await rtl.waitFor(() => expect(console.error).toHaveBeenCalled());
    expect(rtl.screen.queryByText('다가오는 회차 슬롯')).not.toBeInTheDocument();
    expect(
      rtl.screen.queryByText('화면을 불러오지 못했습니다. 잠시 후 다시 시도하세요.'),
    ).not.toBeInTheDocument();
  });

  it('F5 로그인 상태에서 없는 경로는 /로 이동해 목록을 그린다', async () => {
    loginAs(employee);
    renderWithAuth(
      <>
        <LocationDisplay />
        <App />
      </>,
      { route: '/nope' },
    );

    expect(await screen.findByText('과정 목록 화면')).toBeInTheDocument();
    expect(screen.getByTestId('location').textContent).toBe('/');
  });

  it('F6 과정 상세는 회차마다 EnrollButton을 sessionId·ctx로 조립한다', async () => {
    loginAs(employee);
    renderWithAuth(<App />, { route: '/courses/3' });

    expect(await screen.findByText('신청:7:-:function')).toBeInTheDocument();
    // 상세 화면이 정한 마감 사유와 재조회 콜백이 그대로 넘어온다
    expect(screen.getByText('신청:8:마감된 회차입니다.:function')).toBeInTheDocument();
  });

  it('id가 없는 회차에는 신청 버튼을 그리지 않는다', async () => {
    loginAs(employee);
    renderWithAuth(<App />, { route: '/courses/3' });

    await screen.findByText('신청:7:-:function');
    expect(screen.getByTestId('slot-noid')).toBeEmptyDOMElement();
  });

  it('로그인했지만 사원이 관리자 경로에 가면 경고를 보이고 remote 화면은 그리지 않는다', async () => {
    loginAs(employee);
    renderWithAuth(<App />, { route: '/admin/courses' });

    expect(await screen.findByText('접근할 수 없습니다')).toBeInTheDocument();
    expect(screen.queryByText('관리 목록')).not.toBeInTheDocument();
  });
});

describe('로그인 먼저 (D-06)', () => {
  it.each(['/', '/courses/1', '/my/enrollments', '/admin/courses'])(
    'F1 비로그인으로 %s에 가면 헤더·remote 화면 없이 로그인 화면이다',
    async (route) => {
      renderWithAuth(<App />, { route });

      expect(await screen.findByRole('button', { name: '로그인' })).toBeInTheDocument();
      expect(screen.queryByPlaceholderText('과정명으로 검색')).not.toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'EduHub 홈' })).not.toBeInTheDocument();
      expect(screen.queryByText('과정 목록 화면')).not.toBeInTheDocument();
      expect(screen.queryByText('과정 상세 화면')).not.toBeInTheDocument();
      expect(screen.queryByText('관리 목록')).not.toBeInTheDocument();
      expect(screen.queryByText(/^화면을 불러오지 못했습니다/)).not.toBeInTheDocument();
    },
  );

  it('F2 비로그인으로 /courses/1?x=1에 갔다가 로그인하면 같은 경로의 remote 화면으로 돌아온다', async () => {
    vi.mocked(authApi.login).mockResolvedValue({
      data: { accessToken: 'tok-1', user: employee },
    } as never);
    vi.mocked(authApi.getMe).mockResolvedValue({ data: employee } as never);
    renderWithAuth(
      <>
        <LocationDisplay />
        <App />
      </>,
      { route: '/courses/1?x=1' },
    );

    fireEvent.change(await screen.findByLabelText(/사번/), { target: { value: 'E1001' } });
    fireEvent.change(screen.getByLabelText(/비밀번호/), { target: { value: 'dev-password' } });
    fireEvent.click(screen.getByRole('button', { name: '로그인' }));

    expect(await screen.findByText('과정 상세 화면')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/courses/1?x=1');
  });

  it('F3 /login은 레이아웃(검색·로고 링크·왼쪽 메뉴) 없이 로그인 화면만 그리고 로고 글자는 보인다', async () => {
    renderWithAuth(<App />, { route: '/login' });

    expect(await screen.findByRole('button', { name: '로그인' })).toBeInTheDocument();
    expect(screen.getByText('EduHub')).toBeInTheDocument();
    expect(screen.queryByPlaceholderText('과정명으로 검색')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'EduHub 홈' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /교육과정/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /내 신청 내역/ })).not.toBeInTheDocument();
  });

  it('F9 로그인 상태에서 다른 탭이 로그아웃하면(storage 이벤트) 로그인 화면으로 간다', async () => {
    loginAs(employee);
    renderWithAuth(<App />, { route: '/' });
    await screen.findByText('과정 목록 화면');

    localStorage.clear();
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: 'eduhub.accessToken' }));
    });

    expect(await screen.findByRole('button', { name: '로그인' })).toBeInTheDocument();
    expect(screen.queryByText('과정 목록 화면')).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText('과정명으로 검색')).not.toBeInTheDocument();
  });
});

describe('remote 오류 경계', () => {
  it('remote 하나를 불러오지 못하면 그 자리만 Alert이고 레이아웃과 다른 remote는 그대로다', async () => {
    tokenStore.save('tok-1', employee);
    vi.mocked(authApi.getMe).mockResolvedValue({ data: employee } as never);
    renderWithAuth(<App />, { route: '/my/enrollments' });

    expect(
      await screen.findByText('화면을 불러오지 못했습니다. 잠시 후 다시 시도하세요.'),
    ).toBeInTheDocument();
    // 레이아웃(헤더·메뉴)은 그대로 보인다
    expect(screen.getByRole('link', { name: 'EduHub 홈' })).toBeInTheDocument();

    // 다른 remote(courseMfe)의 화면은 정상으로 열린다
    fireEvent.click(screen.getByRole('link', { name: '교육과정' }));
    expect(await screen.findByText('과정 목록 화면')).toBeInTheDocument();
  });

  it('같은 구조의 라우트로 이동하면 이전 실패 상태가 남지 않고 정상 remote가 보인다', async () => {
    tokenStore.save('tok-1', admin);
    vi.mocked(authApi.getMe).mockResolvedValue({ data: admin } as never);
    renderWithAuth(
      <>
        <NavCapture />
        <App />
      </>,
      { route: '/admin/courses/1' },
    );
    // courseMfe의 AdminCoursePage만 실패한 상태
    await screen.findByText('화면을 불러오지 못했습니다. 잠시 후 다시 시도하세요.');

    // 같은 RequireAuth > Remote 구조의 다른 라우트(AdminCourseListPage, 정상)로 이동
    act(() => {
      void navigateRef.current?.('/admin/courses');
    });
    expect(await screen.findByText('관리 목록')).toBeInTheDocument();
    expect(
      screen.queryByText('화면을 불러오지 못했습니다. 잠시 후 다시 시도하세요.'),
    ).not.toBeInTheDocument();
  });

  it('remote가 복구되면 경로를 바꿨다 돌아왔을 때 새로고침 없이 다시 불러온다', async () => {
    // lazy는 모듈 전역에 남으므로, 다른 테스트와 순서가 얽히지 않게 모듈을 새로 불러와 격리한다.
    vi.resetModules();
    const rtl = await import('@testing-library/react');
    const router = await import('react-router-dom');
    const http = await import('@eduhub/http');
    const { App: FreshApp } = await import('./App');
    const { renderWithAuth: renderFresh } = await import('./test/render');
    const nav: { current: NavigateFunction | null } = { current: null };
    function FreshNavCapture() {
      nav.current = router.useNavigate();
      return null;
    }

    http.tokenStore.save('tok-1', admin);
    vi.mocked(http.authApi.getMe).mockResolvedValue({ data: admin } as never);
    renderFresh(
      <>
        <FreshNavCapture />
        <FreshApp />
      </>,
      { route: '/admin/courses/1' },
    );
    await rtl.screen.findByText('화면을 불러오지 못했습니다. 잠시 후 다시 시도하세요.');

    remote.down = false; // remote가 다시 켜졌다
    rtl.act(() => {
      void nav.current?.('/admin/courses');
    });
    await rtl.screen.findByText('관리 목록');
    rtl.act(() => {
      void nav.current?.('/admin/courses/1');
    });
    expect(await rtl.screen.findByText('관리 상세')).toBeInTheDocument();
  });
});

describe('RosterRoute', () => {
  it('같은 라우트에서 회차가 바뀌면 RosterPage를 새로 만들어 선택 상태가 초기화된다', async () => {
    tokenStore.save('tok-1', admin);
    vi.mocked(authApi.getMe).mockResolvedValue({ data: admin } as never);
    renderWithAuth(
      <>
        <NavCapture />
        <App />
      </>,
      { route: '/admin/sessions/4/roster' },
    );

    fireEvent.click(await screen.findByRole('button', { name: '선택' }));
    expect(screen.getByText('선택됨')).toBeInTheDocument();
    expect(remote.rosterMounts).toBe(1);

    act(() => {
      void navigateRef.current?.('/admin/sessions/5/roster');
    });
    await waitFor(() => expect(remote.rosterMounts).toBe(2));
    expect(screen.getByText('선택 없음')).toBeInTheDocument();
  });

  it('Remote 경계 없이 RosterRoute만으로도 회차가 바뀌면 RosterPage를 새로 만든다(key={sessionId})', async () => {
    tokenStore.save('tok-1', admin);
    vi.mocked(authApi.getMe).mockResolvedValue({ data: admin } as never);
    // App의 Remote(pathname key)를 거치지 않고 RosterRoute만 렌더해, RosterRoute의 key만으로 재마운트됨을 본다.
    renderWithAuth(
      <>
        <NavCapture />
        <Suspense fallback={null}>
          <Routes>
            <Route path="/admin/sessions/:sessionId/roster" element={<RosterRoute />} />
          </Routes>
        </Suspense>
      </>,
      { route: '/admin/sessions/4/roster' },
    );

    fireEvent.click(await screen.findByRole('button', { name: '선택' }));
    expect(screen.getByText('선택됨')).toBeInTheDocument();
    expect(remote.rosterMounts).toBe(1);

    act(() => {
      void navigateRef.current?.('/admin/sessions/5/roster');
    });
    await waitFor(() => expect(remote.rosterMounts).toBe(2));
    expect(screen.getByText('선택 없음')).toBeInTheDocument();
  });
});
