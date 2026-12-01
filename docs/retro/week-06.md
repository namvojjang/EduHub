# 6주차 회고 메모

- 기간: 2026-11-23 ~ 11-30
- 진행 현황 리포트: https://claude.ai/artifact/U8NkQnb84UhhCAepGeswwa (아티팩트, 비공개 — 팀·강사에게 공유 메뉴로 공유) · 같은 내용의 HTML: `docs/reports/week-06.html`
- 근거: `docs/retro/week-06-gitlog.txt`(병합 제외 커밋 60개), 테스트 출력(main cc72019: 백엔드 266, 프론트 255, 실패 0), GitHub 병합 PR #6~#20

## 사용량 (/usage에서 확인)
| 팀원 | 이번 주 | 지난주 | 비고 |
|---|---|---|---|
| A | 주간 한도 85% (12-01 기준, 12-02 01:00 초기화), 5시간 한도 25% | 자료 없음(기록 안 함) | 병렬 세션 사용(MFE T2·T3, 로그인 먼저, 디자인 시스템). 5시간 한도 2회 |

## 직접 고친 것 / Claude에게 맡긴 것
- 직접: 설계 결정 승인(MFE Q1~Q6, FR-09 Q1~Q6과 "같은 트랜잭션" 개정, D-06 로그인 먼저, 디자인 시안), 저장소 신뢰 승인, 플러그인 저장소 main 첫 푸시, `.env` 수정, `check --rerun-tasks` 직접 실행, 병합 지시
- Claude: 설계명세·구현계획, implementer·reviewer·critical-reviewer 진행, 브라우저 확인, PR 작성, 병렬 세션 조율
- (팀이 더 적기)

## 이번 주 결정 사항
- NFR-07: 프론트엔드를 shell + course-mfe + enrollment-mfe로 분리, 토큰 처리는 `@eduhub/http`, 공용 UI는 `@eduhub/ui`
- FR-09: 알림은 같은 트랜잭션 커밋 직전(BEFORE_COMMIT)에 기록 — AFTER_COMMIT + REQUIRES_NEW는 커넥션 풀 고갈
- D-06: 모든 화면·API는 로그인 후 사용
- UI: 8px 간격 체계, 표 정렬 규칙, 관리 동선(과정 이름 링크, 명단·수료 버튼)
- NFR-06: 테스트는 개발 DB의 별도 스키마(eduhub_test), 공통 `.claude` 자산은 팀 플러그인 `eduhub-team-kit`

## 다음 주 계획
- 한 주소 배포(Step 4) 병합 후 7회차 CI/CD·자동 배포
- 디자인 시스템 작업 마무리
- 과정 목록 요약 필드(설명·다음 회차·남은 자리), D-02 남은 규칙
- (팀이 더 적기)
