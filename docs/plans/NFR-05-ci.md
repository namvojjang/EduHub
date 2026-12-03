# 구현계획: CI(빌드·테스트·포맷·커버리지 검사) (NFR-05)

- 상태: 승인됨 (설계명세 `docs/design/NFR-05-ci.md` 승인, 2026-12-03)
- 브랜치: `chore/nfr05-ci`
- 범위: `.github/workflows/ci.yml` 신설, 백엔드 JaCoCo 커버리지 검증(`*Service` 클래스 70%), 프론트 `format:check` 스크립트 신설
- 범위 밖: 스테이징 배포·환경 분리(NFR-06), 브랜치 보호 규칙 설정(GitHub Settings — 개발자가 직접), 미달 커버리지 보완용 테스트 추가(발견만 하고 별도 작업으로 분리)

## 1. 작업

### T1 (implementer) — 백엔드 JaCoCo 추가 및 현재 커버리지 측정

- 변경 파일: `backend/build.gradle.kts`
- 설계명세 4절 그대로: `jacoco` 플러그인(`toolVersion = "0.8.8"`), `jacocoTestReport`(xml+html), `jacocoTestCoverageVerification`(`element=CLASS`, `includes=["com.example.eduhub.*.*Service"]`, `LINE` 커버리지 `minimum=0.70`), `tasks.check`가 검증에 의존
- 완료 명령: `cd backend && ./gradlew check`
  - **성공하면**: 그대로 커밋
  - **`jacocoTestCoverageVerification`에서 실패하면**: 코드나 테스트를 고치지 않는다. `./gradlew jacocoTestReport` 결과(`build/reports/jacoco/test/html/index.html` 또는 콘솔 위반 메시지)에서 70% 미만인 `*Service` 클래스 이름과 수치를 적어 보고한다. 이 작업은 **빌드 통과 확인이 아니라 "지금 수치가 몇 %인지" 보고가 목적**이며, 미달이 있으면 T1 완료 조건은 "미달 목록을 작업 결과에 적었는가"로 바꾼다(아래 2절 참고).

### T2 (implementer) — 프론트엔드 포맷 검사 스크립트 추가

- 변경 파일: `frontend/package.json`
- 설계명세 5절 그대로: 루트에 `"format:check": "prettier --check \"apps/*/src/**/*.{ts,tsx}\" \"packages/http/src/**/*.{ts,tsx}\" \"packages/ui/src/**/*.{ts,tsx}\""` 추가(생성 코드인 `packages/api-client`는 제외)
- 완료 명령: `cd frontend && npm run format:check`
  - 지금 포맷이 깨진 파일이 있어 실패하면, **직접 `--write`로 고치지 말고** 깨진 파일 목록을 보고한다(이 작업 범위는 스크립트 추가이지 전체 재포맷이 아니다). 목록이 적으면(5개 이하) `npx prettier --write`로 같이 정리해도 된다고 보고에 적어 재량을 남긴다.

### T3 (implementer) — CI 워크플로우 작성

- 변경 파일: `.github/workflows/ci.yml` (신규)
- 선행조건: T1·T2가 먼저 병합(또는 같은 브랜치에 먼저 커밋)되어 있어야 `check`·`format:check`가 CI에서 의미가 있다 — 순서대로 진행(T1 → T2 → T3), 같은 브랜치 안에서 순차 커밋해도 된다
- 설계명세 3절의 YAML 그대로(`backend`/`frontend` 두 job, `pull_request`+`push`(main) 트리거, `permissions: contents: read`, `backend` job에 `postgres:16` 서비스 컨테이너 + `POSTGRES_*`/`POSTGRES_TEST_DB` env, `actions/setup-java@v4`(temurin 8, `cache: gradle`), `actions/setup-node@v4`(24, npm 캐시))
- 로컬에서는 Actions를 돌릴 수 없으므로, 이 작업의 "완료"는 **YAML 문법과 각 `run` 명령이 로컬에서 그대로 성공하는지**로 확인한다: `cd backend && POSTGRES_HOST=localhost POSTGRES_PORT=5432 POSTGRES_USER=eduhub_ci POSTGRES_PASSWORD=eduhub_ci POSTGRES_DB=eduhub_ci POSTGRES_TEST_DB=eduhub_ci_test ./gradlew check`(로컬에 같은 이름의 임시 DB·계정을 만들어 재현), `cd frontend && npm ci && npm test && npm run format:check`

### T4 (메인 세션, implementer 아님) — 실제 Actions 확인

- 브랜치를 push하고(사람 승인 필요: `git push`는 `.claude/settings.json`의 ask 목록) PR을 열어, GitHub Actions 탭에서 `backend`·`frontend` 두 job이 성공하는지 확인한다.
- 설계명세 7절의 (2)~(4) 확인은 **선택**: 시간이 되면 임시 커밋으로 "테스트 실패/포맷 깨짐/커버리지 미달"이 각각 올바른 job만 실패시키는지 보여주고, 확인 후 그 커밋은 되돌린다(병합하지 않음). 시간이 부족하면 생략하고 정상 케이스((1) 두 job 성공)만 확인해도 된다.

### T5 — 검토 → critical-reviewer → PR

- reviewer로 T1~T3 diff 검토 (CLAUDE.md 2절 기준: 심각·경고는 implementer가 수정, 최대 2회)
- critical-reviewer로 설계명세 + 전체 diff 최종 검토
- PR 생성 (CLAUDE.md 커밋/PR 규칙: Conventional Commits + 한국어 설명)

## 2. 커버리지 미달 시 처리 (위험 영역)

T1에서 70% 미만인 `*Service` 클래스가 나오면:
1. T1은 "빌드 실패"가 아니라 "수치 보고"로 완료 처리한다(`jacocoTestCoverageVerification`의 `minimum`은 설계명세대로 0.70 유지 — 기준을 낮추지 않는다).
2. 미달 클래스 목록과 현재 수치를 개발자에게 보고하고, 테스트 보강은 **이 PR에 포함하지 않는다** — 별도 작업(예: `NFR-05-service-coverage` 후속)으로 분리할지 개발자 지시를 받는다.
3. 단, 보고 후 `./gradlew check`가 실패한 상태로는 T3(CI 작성)·T4(실제 PR)를 진행할 수 없으므로(통과하는 기준선이 있어야 CI가 의미 있음), 개발자 지시 전까지는 `minimum`을 임시로 실측치보다 살짝 낮게(예: 현재 수치 - 1%p) 설정해 두고 **"임시값, 70%로 올리는 후속 작업 필요"** 주석을 남긴다. 이 결정은 구현 중 개발자에게 바로 보고한다.

## 3. 위험

| 위험 | 대응 |
|---|---|
| 서비스 클래스 커버리지가 70% 미만 | 2절 절차대로 보고 후 임시값 처리, 테스트 추가는 범위 밖 |
| JaCoCo 0.8.8이 Gradle 7.6.4/Java 8과 안 맞음 | T1 완료 명령(`./gradlew check`) 실행 자체로 확인, 안 맞으면 호환되는 버전으로 조정하고 변경 사유를 보고 |
| `prettier --check` 대상 glob이 기존 포맷 훅 범위와 달라 평소에 안 걸리던 파일이 걸림 | T2에서 실패 목록을 그대로 보고(임의로 범위를 좁히지 않음), 과도하면 개발자와 glob 조정 |
| `git push`가 ask 목록에 있어 T4를 자동으로 진행 못함 | T4는 메인 세션이 사람에게 push 승인을 받고 진행 |
| 브랜치 보호 규칙(필수 상태 체크)은 이 작업으로 완성되지 않음 | 설계명세 8절 안내를 PR 설명/완료 보고에 다시 한 번 적어 개발자가 잊지 않게 한다 |
