# 구현계획: 디자인 시스템 적용

- 설계명세: `docs/design/UI-design-system.md` (이 계획에 없는 결정은 명세를 따른다). 값의 기준: `docs/design/UI-style-guide.md`, `docs/design/eduhub-tokens.css`, 시안 PNG `docs/design/ui-shots/`
- 상태: 승인됨 (2026-11-30)
- 브랜치: `feature/week6-design-system` (main 최신에서. 디자인 문서는 `chore/ui-style-guide`를 먼저 머지하거나 이 브랜치에 포함)
- 진행: 작업마다 `eduhub-team-kit:implementer` 구현 → `eduhub-team-kit:reviewer` 검토(심각·경고 수정·재검토 최대 2회) → 작업별 커밋. 끝나면 critical-reviewer 최종 검토.
- 공통 제약: 생성 API 클라이언트·백엔드·API 변경 없음. 화면 동작(조회 인자, 노출 조건, 취소·종료 흐름)은 그대로. 화면 코드에 hex·숫자 간격(`mt={4}` 등) 금지 — 테마 키·`ICON`·`@eduhub/ui` 컴포넌트만. remote끼리 import 금지(슬롯으로 조립).
- 완료 명령(`frontend/`에서, 실제 출력으로 보고): `npm test`, `npm run build -w apps/shell`, `npm run build -w apps/course-mfe`, `npm run build -w apps/enrollment-mfe`. 화면 작업(T3~T7)은 메인 세션이 dev 서버로 라이트·다크 스크린샷을 남긴다.

## 작업 순서

```
T1 테마·토큰 ─> T2 @eduhub/ui 컴포넌트·상태표 ─┬─> T3 shell 뼈대
                                               ├─> T4 course-mfe 목록·카드
                                               ├─> T5 course-mfe 상세·관리
                                               └─> T6 enrollment-mfe 화면
                                     T4·T6 ─> T7 메인 슬롯 조립(요약·다가오는 회차)
                                                        ─> T8 문서·정리
```
T3~T6은 서로 다른 앱이라 파일이 겹치지 않는다(동시에 돌려도 됨, 커밋은 작업별).

---

## T1. 테마와 토큰 (한 곳 정의)
- 새로 만듦 `packages/ui/src/theme.ts`: 지금 `apps/shell/src/theme.ts` 내용을 옮기고 명세 2장 값 추가 — `spacing`, `radius`, `fontSizes`(xs12 sm13 md14 lg16 xl20), `lineHeights`, `shadows`(sm 2겹, md 카드 강조), `headings`(h2 28/36, h3 20/28), `components` 기본값(Card withBorder·radius lg·padding 20·shadow sm, Paper radius lg, Button size sm, Badge size sm·variant light·radius sm·fw 600, ActionIcon variant subtle, NavLink 40, Table verticalSpacing sm·horizontalSpacing md), `cssVariablesResolver`(`--eduhub-surface-raised`, `--eduhub-cover-{dev,data,lead,common}-{a,b}` light/dark).
- `apps/shell/src/theme.ts`: ui의 테마를 다시 내보내기만(한 줄), `main.tsx`는 그대로.
- 각 앱·ui의 `src/test/render.tsx`: `MantineProvider theme={eduhubTheme}`로(테스트와 실제가 같은 기본값).
- `apps/shell/src/auth/LoginPage.tsx`: 입력·버튼에 `size="md"` 명시(본문 14 변경이 로그인에 번지지 않게).
- 테스트: 테마 값 스냅샷이 아니라 핵심 값 단언 몇 개(spacing.lg = 24px, radius.lg = 14px, Badge 기본 variant light).
- 완료 후 메인 세션: 전 화면 라이트·다크 스크린샷(변경 전후 비교).

## T2. `@eduhub/ui` 컴포넌트와 상태표
- 새로 만듦: `statusLabels.ts`(명세 2.1: COURSE/SESSION/ENROLLMENT 라벨·색, `seatColor(remaining, capacity)` — 색은 비율로만, `isSeatsLow(remaining, capacity, status)` — "마감 임박"은 모집 중일 때만(T2 검토에서 확정), `waitingLabel(n)`, `categoryColor`), `icon.ts`(`ICON`), `Panel.tsx`, `StatCard.tsx`, `StatItem.tsx`, `DateTile.tsx`.
- 이동: `apps/course-mfe/src/components/PageHeader.tsx` → `packages/ui/src/PageHeader.tsx`(규격: 브레드크럼 caption → 8 → 제목+meta+오른쪽 동작 → 4 → 설명). `packages/ui/package.json`에 `react-router-dom` peer 추가.
- 수정: `EmptyState.tsx` 규격(명세 3장), `index.ts` 내보내기.
- 각 컴포넌트·`seatColor` 단위 테스트(`renderWithProviders` + `MemoryRouter`).
- 이 작업에서는 화면 파일을 바꾸지 않는다(기존 import는 T4~T6에서 교체). 단, course-mfe의 기존 PageHeader 파일은 ui 것을 다시 내보내게 바꿔 빌드가 깨지지 않게 한다.
- 주의(T4~T6 공통): 새 PageHeader는 자체 아래 여백(mb)이 없고 `meta`(배지)가 제목 옆에 온다. 화면마다 바깥 `Stack gap="lg"`(24)로 머리말↔본문 간격을 주고, 제목이 길 때 배지 줄바꿈을 확인한다.

## T3. shell 뼈대 (`apps/shell/src/layout/AppLayout.tsx` + 테스트)
- 명세 4.5: 헤더(로고 마크·워드마크·검색 bg/subtle·테마 토글 subtle·구분선·사용자), 내비 248(묶음 라벨, NavLink 아이콘 `ICON.md`·stroke, 맨 아래 안내 카드), 본문 배경·여백 28/32/32/32·최대 폭 1200.
- 기존 동작(검색 이동, 관리자만 관리 묶음, 로그아웃 메뉴, 모바일 Burger) 유지. 테스트 단언 유지 + 안내 카드 존재.

## T4. course-mfe 목록·카드 (`CourseListPage.tsx`, `CourseCard.tsx` + 테스트)
- PageHeader(ui), 보기 전환은 SegmentedControl(아이콘+글자), 분류 칩 + 개수, 카드 그리드 `cols {base 1, sm 2}`(오른쪽 aside 자리), 표 보기는 Panel.
- CourseCard: 커버 92(분류 그라데이션 `--eduhub-cover-*`, 분류 배지 `surface-raised`, 52 아이콘 타일 + 분류 아이콘), 본문(제목 17/700 2줄, `자세히` light xs). API에 없는 메타 줄은 넣지 않는다.
- 슬롯 자리만 만든다: `renderSummary?: () => ReactNode`(PageHeader 아래), `renderAside?: () => ReactNode`(그리드 오른쪽 368). 없으면 지금처럼 전체 폭.
- 테스트: 기존 단언 유지 + 슬롯을 넘기면 그 자리에 렌더되는지.

## T5. course-mfe 상세·관리 (`CourseDetailPage.tsx`, `SessionCard.tsx`→`SessionRow.tsx`, `AdminCourseListPage.tsx`, `AdminCoursePage.tsx`, 대화상자 2개 + 테스트)
- 상세: PageHeader(배지 meta, `목록으로`), 요약 카드(StatItem 4개, sessions로 계산하는 순수 함수 `summarizeSessions` + 단위 테스트), 회차 Panel + SessionRow(DateTile, 상태 배지, 장소, 남은 자리 막대 220 `seatColor`, `renderSessionAction` 슬롯).
- 관리 목록: 툴바(검색 + 개수; 상태 칩은 API에 상태 조건이 없어 제외), Panel 표. 과정별 관리: 요약 카드 + 회차 Panel 표.
- 오류 화면의 자체 Breadcrumbs는 PageHeader로 통일.
- 테스트: 기존 단언 유지(질의 경로만 조정), `summarizeSessions` 테스트 추가.

## T6. enrollment-mfe 화면 (`MyEnrollmentsPage.tsx`, `RosterPage.tsx`, `EnrollButton.tsx`, 상수 파일 + 테스트)
- 상수: `enrollmentLabels.ts`, `rosterLabels.ts`의 라벨·색을 지우고 `@eduhub/ui` 상태표를 쓴다(테스트는 ui로 이동).
- 내 신청 내역: PageHeader, 상태 칩(개수), Panel 표, 배지 light, 승급 표시는 아이콘+툴팁.
- 명단: PageHeader(회차 일시·상태 배지), 확정자·대기자 Panel.
- EnrollButton: xs 규격, `Stack gap={4}` → 테마 키.
- 노출: `MyEnrollmentSummary`(StatCard 4개: 확정·대기·수료·이번 달 회차), `UpcomingSessionsPanel`(시작 전 확정·대기 3건, DateTile 리스트)을 새로 만들고 federation `exposes`에 추가. 계산은 순수 함수(`summarizeMyEnrollments`, `upcomingSessions`) + 단위 테스트. 데이터는 기존 내 신청 내역 훅.

## T7. 메인 조립 (shell)
- `apps/shell/src/App.tsx`(라우트): 메인에서 `CourseListPage`에 `renderSummary={() => <MyEnrollmentSummary/>}`, `renderAside={() => <UpcomingSessionsPanel/>}`. `remotes.d.ts`에 노출 모듈 타입 추가.
- 세 앱 `vite.config.ts` shared는 바꾸지 않는다(새 의존성 없음).
- 테스트: remote를 `vi.mock`으로 대체하고 메인에 두 슬롯이 들어가는지.
- 메인 세션: 세 앱 dev 서버로 메인 화면 확인(시안 `01-courses.png`와 비교), 요약 로딩 실패 시에도 목록이 보이는지.

## T8. 문서와 정리
- `frontend/CLAUDE.md` UI 절: 디자인 규칙 출처를 `UI-design-system.md`·`UI-style-guide.md`로, 테마 위치(`@eduhub/ui` 정의, shell Provider), `ICON` 규칙, 슬롯 조립 예 추가.
- `docs/design/UI-polish.md` 2장 머리에 "UI-design-system.md 2장으로 대체됨(2026-11-30)" 한 줄.
- `UI-style-guide.md` 1.8절 내비 폭 240 → 248(시안과 일치, 3장과 모순 해소).
- 남은 숫자 간격·hex 검사: `grep -rnE "#[0-9A-Fa-f]{6}|\b(m|p)[trblxy]?=\{[0-9]" apps/*/src --include=*.tsx`(테스트 제외, `\b`로 `gap={…}`의 "p=" 오탐 제외) 결과가 비어야 한다. 허용 예외(2026-11-30 확인): 제목↔설명 `mt={4}`(가이드 1.5), `p={0}`, 테마 키가 없는 시안 고정값(본문 위 28, EmptyState 위아래 48)과 로그인 화면(별도 디자인, D-06)은 이유 주석과 함께 둔다.
- 전 화면 라이트·다크·375/768/1440 스크린샷 → `docs/design/ui-shots/after/`.

## 예상 규모
파일 약 35개(새 파일 12, 수정 23), diff 1,500~2,000줄. 루트 CLAUDE.md 5번 해당 — 이 계획 승인으로 진행한다.
