# 설계명세: CI(빌드·테스트·포맷·커버리지 검사) (NFR-05)

- 상태: 승인됨 (2026-12-03)
- 관련: NFR-05(품질), NFR-07(MFE 세 앱 구조), NFR-08(AI 없이 설명 가능)
- 참고: 교육 7회차 1장(빌드 파이프라인, GitHub Actions), `eduhub-team-kit` 플러그인의 `scripts/format.sh`(기존 포맷 훅과 같은 도구·범위를 그대로 CI에 올린다)
- 원칙: **기존에 로컬에서 돌리던 명령(`./gradlew check`, `npm test`)을 PR마다 자동으로 돌아가게 만드는 것**이 전부다. 새 기능 코드는 만들지 않는다.
- 범위 밖: 스테이징 배포·환경 분리(NFR-06, 다음 회차), 사내 공통 모듈, 토큰 사용량 리포트, self-hosted runner(배포 단계에서만 필요). 브랜치 보호 규칙(필수 상태 체크) 자체는 GitHub Settings 화면에서 **사람이** 설정해야 하는 영역이라 8절에 안내만 적는다.

## 1. 지금 상태

- `.github/workflows/`가 없다 — PR을 올려도 자동 검사가 없고, 리뷰어가 로컬에서 수동으로 `./gradlew test`, `npm test`를 돌려야 한다.
- 백엔드: `./gradlew check`가 `test` + `spotlessCheck`(google-java-format)를 포함한다(`backend/build.gradle.kts`). **커버리지 측정 도구(JaCoCo)가 없다** — NFR-05의 "70% 이상"을 확인할 방법이 없다.
- 프론트엔드: 루트 `npm test`가 세 앱 + `packages/ui`·`packages/http`를 `--workspaces --if-present`로 돈다(Vitest). **포맷 검사 스크립트가 없다** — `prettier`는 의존성에만 있고, 수정한 파일만 `eduhub-team-kit` 플러그인의 `scripts/format.sh`가 조용히 고쳐 쓸 뿐 "틀렸으면 실패"하는 검사는 없다.
- 둘 다 Gradle 래퍼(`backend/gradlew`)·npm lockfile(`frontend/package-lock.json`)이 커밋돼 있어 CI에서 그대로 재현 가능하다.

## 2. 목표

PR을 열거나 커밋을 추가하면, 그리고 `main`에 병합되면:
1. 백엔드: 빌드되고, 전체 테스트가 통과하고, 포맷(Spotless)이 맞고, **서비스 계층 클래스의 라인 커버리지가 70% 이상**이어야 한다.
2. 프론트엔드: `apps/*`·`packages/ui`의 테스트가 통과하고, `prettier --check`로 포맷이 맞아야 한다.
3. 하나라도 실패하면 GitHub가 PR에 ✗로 표시한다(병합 자체를 막는 "필수 상태 체크"는 8절의 별도 저장소 설정이 있어야 완성됨).

## 3. 워크플로우 설계

파일: `.github/workflows/ci.yml`

```yaml
name: CI
on:
  pull_request:
    branches: [main]
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  backend:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_USER: eduhub_ci
          POSTGRES_PASSWORD: eduhub_ci
          POSTGRES_DB: eduhub_ci
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    env:
      POSTGRES_HOST: localhost
      POSTGRES_PORT: 5432
      POSTGRES_USER: eduhub_ci
      POSTGRES_PASSWORD: eduhub_ci
      POSTGRES_DB: eduhub_ci
      POSTGRES_TEST_DB: eduhub_ci_test
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '8'
          cache: gradle
      - name: Create test database
        run: PGPASSWORD="$POSTGRES_PASSWORD" createdb -h "$POSTGRES_HOST" -p "$POSTGRES_PORT" -U "$POSTGRES_USER" "$POSTGRES_TEST_DB"
      - run: ./gradlew check
        working-directory: backend

  frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '24'
          cache: npm
          cache-dependency-path: frontend/package-lock.json
      - run: npm ci
        working-directory: frontend
      - run: npm test
        working-directory: frontend
      - run: npm run format:check
        working-directory: frontend
```

- 두 job은 서로 의존하지 않아 **동시에** 실행된다(빠른 피드백).
- `pull_request`는 PR 대상 브랜치가 `main`일 때만, `push`는 `main`에 실제 병합됐을 때(merge commit)만 — 모든 브랜치에 대해 돌리지 않아 러너 사용량을 아낀다.
- `actions/setup-java`(`cache: gradle`)·`setup-node`(`cache: npm`)의 캐시 기능으로 Gradle/npm 의존성을 재사용한다(최초 실행만 느림).
- Java 8은 `backend/build.gradle.kts`의 `sourceCompatibility`에 맞춘 것이다. **Node 버전은 24(로컬과 동일)** — Node 20은 2026-04-30에 지원이 끝났다(EOL, 일정대로 종료)라서 CI 전용으로 구버전을 쓸 이유가 없어 로컬과 같은 24로 맞춘다.
- 백엔드 테스트는 PostgreSQL이 있어야 한다(`backend/src/test/resources/application-test.yml`). `services.postgres`로 PR마다 새 컨테이너를 띄우고, `POSTGRES_TEST_DB`(`eduhub_ci_test`)를 `POSTGRES_DB`(`eduhub_ci`)와 다르게 둔다 — 같으면 `TestDatabaseGuard`가 모든 테스트를 막는다(`backend/CLAUDE.md`). 이 두 값은 CI 컨테이너가 매번 새로 떠서 끝나면 사라지는 **일회성 접속 정보**일 뿐이라 시크릿으로 두지 않고 YAML에 평문으로 적는다(운영 DB 접속 정보가 아님).
- `POSTGRES_DB`로 지정한 DB는 postgres 이미지가 기동 시 자동으로 만들지만, `POSTGRES_TEST_DB`(`eduhub_ci_test`)는 별도 DB라 `createdb` 스텝으로 직접 만든 뒤에 `./gradlew check`를 돌린다.

## 4. 백엔드 커버리지(JaCoCo) 추가

`backend/build.gradle.kts`에 플러그인과 검증 규칙을 추가한다.

```kotlin
plugins {
    // 기존 plugins 블록에 추가
    jacoco
}

jacoco {
    toolVersion = "0.8.8" // Java 8 호환 마지막 계열
}

tasks.jacocoTestReport {
    dependsOn(tasks.test)
    reports {
        xml.required.set(true)
        html.required.set(true)
    }
}

tasks.jacocoTestCoverageVerification {
    dependsOn(tasks.jacocoTestReport)
    violationRules {
        rule {
            element = "CLASS"
            includes = listOf("com.example.eduhub.*.*Service")
            limit {
                counter = "LINE"
                minimum = "0.70".toBigDecimal()
            }
        }
    }
}

tasks.check {
    dependsOn(tasks.jacocoTestCoverageVerification)
}
```

- "서비스 계층"은 패키지 이름이 아니라 **클래스 이름이 `*Service`로 끝나는 것**으로 정의한다(`AuthService`, `CourseAdminService`, `CourseQueryService`, `EnrollmentService`, `EnrollmentAdminService`, `MyEnrollmentQueryService` 등 — 현재 저장소에 `service` 패키지가 따로 없고 도메인 패키지 안에 섞여 있기 때문).
- `check`가 커버리지 검증에 의존하므로, 로컬 `./gradlew check`와 CI가 **같은 기준으로 같은 이유로** 실패한다(NFR-08: 사람이 이유를 알 수 있어야 함).
- 지금 커버리지가 70% 미만인 `*Service` 클래스가 있으면 **이 작업 범위에서 테스트를 추가하지 않고**, 구현계획 단계에서 실제 수치를 측정해 미달 목록을 개발자에게 보고한다(테스트 추가는 범위 밖 — 별도 작업으로 분리).

## 5. 프론트엔드 포맷 검사 추가

루트 `frontend/package.json`에 스크립트 추가:

```json
"format:check": "prettier --check \"apps/*/src/**/*.{ts,tsx}\" \"packages/http/src/**/*.{ts,tsx}\" \"packages/ui/src/**/*.{ts,tsx}\""
```

- 기존 포맷 훅(`eduhub-team-kit` 플러그인의 `scripts/format.sh`)이 다루는 범위(`*.ts`, `*.tsx`, `src/` 안)와 똑같이 맞춰 `node_modules`·`dist`·`build` 산출물은 검사하지 않는다.
- 생성 코드(`packages/api-client`)는 검사 대상에서 제외한다 — CLAUDE.md 생성 클라이언트 보호 규칙과 일치.
- `.prettierrc`(이미 있음: `singleQuote`, `printWidth: 100`)에 `"endOfLine": "auto"` 한 줄을 추가한다. 이 저장소는 `core.autocrlf=true`로 체크아웃되어, 실제 커밋된 내용은 LF인데도 Windows 로컬 워킹트리는 CRLF로 보인다(구현 중 직접 확인: `git cat-file -p`로는 LF, 로컬 파일은 CRLF). prettier 기본값(`endOfLine: "lf"`)은 이 차이만으로 거의 모든 파일을 "포맷 틀림"으로 잡아내 로컬 Windows에서 `format:check`가 항상 실패했다. `"auto"`는 파일의 기존 줄바꿈을 그대로 인정하고 검사하므로 로컬(CRLF)·CI(LF) 모두 올바르게 통과한다. 새 설정 **파일**은 만들지 않는다(기존 `.prettierrc`에 한 줄만 추가). 줄바꿈을 저장소 쪽에서도 보장하도록 `.gitattributes`에 `*.ts`·`*.tsx`를 `eol=lf`로 추가했다(기존 커밋된 내용은 이미 LF라 blob은 바뀌지 않음, 새로 커밋되는 파일부터 적용).
- `format:check`를 추가하며 실제로 포맷이 깨져 있던 `course-mfe`의 훅 파일 5개(`useAdminCourses.ts`, `useCourseAdminActions.ts`/`.test.ts`, `useCourses.ts`/`.test.ts`)를 `prettier --write`로 정리했다 — 줄바꿈과 제네릭 표기(`<T,>` → `<T>`)만 바뀌었고 동작 변경은 없다.

## 6. 실패 시 동작

| 실패 지점 | 결과 |
|---|---|
| 백엔드 테스트 실패 | `backend` job 실패 → PR에 ✗ |
| Spotless 포맷 틀림 | `backend` job 실패(`spotlessCheck`) → `./gradlew spotlessApply` 후 커밋 안내 |
| 커버리지 70% 미만 | `backend` job 실패(`jacocoTestCoverageVerification`) |
| 프론트 테스트 실패 | `frontend` job 실패 |
| prettier 포맷 틀림 | `frontend` job 실패 → `npx prettier --write` 안내 |

## 7. 확인(테스트) 시나리오

이 작업물은 "설정"이라 코드 테스트가 아니라 **Actions 탭에서 실제로 돌려서 확인**한다. 구현계획에 아래를 작업 완료 조건으로 넣는다.
1. 정상 상태의 PR → 두 job 모두 녹색(success)
2. 일부러 테스트 하나를 깨뜨린 커밋 → 테스트에 실패 → 해당 job만 ✗, 되돌리면 다시 녹색
3. 포맷을 일부러 어긴 커밋 → `spotlessCheck`/`prettier --check`만 실패(테스트는 통과) → 깨뜨린 지점을 구분해서 보여 줌
4. 커버리지 70% 미만이 되도록 `*Service` 클래스 하나에 조건을 추가한 커밋 → `jacocoTestCoverageVerification` 실패

(2)~(4)는 구현계획에서 임시 브랜치로 확인한 뒤 해당 커밋은 되돌리고 병합하지 않는다.

## 8. 개발자가 직접 해야 하는 일 (GitHub 저장소 Settings)

구현(워크플로우 파일 작성)이 끝나도, **"필수 상태 체크"는 저장소 Admin 권한자가 GitHub 화면에서 직접 켜야** 완성된다. PR이 머지되고 Actions가 한 번 이상 실행된 뒤:

1. GitHub 저장소 → **Settings → Branches**(또는 **Rules → Rulesets**, UI는 저장소 플랜에 따라 다름)
2. `main`을 대상으로 하는 규칙 추가(또는 기존 규칙 편집)
3. **"Require status checks to pass before merging"** 체크
4. 체크 목록에서 **`backend`**, **`frontend`**(workflow의 job 이름) 선택 — 한 번 이상 실행된 적이 있어야 목록에 뜬다
5. 저장

> 참고: 브랜치 보호 규칙은 **Private 저장소 기준 GitHub Free에서도 가능**합니다(Pro/Team 이상이 필요한 건 다음 회차의 Environments 필수 승인자 설정입니다). 지금 단계에서는 저장소가 Public/Private인지 신경 쓸 필요가 없습니다.

## 9. 다음 단계와의 경계

- 이 설계는 **빌드·테스트·포맷·커버리지**(NFR-05)까지만 다룬다.
- 스테이징 자동 배포, 환경(dev/test/staging/prod) 분리, self-hosted runner, `docs/runbook.md`는 **NFR-06**으로 별도 설계명세를 다음에 작성한다.
