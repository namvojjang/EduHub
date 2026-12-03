# 구현계획: 사내 공통 모듈 `corp-common`과 강제 장치

- 상태: 승인됨(설계명세 `docs/design/corp-common-framework.md`, 2026-12-03)
- 브랜치: A `feature/corp-common-module`, B `feature/corp-common-adopt`(A 병합 후 시작, 각각 별도 PR)
- 범위 밖: `CorpAuthFilter`, `auth`·`notification` 패키지 전환, 스킬의 플러그인 이전

## A. corp-common 모듈 생성 (브랜치 `feature/corp-common-module`)

### T-A1 (implementer) — 모듈 생성·Gradle 연결

- 신규: `libs/corp-common/build.gradle.kts`, `libs/corp-common/src/main/java/com/example/corp/common/{ApiResponse,ErrorBody,ErrorCode,BizException,CurrentUser}.java`, 같은 패키지의 테스트(`ApiResponseTest`, `BizExceptionTest`, `CurrentUserTest` — 기존 `auth.CurrentUserTest`를 옮겨 그대로 통과시킨다. 원본은 이번 A단계에서는 지우지 않는다 — 실제 전환은 B단계)
- 설계명세 3·4절 그대로(Lombok `@Value`, Java 8 타깃)
- `backend/settings.gradle.kts`에 `includeBuild("../libs/corp-common")`, `backend/build.gradle.kts`에 `implementation("com.example.corp:corp-common:1.0.0")` 추가. **기존 `backend` 코드는 이 작업에서 전혀 수정하지 않는다** — import만 추가됐을 뿐 아직 아무도 새 타입을 쓰지 않는 상태로 끝난다.
- 완료 명령:
  1. `cd backend && ./gradlew :corp-common:test` — 통과 확인(출력 포함 보고)
  2. `cd backend && ./gradlew dependencies --configuration runtimeClasspath | grep corp-common` — `project :corp-common`으로 대체됐는지 확인
  3. `cd backend && ./gradlew check` — 기존 코드를 안 건드렸으므로 그대로 통과해야 한다(실패하면 원인을 보고하고 멈춘다 — 이 작업 범위에서 고치지 않는다)

### T-A2 — 검토 → PR

- reviewer로 diff 검토(심각·경고는 implementer가 수정, 최대 2회)
- 새 모듈 하나 추가 + 기존 코드 무변경(설정 파일 2곳의 추가 줄만)이라 critical-reviewer는 생략(CLAUDE.md 5번 규칙: 위험이 낮은 단일 계층 작업)하고 reviewer 승인만으로 PR 진행
- PR 생성(Conventional Commits + 한국어 설명), 병합은 개발자 지시로

## B. 적용·강제 (브랜치 `feature/corp-common-adopt`, A 병합 후 시작)

### T-B1 (implementer) — 스킬·참조 코드·ArchUnit 작성

- 신규: `.claude/skills/corp-common/SKILL.md`(설계명세 5절 ②), `backend/src/test/java/.../architecture/CorpRulesTest.java`(설계명세 5절 ⑤)
- `course` 패키지의 컨트롤러 하나(과정 등록 API 등)를 먼저 전환해 "골든 예제"로 삼고 스킬에 인용
- 완료 명령: 이 시점(전환 전)에 `CorpRulesTest`를 **실패하는 상태로 먼저 한 번 돌려** 위반 목록을 보고에 남긴다(교재 권장 — 테스트가 실제로 거르는지 증명). ArchUnit 버전이 Gradle 7.6.4/Java 8과 안 맞으면 호환되는 버전으로 조정하고 사유를 보고.

### T-B2 (implementer) — course·enrollment 전환

- 설계명세 6절 범위 그대로: 기존 도메인 예외 → `ErrorCode`+`BizException`, `auth.CurrentUser` 삭제 후 `corp-common.CurrentUser`로 교체, 컨트롤러 반환 타입 `ApiResponse<T>`로 변경, `GlobalExceptionHandler`에 `BizException` 핸들러 추가
- **`corp-common`에 없는 메서드를 쓰지 않는다** — 막히면(컴파일 오류) 추측해서 비슷한 이름을 쓰지 말고 보고
- 완료 명령: `cd backend && ./gradlew check`(이번엔 `CorpRulesTest` 포함 전체 통과 확인), 기존 `course`·`enrollment`·`common/error` 테스트가 회귀 없이 통과하는지 확인(실패 테스트 목록이 있으면 그대로 보고, 임의로 테스트를 고치지 않는다)

### T-B3 (메인 세션) — 실제 응답 확인 + 프론트 클라이언트 재생성

- 백엔드(8080)를 띄워 전환된 API 1~2개를 직접 호출해 `{"success":true,"data":...}` 모양 확인
- `cd frontend && npm run generate:api` 재생성 → `frontend` 테스트·빌드 통과 확인
- API 클라이언트가 바뀌어 프론트 쪽 타입 오류가 나면, 그 수정은 범위에 포함할지 별도 작업으로 뺄지 규모를 보고 개발자에게 확인

### T-B4 — 검토 → critical-reviewer → PR

- reviewer로 diff 검토
- **critical-reviewer 필수**(기존 운영 중인 도메인 코드의 예외·응답 포맷 변경, 회귀 위험 — CLAUDE.md 3번) — 특히 기존 테스트 커버리지(NFR-05, 70%)가 전환 후에도 유지되는지, `GlobalExceptionHandler` 통합이 기존 예외 처리 동작을 바꾸지 않는지 중점 검토 요청
- PR 생성, 병합은 개발자 지시로

## 위험

| 위험 | 대응 |
|---|---|
| ArchUnit·Lombok 버전이 Gradle 7.6.4/Java 8과 안 맞음 | T-A1·T-B1 완료 명령에서 먼저 확인, 호환 버전으로 조정 후 사유 보고 |
| 응답 포맷 변경으로 프론트가 깨짐 | T-B3에서 재생성·빌드·테스트로 확인, 범위가 크면 보고 후 별도 작업으로 분리 |
| 기존 예외 처리 테스트 회귀 | T-B4에서 critical-reviewer가 중점 확인 |
| 범위가 커져 course·enrollment 밖까지 건드리게 됨 | 설계명세 6절대로 두 패키지만, implementer에게 범위를 명시 |
