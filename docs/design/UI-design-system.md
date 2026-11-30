# 설계명세: 디자인 시스템 적용 (스타일 가이드 → 코드)

- 상태: 승인됨 (2026-11-30). 구현계획: `docs/plans/UI-design-system.md`
- 기준: `docs/design/UI-style-guide.md`(토큰·컴포넌트 규칙), 시안 `docs/design/eduhub-ui.figcraft`(화면 PNG `docs/design/ui-shots/`), 토큰 값 `docs/design/eduhub-tokens.css`
- 관련: NFR-07(세 앱 같은 테마·경계 규칙), NFR-08(설명 가능성), FR-01·02·03·04~08 화면, D-06(로그인 먼저)
- 이전 결정과의 관계: `docs/design/UI-polish.md` 2장(화면 디자인 규칙)을 **이 명세 2장의 값으로 대체**한다. UI-polish의 나머지(표 열 프리셋 `col`, 빈 셀 "–", 반응형 처리, 표 링크)는 그대로 유지한다.
- 범위 밖: 백엔드·API 변경(목록 API 확장은 별도 FR), 새 기능(알림 UI 등), 생성 API 클라이언트.

## 1. 왜 바꾸나

2026-11-27 진단(스타일 가이드 0장): 아이콘 크기·굵기, 컴포넌트 크기, 패딩·간격이 화면마다 다르고 카드·표가 평면적이라 "PPT 같다"는 피드백. UI-polish로 간격 체계는 생겼지만 ① 상태 색이 두 remote에서 따로 정의되고 서로 다르며(대기 blue/yellow, 미수료 orange/red, 교육 완료 dark), ② 아이콘 규칙이 없고, ③ 테마에 spacing·radius 값이 없어 Mantine 기본값(lg 모서리 16)이 그대로 쓰이며 주석(12)과 다르고, ④ 헤더·패널·카드의 위계가 약하다.

## 2. 결정: 값 (UI-polish 2장 대체)

| 항목 | UI-polish(현재) | 이번 결정 | 이유 |
|---|---|---|---|
| 간격 키 | 8px 체계, 테마 미지정(Mantine 기본 xs10·sm12·md16·lg20·xl32) | 테마 `spacing: xs 8 · sm 12 · md 16 · lg 24 · xl 32` | 4pt 그리드, 키 값이 문서와 일치 |
| 섹션 간격 / 머리말→본문 | 32 / 32 | **24 / 24** | 시안 기준. 32는 화면이 듬성해 보였다 |
| 카드 안쪽 여백 / 안 간격 | 24 / 16 | **20 / 12** (패널 머리 16·20) | 정보 밀도 |
| 본문 바깥 여백 | Container lg(1140) + AppShell padding md | **AppShell padding: 28 32 32 32, Container 없이 max-width 1200** | 모든 화면 같은 시작선 |
| 모서리 | 기본 md, 카드 lg(실제 16) | 테마 `radius: sm 6 · md 8 · lg 14 · xl 20` | 시안 |
| 카드 표면 | border gray.2 + shadow xs | border `border/default` + 그림자 2겹(`shadows.sm`), 강조 카드(과정 카드)만 `shadows.md` | 깊이감 |
| 본문 글자 | 16 | **14/22** (`fontSizes.sm`=13, `md`=14), 로그인 입력은 `size="md"` 유지 | 업무 화면 밀도. 로그인 화면 영향은 입력 size로 막는다 |
| 제목 | 28/700, 20/700 | 동일, 줄높이 36·28 | — |
| 표 머리 | gray.0 배경, 13/600 | `bg/subtle`(gray.1) 배경, **12/600** | caption 토큰 |
| 표 행 | verticalSpacing sm | 행 높이 48~60(셀 위아래 12, 좌우 16) | — |
| 버튼 | sm 36, 표 안 xs | 동일 + **아이콘 16, 간격 8** | — |
| 배지 | 화면마다 filled/light 혼재 | **전부 `size="sm" variant="light" radius="sm"`** | — |
| 아이콘 | 규칙 없음 | Tabler `stroke={1.75}`, 크기 14·16·18·20·22·26·28 (가이드 1.7) | — |
| 헤더 / 내비 폭 | 64 / 240 | 64 / **248** | 시안 |
| 상태 색 | 2.1 아래 | 2.1 아래 | 두 remote 통일 |

### 2.1 상태 라벨·색 (한 곳에서 정의, `@eduhub/ui`)

| 대상 | 값 → 라벨 · 색 |
|---|---|
| 과정 | OPEN 운영 중 · teal / CLOSED 종료 · gray |
| 회차 | RECRUITING 모집 중 · indigo / CLOSED 모집 마감 · gray / COMPLETED 교육 완료 · **grape** (dark는 다크 모드에서 안 보임) |
| 신청 | CONFIRMED 확정 · teal / WAITING 대기 n번 · **yellow** / CANCELLED 취소 · gray / COMPLETED 수료 · indigo / NOT_COMPLETED 미수료 · **red** |
| 남은 자리 | 여유 teal / 20% 이하 orange(모집 중일 때만 "마감 임박") / 0 red |
| 분류 | 개발 indigo · 데이터 cyan · 리더십 grape · 직무공통 orange · 그 밖 gray |

UI-polish와 달라지는 점: 교육 완료 indigo→grape, 수료 teal→indigo, 대기 blue→yellow, 미수료 orange→red, 모집 중 teal→indigo. (확정 teal과 수료가 같은 색이라 구분이 안 되던 문제 해소.)

### 2.2 색 토큰 → 코드

`eduhub-tokens.css`의 의미 토큰은 Mantine 색으로 대응시켜 쓴다. hex를 화면 코드에 쓰지 않는다.
- bg/app `light-dark(gray.0, dark.8)`, bg/surface `var(--mantine-color-body)`, bg/subtle `light-dark(gray.1, dark.6)`, border `var(--mantine-color-default-border)`, text/secondary `c="dimmed"`.
- Mantine 팔레트에 없는 값(커버 그라데이션 `cover/*`, `surface/raised`)만 테마 `cssVariablesResolver`로 `--eduhub-*` 변수를 light/dark 두 벌 정의한다.

## 3. 결정: 컴포넌트 (`@eduhub/ui`로 모은다)

| 컴포넌트 | 지금 | 이번 | 쓰는 곳 |
|---|---|---|---|
| `PageHeader` | course-mfe 안 | **`@eduhub/ui`로 이동**(react-router `Link` 사용 → ui에 peer 의존성 `react-router-dom` 추가, shared singleton이라 번들 중복 없음) | 모든 화면(내 신청 내역·명단의 자체 머리말 대체) |
| `Panel` | 없음(Paper/Card 제각각) | 새로: 머리(아이콘 타일 36·제목·보조·오른쪽 동작) + 본문(여백 0) | 상세의 회차, 내 신청 목록, 관리 표, 명단 |
| `StatCard` | 없음 | 새로: 44 아이콘 타일 + 라벨 + 값(tnum) + 단위 | 메인 요약(§4.1) |
| `StatItem` | 없음 | 새로: 라벨 + 값(구분선과 가로 배치) | 상세 요약 |
| `DateTile` | 없음 | 새로: 월 + 일(52×56, brand subtle) | 회차 행, 다가오는 회차 |
| `EmptyState` | 있음 | 규격 맞춤(위아래 48, 타일 56, 간격 16·4·16) | 기존 사용처 |
| `ICON` 상수 | 없음 | `{ xs: 14, sm: 16, md: 18, lg: 20, stroke: 1.75 }` — 아이콘은 `<IconX size={ICON.sm} stroke={ICON.stroke} />` | 전 화면 |
| 상태 라벨·색 | 두 remote에 중복 | `statusLabels.ts` 하나(2.1) + `categoryColor` | 전 화면 |

## 4. 결정: 화면

### 4.1 메인(교육과정 목록, FR-01) — 시안 `01-courses.png`
- PageHeader + 보기 전환(카드/표) → **요약 줄(StatCard 4개: 신청 확정·대기 중·수료 완료·이번 달 회차)** → 분류 칩 + 개수 → 왼쪽 카드 그리드 2열, 오른쪽 **다가오는 회차 패널**(368px).
- 요약 줄과 다가오는 회차는 **내 신청 데이터(enrollment-mfe)** 라서 course-mfe가 직접 만들 수 없다(remote끼리 import 금지). 기존 `renderSessionAction` 방식대로 **슬롯**으로 조립한다: `CourseListPage`에 `renderSummary?`, `renderAside?` prop을 두고, shell이 enrollment-mfe가 노출하는 `MyEnrollmentSummary`, `UpcomingSessionsPanel`을 넣는다. 데이터는 기존 `GET` 내 신청 내역 API로 계산한다(새 API 없음). 정의(T6 검토에서 확정): "이번 달 회차" = 이번 달에 시작하는 확정·대기 회차(이미 지난 것 포함), "다가오는 회차" = 지금 이후 시작하는 확정·대기 회차 최대 3건. 두 슬롯은 각자 API를 불러 독립적으로 로딩·실패한다(같은 API 2회 호출은 허용).
- 과정 카드: 위 6px 띠 → **커버 92px(분류 그라데이션 + 분류 배지 + 52px 아이콘 타일)**, 본문은 제목 + `자세히` 버튼. 회차 수·남은 자리·가장 빠른 일정 줄은 목록 API에 없으므로 **넣지 않는다**(API 확장 후 추가, 가이드 3장 데이터 주의).
- 표 보기는 Panel 안 표로.

### 4.2 과정 상세(FR-02, FR-04 신청 버튼) — 시안 `02-course-detail.png`
- PageHeader(제목 옆 분류·상태 배지, 오른쪽 `목록으로` default 버튼) → **요약 카드**(커버 타일 88 + StatItem: 회차 수 · 가장 빠른 일정 · 남은 자리 합/정원 합 · 주 장소 — 모두 상세 API의 sessions로 계산) → **회차 Panel**(행: DateTile · 일시+상태 배지 · 장소 · 남은 자리 막대 220 · 신청 슬롯).
- 신청 버튼은 지금처럼 shell이 `renderSessionAction`으로 넣는다(모양만 xs 규격).

### 4.3 내 신청 내역(FR-06·07) — 시안 `03-my-enrollments.png`
- PageHeader → 상태 칩(전체·확정·대기·취소·수료·미수료, 개수 표시. 지금 SegmentedControl/Tabs를 칩으로) → Panel 표(과정 링크 + 분류 없는 아이콘 타일, 시작 일시, 장소, 상태 배지 light, 신청일, 취소 xs danger). 승급 표시(`promoted`)는 상태 배지 옆 teal outline 대신 **아이콘+툴팁**으로 줄인다.

### 4.4 과정 관리·과정별 관리·명단(FR-03·08) — 시안 `04-admin-courses.png`
- 과정 관리: PageHeader(+과정 등록) → 툴바(검색 입력 + 개수, 지금의 필터 Paper 대체) → Panel 표(관리 열 `⋯`). "다음 회차·신청/정원" 열은 API에 없으므로 넣지 않는다. 상태 칩은 **넣지 않는다**(T5 검토에서 확정: 관리자 목록 API에 상태 조건이 없어 현재 페이지만 걸러지므로 목록 API 확장 때 추가).
- 요약 카드의 남은 자리는 "남은 자리 (모집 중)" = 모집 중이고 시작 전인 회차의 남은 자리 합/정원 합(최종 검토에서 확정. 마감·완료 회차까지 합하면 신청 가능한 자리로 오해된다).
- 과정별 관리: PageHeader → 요약 카드(4.2와 같은 계산) → 회차 Panel 표.
- 명단·수료: PageHeader(브레드크럼 + 회차 일시 + 상태 배지) → 확정자 Panel, 대기자 Panel(지금 Card padding 0 두 개를 Panel로).

### 4.5 앱 뼈대(shell) 
- 헤더 64: 로고 마크(34, 학사모 아이콘, 그라데이션) + 워드마크 2줄 · 가운데 검색 420(`bg/subtle`, 테두리 없음) · 오른쪽 테마 토글(ActionIcon subtle) + 구분선 + 아바타·이름·역할(메뉴는 지금 그대로). 알림 아이콘은 **넣지 않는다**(알림 UI는 범위 밖, FR-09는 기록만).
- 내비 248: 묶음 라벨(12/600 dimmed, 좌우 12) · NavLink 40 · 맨 아래 안내 카드("대기 자동 승급" 설명, 커버 그라데이션 토큰).
- 본문: 배경 `bg/app`, 여백 28/32/32/32, 최대 폭 1200.

## 5. 테스트

- 화면 동작(조회 인자, 버튼 노출 조건, 취소·종료 흐름)은 바뀌지 않으므로 기존 테스트 단언을 유지한다. 바뀌는 것은 질의 경로(PageHeader·Panel 구조, 칩)와 상태 색·라벨 테스트(`enrollmentLabels.test.ts` 등 → `@eduhub/ui`로 이동).
- 새 컴포넌트(`Panel`, `StatCard`, `StatItem`, `DateTile`, `statusLabels`)는 `@eduhub/ui`에 단위 테스트.
- 새 슬롯(`renderSummary`, `renderAside`)과 `MyEnrollmentSummary`·`UpcomingSessionsPanel`은 각 앱 테스트(계산 로직: 상태별 개수, 이번 달 회차, 시작 전 확정·대기 3건 정렬).
- shell: 레이아웃 테스트(내비 묶음·활성, 헤더 요소), 라우트 조립 테스트(슬롯에 remote 컴포넌트가 들어가는지, remote는 `vi.mock`).
- 브라우저 확인: 라이트·다크 두 모드, 1440/768/375 폭에서 네 화면을 시안 PNG와 나란히 비교해 스크린샷으로 남긴다.

## 6. 위험

| 위험 | 대응 |
|---|---|
| 테마 spacing·fontSizes 변경이 모든 화면·로그인에 번진다 | T1에서 테마만 바꾸고 전 화면 스크린샷 비교. 로그인 입력은 `size="md"` 명시 |
| remote 테스트는 shell 테마 없이 렌더(`renderWithProviders`에 테마 없음) → 테마 기본값이 테스트와 실제에서 다름 | 테마를 `@eduhub/ui`의 `eduhubTheme`로 옮기고 shell과 각 앱 테스트 렌더가 같은 테마를 쓴다(“테마는 한 곳” 규칙은 유지: 정의는 ui 한 곳, Provider는 shell) |
| PageHeader를 ui로 옮기며 ui가 router에 의존 | peer dependency + federation shared singleton 확인 |
| 슬롯으로 두 remote를 한 화면에 조립 → 메인 로딩이 늘어남 | 요약·다가오는 회차는 독립 로딩(Skeleton), 실패해도 목록은 보인다 |
| 변경 규모(파일 30개 안팎, diff 1,500줄 이상 예상) | 루트 CLAUDE.md 5번에 따라 이 명세 승인으로 진행 지시를 받는다. 작업을 8개로 나눠 작업마다 검토·커밋 |
