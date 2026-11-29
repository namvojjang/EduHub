# 구현계획: 화면 디자인 정리 (UI)

- 설계명세: `docs/design/UI-polish.md` (승인됨 2026-11-27). 시안: `docs/design/mockups/ui-polish.html` (승인됨, "시안대로 구현")
- 상태: 승인됨 (2026-11-27, "시안대로 구현")
- 브랜치: `feature/week6-ui-polish`
- 진행: 작업마다 `eduhub-team-kit:implementer` → `eduhub-team-kit:reviewer`(심각·경고 수정·재검토 최대 2회) → critical-reviewer → PR
- 공통 제약: **동작·API·라우트 변경 없음**(보이는 모양만). 접근 이름(aria-label)·역할은 유지. Mantine 8.3 컴포넌트와 테마 토큰만(임의 hex 금지, `light-dark()`/토큰). remote끼리 import 금지(`frontend/CLAUDE.md`)
- 완료 명령(`frontend/`): `npm test`, 세 앱 `npm run build -w apps/...`. 실제 출력 보고
- 순서 제약: D-06 PR #18이 shell(`App`·`AppLayout`)과 `EnrollButton`을 고치므로 **T1은 그 파일을 건드리지 않고**, T2(테마·shell)는 #18 병합 뒤 main을 합친 다음 한다

## T1. 공통 규칙 + 화면 (course-mfe, enrollment-mfe, `@eduhub/ui`)

- `packages/ui`: `tableColumns.ts` — 설계 2-3 프리셋(text/num/date/status/check/action: `ta`, `w`, `tabular-nums` 스타일)과 테스트. `PageHeader`를 ui로 옮길지 판단(두 remote가 쓰면 ui, 아니면 각 앱) — 보고
- 모든 페이지 `Container size="lg"`(가운데), 간격은 설계 2-0 값(페이지 32 / 섹션 사이 32 / 카드 안 24 / 요소 16)
- 페이지 머리: 경로(Breadcrumbs) → 제목(28/700) + 오른쪽 주요 버튼 → 설명/메타(dimmed)
- 카드: `withBorder`, `radius="lg"`(12px), `shadow="xs"`, 안쪽 `p="lg"`. 표는 카드 안, 머리글 배경(`gray.0`/다크 대응), 행 구분선만, hover 강조
- 과정 목록 카드(시안 ①): 분류 배지, 제목, 설명 2줄 말줄임, 아래 구분선 + "자세히 보기 →". 회차 요약은 넣지 않음(설계 Q3)
- 과정 상세 회차 카드(설계 2-6): 일정·장소 / 남은 자리 숫자 + 짧은 막대(최대 160px) / 상태 배지 + 신청 버튼 자리 — 한 줄 가운데 정렬, 768px 미만 세로
- 과정 관리 목록: **과정 이름 = 상세 링크**, ⋯ 메뉴에는 "종료"만
- 과정 관리 상세(시안 ②): 머리(제목 + 분류·상태 배지 + 설명, 오른쪽 "과정 정보 수정"), 회차 섹션 머리("회차 n개" + "회차 추가"), 표 정렬 규칙, "명단·수료" 버튼(교육 완료 회차는 light 강조, 나머지 default "명단"), 동작 없는 관리 칸은 "–"
- 내 신청 내역: 표 정렬 규칙, 머리, 카드
- 명단(시안 ③): 경로(과정 관리 / 과정명 / 명단), 제목 "명단·수료", 메타 한 줄(일정 · 장소 · 정원 · 상태 배지), 확정자 섹션 머리 오른쪽에 처리 버튼(미수료 light red, 수료 filled), 표 정렬, 대기자 섹션
- **건드리지 않음**: `EnrollButton`, shell 전체, 백엔드
- 테스트: 기존 통과(깨지면 의도 확인 후 쿼리만 수정, 동작 단언은 유지). 새 테스트: 관리 목록 이름 링크 href, 회차 표 "명단·수료" 버튼 경로, `tableColumns`

커밋: `style(frontend): 표 정렬·간격·카드 규칙 적용과 관리 동선 개선(UI)`

## T2. 테마·shell (PR #18 병합 뒤)

- main 병합 후 `apps/shell/src/theme.ts`: 설계 2-0 토큰(Card/Paper/Table/Button 기본값, 페이지 배경), `AppLayout` 헤더·메뉴 간격(시안 머리 64px, 메뉴 240px, 항목 40px)
- 커밋: `style(shell): 테마 토큰과 헤더·메뉴 간격(UI)`

## T3. 확인과 PR

- 브라우저 3000(1440·1024·375, 다크)에서 7개 화면 전후 스크린샷을 개발자에게 보인다
- critical-reviewer → PR. `frontend/CLAUDE.md` UI 절에 규칙 요약
