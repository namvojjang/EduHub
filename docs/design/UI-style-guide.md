# EduHub UI 스타일 가이드 (디자인 토큰 · 컴포넌트 규칙)

- 상태: 초안 (2026-11-30). 시안: `docs/design/eduhub-ui.figcraft` (페이지: Tokens, Components, Screens), 화면 PNG: `docs/design/ui-shots/`, 토큰 CSS(FigCraft 변수 내보내기): `docs/design/eduhub-tokens.css`
- 시안의 값이 이 문서와 다르면 시안(FigCraft 변수)이 기준이다. 값을 바꾸면 둘 다 고친다.
- 관련: NFR-07(세 앱이 같은 테마), NFR-08(규칙을 사람이 설명할 수 있게), `docs/design/UI-mantine.md` 6절
- 목적: 아이콘 크기, 컴포넌트 크기, 패딩, 간격이 화면마다 다른 문제를 **토큰 하나와 템플릿 몇 개**로 고정한다. 코드 반영은 별도 구현계획에서 한다.

## 0. 지금 화면의 문제 (2026-11-27, localhost:3000 진단)

| 문제 | 예 |
|---|---|
| 페이지 머리말이 화면마다 다름 | 목록·관리자는 브레드크럼+제목+설명, 내 신청 내역은 제목만, 상세는 머리말 없이 히어로 카드 |
| 본문 폭·여백 불일치 | 목록은 `Container xl` + padding 0, 상세는 `Container lg`, 관리 화면은 또 다름 → 화면을 오가면 왼쪽 시작선이 흔들린다 |
| 간격 값이 제각각 | `mb="md"`, `mb="lg"`, `gap="xs"`, `mt={4}` 등 같은 관계(제목→설명, 섹션→섹션)에 다른 값 |
| 아이콘 크기·굵기 혼재 | 내비 18, 버튼 16, 빈 상태 28/32, 장소 14 등. stroke도 기본값(2)과 1.5가 섞임 |
| 버튼 크기 혼재 | 카드 안 `light` 전체 폭, 표 안 `xs`, 머리말 `sm`, 상세 `xs filled` |
| 배지 색 규칙 없음 | 모집 중=indigo, 확정=teal, 대기=blue(“대기 100번”), 수료/미수료 색이 화면마다 다름 |
| 카드가 비어 보임 | 목록 카드는 분류+제목+버튼뿐이라 높이 대비 정보가 적고, 위쪽 색 띠만 강조됨 |

## 1. 토큰

값은 Mantine 8.3 테마로 그대로 옮길 수 있게 정했다(`apps/shell/src/theme.ts` 한 곳).

### 1.1 색 — 원시 팔레트 (Mantine 기본 팔레트 사용)

- 주색 `indigo` (6 `#4C6EF5`, 7 `#4263EB`, 0 `#EDF2FF`, 1 `#DBE4FF`)
- 중립 `gray` (0 `#F8F9FA` 1 `#F1F3F5` 2 `#E9ECEF` 3 `#DEE2E6` 5 `#ADB5BD` 6 `#868E96` 7 `#495057` 9 `#212529`)
- 다크 `dark` (0 `#C9C9C9` 2 `#828282` 4 `#424242` 6 `#2E2E2E` 7 `#242424` 8 `#1F1F1F`)
- 의미 색: `teal`(성공), `yellow`(대기·주의), `red`(위험), `cyan`·`grape`·`orange`(분류)

### 1.2 색 — 의미 토큰 (라이트 / 다크)

| 토큰 | 라이트 | 다크 | 쓰는 곳 |
|---|---|---|---|
| `bg/app` | gray.0 `#F8F9FA` | dark.8 `#1F1F1F` | AppShell 본문 배경 |
| `bg/surface` | white `#FFFFFF` | dark.7 `#242424` | 카드, 표, 헤더, 내비 |
| `bg/subtle` | gray.1 `#F1F3F5` | dark.6 `#2E2E2E` | 카드 안 정보 묶음, 표 머리 |
| `border/default` | gray.2 `#E9ECEF` | `#3A3A3A` | 카드·표·입력 테두리 (그림자와 함께 쓰므로 한 단계 옅게) |
| `icon/default` | gray.7 `#495057` | `#C1C2C5` | 기본 아이콘 선 색 |
| `surface/raised` | white | dark.6 `#2E2E2E` | 커버 위 흰 타일·배지 (다크 모드에서 흰색이 튀지 않게) |
| `cover/<분류>-a`, `-b` | 분류색 0~1단계 | 분류색 어두운 톤 | 과정 카드 커버 그라데이션 두 끝 (dev·data·lead·common) |
| `text/primary` | gray.9 `#212529` | dark.0 `#C9C9C9` | 본문, 제목 |
| `text/secondary` | gray.6 `#868E96` | dark.2 `#828282` | 설명, 메타 정보 |
| `brand/primary` | indigo.6 `#4C6EF5` | indigo.4 `#748FFC` | 주 버튼, 활성 내비, 링크 |
| `brand/subtle` | indigo.0 `#EDF2FF` | indigo.9 18% | 활성 내비 배경, 아이콘 타일 |

코드에서는 `var(--mantine-color-body)`, `var(--mantine-color-default-border)`, `c="dimmed"` 등 Mantine 변수와 `light-dark()`로만 쓴다. hex를 직접 쓰지 않는다.

### 1.3 상태 색 (배지 `variant="light"`, 모든 화면 공통)

| 도메인 | 상태 | 라벨 | 색 |
|---|---|---|---|
| 과정 | OPEN / CLOSED | 운영 중 / 종료 | teal / gray |
| 회차 | RECRUITING / CLOSED / COMPLETED | 모집 중 / 모집 마감 / 교육 완료 | indigo / gray / grape |
| 신청 | CONFIRMED / WAITING / CANCELLED | 확정 / 대기 n번 / 취소 | teal / yellow / gray |
| 신청 | COMPLETED / NOT_COMPLETED | 수료 / 미수료 | indigo / red |
| 남은 자리 | 여유 / 마감 임박(≤20%) / 마감 | — | teal / orange / red |

`COMPLETED`(교육 완료)를 `dark`에서 `grape`로 바꾼다. 다크 모드에서 `dark` light 배지는 배경과 구분이 안 된다.

### 1.4 타이포그래피 (Pretendard)

| 토큰 | 크기/줄높이 | 굵기 | 쓰는 곳 |
|---|---|---|---|
| `display` | 28 / 36 | Bold 700 | 페이지 제목 (`Title order={2}`) — 상세 히어로도 같은 크기 |
| `heading` | 20 / 28 | Bold 700 | 섹션 제목 (`Title order={3}`) |
| `title` | 16 / 24 | SemiBold 600 | 카드 제목, 강조 값 |
| `body` | 14 / 22 | Regular 400 | 본문, 표 셀, 입력 |
| `small` | 13 / 20 | Regular 400 | 메타 정보, 보조 설명 |
| `caption` | 12 / 16 | Medium 500 | 브레드크럼, 표 머리, 배지, 라벨 |

숫자(인원, 일시)는 `tnum`(고정폭 숫자)을 켠다: `ff="monospace"` 대신 `style={{ fontVariantNumeric: 'tabular-nums' }}`.

### 1.5 간격 (4pt 그리드)

| 토큰 | 값 | Mantine 키 | 관계 |
|---|---|---|---|
| `space/1` | 4 | `4` (숫자) | 제목 ↔ 설명, 아이콘 ↔ 짧은 라벨 |
| `space/2` | 8 | `xs` | 버튼 안 아이콘 ↔ 글자, 배지끼리, 칩끼리 |
| `space/3` | 12 | `sm` | 카드 안 요소 사이, 입력 라벨 ↔ 입력 |
| `space/4` | 16 | `md` | 카드 그리드 간격, 폼 필드 사이, 카드 안 묶음 사이 |
| `space/5` | 20 | — | 카드 안쪽 여백 (`padding="lg"`를 20으로) |
| `space/6` | 24 | `lg` | 머리말 ↔ 본문, 섹션 ↔ 섹션 |
| `space/8` | 32 | `xl` | 페이지 바깥 여백(데스크톱) |
| `space/12` | 48 | — | 빈 상태 위아래 여백 |

테마: `spacing: { xs: '8px', sm: '12px', md: '16px', lg: '24px', xl: '32px' }`. 화면 코드에서는 숫자(`mt={4}`)를 쓰지 않고 키만 쓴다. 예외는 `4`(제목↔설명) 하나.

### 1.6 모서리·그림자·테두리

| 토큰 | 값 | 쓰는 곳 |
|---|---|---|
| `radius/sm` | 6 | 배지, 체크박스, 작은 아이콘 타일 |
| `radius/md` | 8 | 버튼, 입력, 액션 아이콘, 내비 항목 |
| `radius/lg` | 14 | 카드, 패널(표 컨테이너), 통계 카드 |
| `radius/xl` | 20 | 로그인 카드, 상세 요약의 커버 타일 |
| `shadow/sm` + `border/default` 1px | 0 1 2 rgba(0,0,0,.04), 0 6 16 rgba(0,0,0,.05) | 기본 카드·패널·통계 카드 (시안 값. 테마 `shadows.sm`, Card 기본값) |
| `shadow/md` | 0 2 4 rgba(0,0,0,.05), 0 10 24 rgba(0,0,0,.08) | 마우스를 올린 카드, 드롭다운, 과정 카드 강조 |

### 1.7 아이콘 (Tabler, `stroke={1.75}` 고정)

| 크기 | 쓰는 곳 |
|---|---|
| 14 | 배지·메타 정보 앞(장소, 일시) |
| 16 | 버튼·입력·메뉴 항목·표 액션 안 |
| 18 | 좌측 내비, 헤더 액션 아이콘(32px 박스) |
| 20 | 패널 머리 아이콘 타일(36px, `brand/subtle` 배경) |
| 22 | 통계 카드 아이콘 타일(44px, 의미 색 subtle 배경) |
| 26 | 과정 카드 커버 타일(52px, `surface/raised`) |
| 28 | 빈 상태 아이콘 타일(56px, 원형) |

아이콘만 있는 버튼은 `ActionIcon size="lg"`(32px) + 아이콘 18, 반드시 `aria-label`.

### 1.8 레이아웃

- 헤더 높이 64, 좌측 내비 폭 248, 내비 항목 높이 40(아이콘 18, 간격 12, 좌우 여백 12)
- 본문: `max-width 1200`, 바깥 여백 데스크톱 32 / 모바일 16, **모든 화면이 같은 시작선**
- 페이지 = `PageHeader` → 24 → (필터 바) → 16 → 콘텐츠 섹션들(서로 24)

## 2. 컴포넌트 규칙 (템플릿)

| 컴포넌트 | 규칙 |
|---|---|
| **PageHeader** | 브레드크럼(caption, 링크는 brand) → 8 → 제목(display) → 4 → 설명(body, secondary). 오른쪽 동작 버튼은 제목 줄 기준 아래 정렬. **모든 화면 필수**(상세도 사용, 히어로는 PageHeader 아래 카드) |
| **Button** | 기본 크기 `sm`(높이 36, 좌우 16), 아이콘 16 + 간격 8. 표·카드 안 보조 동작만 `xs`(높이 30). 한 영역에 `filled`는 하나. 보조는 `default`, 위험은 `light red` |
| **Badge** | `size="sm"`(높이 22), `variant="light"`, `radius="sm"`, 글자 caption. 아이콘을 넣으면 14 |
| **Card/Course** | `withBorder` + 그림자 2겹(0 1 2 4%, 0 6 16 5%), `radius="lg"`(14). 위 커버 92px(분류별 `cover/*` 그라데이션, 왼쪽 위 분류 배지, 오른쪽 위 52px 아이콘 타일) → 본문(여백 16/20/18/20, 간격 12): 제목 17/700 최대 2줄 → 메타(달력·사람 아이콘 14 + 13px) → 구분선 → 아래 줄(가장 빠른 일정 + `자세히` light-xs) |
| **Card/Stat** | 여백 20, 44px 아이콘 타일(의미 색 subtle) + 라벨 13 + 값 26/700 tnum + 단위. 한 줄에 4개, 폭 균등 |
| **Panel** | 카드와 같은 외곽. 머리(여백 16/20, 아래 테두리): 36px 아이콘 타일 + 제목 16/700 + 보조 13 + 오른쪽 링크. 본문은 여백 0, 리스트 아이템·표 행이 직접 들어간다 |
| **ListItem** | 여백 14/16(좁은 패널) 또는 16/20(넓은 패널), 아래 테두리. 왼쪽 날짜 타일(52×56, `brand/subtle`, 월 11 + 일 20/700) → 제목 15/600 한 줄 말줄임 + 메타(시계·장소 14) → 오른쪽 상태 배지 → 동작 |
| **Section** | 제목(heading) + 오른쪽 동작, 아래 16 뒤 내용. 섹션 카드 안 표는 카드 여백 0 + 표 셀 여백 12/16 |
| **Table** | 행 높이 48, 셀 좌우 16, 머리는 caption + `bg/subtle`, 숫자 열 오른쪽 정렬·tnum, 행 동작은 마지막 열 `ActionIcon`(32) |
| **Stat** | 라벨(caption, secondary) → 4 → 값(title 20/700, tnum). 카드 안 3~4개 가로 배치 |
| **EmptyState** | 위아래 48, 아이콘 타일 56(원형, gray light) → 16 → 제목(title) → 4 → 설명(small) → 16 → 버튼 |
| **NavItem** | 높이 40, 반지름 md, 활성은 `brand/subtle` 배경 + brand 글자·아이콘, 묶음 제목은 caption 대문자 아님(한글) |
| **Input** | `size="sm"`(높이 36), 라벨 caption 500, 라벨↔입력 6, 필드 사이 16, 왼쪽 아이콘 16 |
| **Drawer 폼** | 폭 440, 안쪽 여백 24, 필드 사이 16, 아래 버튼 줄 고정(취소 default, 저장 filled) |

## 3. 화면 템플릿 (시안: Screens 페이지, `ui-shots/*.png`)

시안 화면: `01 교육과정(메인)`, `01 다크 모드`, `02 과정 상세`, `03 내 신청 내역`, `04 과정 관리(관리자)`.
공통 뼈대: 헤더 64(로고 마크 34 + 워드마크, 가운데 검색 420 `bg/subtle`, 오른쪽 테마·알림 ActionIcon + 아바타) · 좌측 내비 248(묶음 라벨, NavItem 40, 맨 아래 안내 카드) · 본문 여백 28/32/32/32, 섹션 간격 24.

**데이터 주의**: 메인 과정 카드의 "회차 n개·남은 자리·가장 빠른 일정", 메인 통계 카드, 관리자 "다음 회차·신청/정원" 열은 지금 목록 API(`CourseSummaryResponse`: id·title·category)에 없다. 목록 API 확장(FR-01·FR-03, NFR-02 N+1 주의) 뒤에 붙이고, 그 전에는 해당 줄을 숨긴다. 통계 카드는 내 신청 내역 API(`MyEnrollmentResponse`)로 계산할 수 있다.

1. **목록형**(과정 목록): PageHeader → 필터 바(칩 + 보기 전환, 한 줄) → 카드 그리드(3열, 간격 16) → 페이지네이션 줄
2. **상세형**(과정 상세): PageHeader(브레드크럼 교육과정›과정명, 제목=과정명, 배지) → 요약 카드(설명 + Stat 3개: 회차 수, 가장 빠른 일정, 남은 자리 합) → 섹션 "회차"(회차 카드 리스트, 각 카드: 일시 title · 장소 small · 남은 자리 진행 막대 · 오른쪽 동작)
3. **표형**(내 신청 내역, 관리자 과정 관리, 명단): PageHeader(+주 동작) → 필터 바(세그먼트·검색) → 표 카드(카드 여백 0) → 페이지네이션 줄

## 4. 코드 반영 범위 (별도 구현계획에서)

- `packages/ui/src/theme.ts`(shell의 `apps/shell/src/theme.ts`는 재수출): spacing·radius·fontSizes·lineHeights·shadows·components 기본값(Button sm, Badge sm/light/sm, Card withBorder/lg/padding 20, ActionIcon variant subtle, Table verticalSpacing sm 등)
- `@eduhub/ui`: `PageHeader`(지금 course-mfe에만 있음 → 공용으로), `Section`, `StatItem`, `EmptyState` 규격 맞춤, `ICON` 상수(`{ size: 16, stroke: 1.75 }` 등)
- `constants/statusLabels`: 1.3절 색 표로 통일(두 remote가 같은 표를 쓰도록 `@eduhub/ui`로)
- 각 화면: 1.8절 레이아웃과 2절 템플릿에 맞춰 여백 값을 키로 바꾼다
