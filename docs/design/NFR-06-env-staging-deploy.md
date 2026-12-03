# 설계명세: 환경 분리·비밀 관리·승인 스테이징 배포·런북 (NFR-06)

- 상태: 승인됨 (2026-12-03, 스테이징 포트 8081·DB `eduhub_staging` — 추천안 그대로 채택)
- 관련: NFR-06(운영성), NFR-03(보안, 비밀 관리), NFR-05(CI — `.github/workflows/ci.yml`은 PR #26로 이미 완료)
- 참고: 교육 7회차 1-3·1-4절(환경 분리·런북 원칙), Step 6~8(프로필·비밀, 승인 배포, 런북)
- 전제: **이 개발 PC가 곧 스테이징 PC다**(개발자 확인). self-hosted runner는 이 PC에 등록한다.
- 범위 밖: **운영(prod) 배포**는 이번 회차에서 다루지 않는다(교재도 실습은 staging 하나뿐). `application-prod.yml`·운영 Environment는 만들지 않는다. `docs/design/NFR-06-web-deploy.md`(한 주소 배포, 6주차 완료)의 내용은 그대로 두고 그 위에 올린다. 사내 공통 모듈·토큰 리포트는 다음 설계명세.

## 0. 전체 그림과 작업 분리

이 요구사항은 성격이 다른 세 가지를 포함해서, **설계는 한 문서로 쓰되 구현은 세 브랜치로 나눈다**(CLAUDE.md 5번 규칙: 여러 계층에 걸친 작업은 쪼개서 진행).

| 구분 | 브랜치 | 내용 | 사람이 직접 할 일 |
|---|---|---|---|
| A | `chore/nfr06-env-secrets` | 스테이징 프로필(`application-staging.yml`), `.env.example` 추가 변수 | 없음(일반 코드) |
| B | `chore/nfr06-staging-deploy` | `deploy-backend.yml`·`deploy-frontend.yml`·`runner-check.yml`, 배포 스크립트 5개 | **러너 등록, GitHub Environment·Secrets 설정, 실제 배포 실행 확인** |
| C | `docs/nfr06-runbook` | `docs/runbook.md` | **롤백 등 핵심 절차를 실제로 한 번 실행해서 확인**(Claude는 실행 안 함) |

A → B → C 순서로 진행한다(B의 배포 대상이 있어야 C의 롤백 절차를 실제로 확인할 수 있다).

## 1. 지금 상태

- 프로필: `application.yml`(공통) + `application-dev.yml`(로컬 PostgreSQL) + `application-test.yml`(테스트 스키마, NFR-05 PR에서 CI용 env도 맞춤). **스테이징 전용 프로필이 없다** — 지금 스테이징 배포를 하면 dev 설정(로컬 DB 직접 접속 가정)을 그대로 쓰게 된다.
- 비밀: `.env`(커밋 금지) + `.env.example`(이름만). `POSTGRES_HOST/PORT/DB/USER/PASSWORD`, `EDUHUB_JWT_SECRET`, `EDUHUB_WEB_ROOT` 변수가 이미 이 방식을 쓴다 — **이 관례를 스테이징에도 그대로 따른다**(교재가 제안하는 `DB_URL` 통짜 변수 대신, 기존 분리된 변수명 유지).
- 배포: `scripts/deploy-frontend.ps1`/`.sh`만 있다(수동 실행, 6주차). 백엔드 배포 스크립트·자동화된 승인 배포가 없다 — 지금은 사람이 backend를 직접 `bootRun`하거나 jar를 수동으로 올려야 한다.
- `.github/workflows/`에는 `ci.yml`만 있다(빌드·테스트, 배포 아님).
- `docs/runbook.md`가 없다 — 배포·롤백·핫픽스 절차가 문서화돼 있지 않다.
- 저장소는 **Public**이다. self-hosted runner는 Public 저장소에서 `pull_request`(특히 포크 PR) 트리거와 함께 쓰면 임의 코드 실행 위험이 있다 — 이 설계의 배포 워크플로우는 `push`(main)·`workflow_dispatch`만 쓰고 `pull_request`는 쓰지 않아 이 위험을 피한다(3절 참고).

## 2. 목표 구조

```
backend/src/main/resources/
  application.yml          (그대로)
  application-dev.yml       (그대로)
  application-staging.yml   (신규)
backend/src/test/resources/
  application-test.yml      (그대로)

.github/workflows/
  ci.yml                 (그대로, NFR-05)
  deploy-backend.yml     (신규)
  deploy-frontend.yml    (신규)
  runner-check.yml       (신규, 아무것도 안 바꾸고 러너 상태만 확인)

scripts/
  deploy-frontend.ps1/.sh  (그대로, 6주차)
  deploy-backend.ps1/.sh   (신규)
  new-jwt-secret.ps1        (신규)
  register-backend-task.ps1 (신규, 스테이징 PC에서 1회 실행)
  changed-frontend-apps.sh  (신규)

docs/
  runbook.md (신규)
```

## 3. A. 환경 분리 (스테이징 프로필·비밀)

### 3-1. `backend/src/main/resources/application-staging.yml` (신규)

`application-dev.yml`과 같은 관례(변수만, 기본값 없음 — 값이 없으면 기동 실패해서 실수를 바로 드러낸다)를 따르되, dev와 달리 **운영 성격의 안전장치**를 켠다.

```yaml
# 스테이징(이 PC의 PostgreSQL). 값은 환경 변수로만 받는다 — 기본값 없음(NFR-03, NFR-06).
# 개발과 달리 접속 정보가 없으면 기동을 실패시킨다(실수로 dev DB에 붙는 사고 방지).
# 포트는 개발(8080)과 겹치지 않게 8081로 고정 — 이 PC가 개발·스테이징 겸용이기 때문(결정 사항, 7절).
server:
  port: 8081

spring:
  datasource:
    url: jdbc:postgresql://${POSTGRES_HOST}:${POSTGRES_PORT}/${POSTGRES_DB}
    username: ${POSTGRES_USER}
    password: ${POSTGRES_PASSWORD}

springdoc:
  swagger-ui:
    enabled: false   # 스테이징부터는 API 문서 화면을 끈다

logging:
  level:
    root: INFO
```

- `POSTGRES_DB` 값은(환경변수이므로 이 파일에는 안 나타나지만) GitHub `staging` Environment Secrets에 **`eduhub_staging`**으로 등록한다(개발 DB와 다른 이름 — 6절).

- `POSTGRES_HOST`에 기본값(`localhost`)을 주지 않는다 — dev는 "로컬이니 기본값 편의"가 맞지만 스테이징은 "값을 안 줬는데 우연히 로컬에 맞는 DB가 떠 있어 사고로 연결되는" 상황을 막는 게 더 중요하다.
- **스테이징 DB는 개발 DB와 같은 PostgreSQL 서버의 다른 DB**로 둔다(이 PC가 개발/스테이징 겸용이므로). `POSTGRES_DB` 값 자체를 dev와 다르게(예: `eduhub_staging`) 줘서 분리한다 — 이름은 운영 중 정하고 여기서는 강제하지 않는다(환경 변수 값이므로 코드에 안 들어감).

### 3-2. `.env.example`에 변수 이름 추가 (사람이 직접 — 보호 파일)

`protect-files.sh`가 `.env.example`은 예외로 허용하지만(관례상 implementer가 수정 가능), 이번엔 실제 값이 없는 **이름 추가뿐**이라 구현계획에서 implementer가 바로 추가해도 된다(기존 PR #23에서도 같은 방식으로 사람이 직접 했었지만, 그건 `EDUHUB_WEB_ROOT` 하나였고 이번엔 신규 변수가 없다 — `POSTGRES_*`는 이미 `.env.example`에 있으므로 **사실 추가할 변수가 없을 수 있다**, 구현 중 실제 파일을 확인해 정말 빠진 것만 추가).

### 3-3. 완료 조건

- `./gradlew test`(기존 프로필 영향 없음 확인)
- 저장소 전체에서 비밀번호로 보이는 문자열 검색 0건(`git grep`으로 하드코딩된 값이 없는지 확인 — 변수 참조만 있어야 함)
- `application-staging.yml`에 정의된 변수 중 `.env.example`에 이름이 없는 게 있으면 추가

## 4. B. 승인 후 스테이징 배포

> **2026-12-03 재설계**: 1차 구현을 critical-reviewer가 검토한 결과, self-hosted 러너의 작업 폴더(= 체크아웃된 저장소 클론, 배포마다 새로 받거나 정리됨)에 배포 상태(releases·current/previous·jar 경로)를 두는 설계 자체가 다음 문제를 낳는다는 게 드러났다: (1) 체크아웃을 빠뜨리면 스크립트를 못 찾고, 체크아웃을 넣으면 기본 clean 동작이 상태를 지운다 (2) 작업 스케줄러가 실행하는 jar 경로(사람의 로컬 클론 기준)와 배포 스크립트가 교체하는 jar 경로(러너 작업 폴더 기준)가 서로 달라 "배포 성공"해도 실제 반영이 안 된다 (3) 비밀 값을 어디에 둘지 마땅치 않아 Machine 레벨 환경변수로 눈을 돌리면 이번엔 이 PC의 개발 환경과 섞인다. 그래서 **배포 상태와 실행 산출물을 저장소 클론 밖의 고정 경로 하나**로 옮긴다. 아래 4-1~4-4는 이 고정 경로 기준으로 다시 썼다.

### 4-0. 고정 배포 경로 (저장소 클론 밖)

```
C:\eduhub-staging\              ← 이 PC에 사람이 1회 생성(6절), 러너 작업 폴더와 무관
  backend\
    current\
      eduhub.jar                ← 작업 스케줄러가 실행하는 바로 그 파일(배포 스크립트가 교체하는 파일과 동일 경로)
      .env                      ← 사람이 1회 직접 작성(커밋 안 됨). POSTGRES_*, EDUHUB_JWT_SECRET, EDUHUB_WEB_ROOT
    releases\<sha12>\eduhub.jar ← 보관본(최근 5개)
    current.txt / previous.txt
    deploy-history.log
  web\                          ← deploy-frontend.ps1의 대상(기존 -WebRoot). .env의 EDUHUB_WEB_ROOT가 가리키는 곳과 같다
```

- `backend/src/main/resources/application.yml`이 이미 작업 디렉터리의 `./.env`를 읽으므로(6주차부터), 작업 스케줄러의 작업 디렉터리를 `C:\eduhub-staging\backend\current`로 지정하면 **Machine 레벨 환경변수나 커맨드라인 인자 없이** 스테이징 비밀 값이 그 프로세스에만 적용된다 — 개발 터미널·IDE의 `bootRun`(dev)과 완전히 분리되고(C5 해결), 비밀 값이 프로세스 인자·히스토리에 남지 않는다(W5 해결).
- `.env` 파일은 사람이 텍스트 에디터로 직접 만든다(6절) — Claude·스크립트 어느 쪽도 이 파일의 내용(비밀 값)을 다루지 않는다. `new-jwt-secret.ps1`은 값을 **생성해 화면에 출력**만 하고, 사람이 이 파일에 붙여넣는다.
- 이 경로는 `.gitignore`·저장소와 무관(클론 밖)이므로 `actions/checkout`의 clean 동작이 건드리지 않는다(C1·C2 해결).

### 4-1. 산출물: 백엔드는 jar, 보관은 "최근 5개 + 롤백"

교재의 컨테이너/K8s 대신(사내 PC 제약, 6주차에서 nginx를 뺀 것과 같은 이유, EduHub가 Docker를 안 쓰는 것과도 일치):

- GitHub Actions의 `build` job(`ubuntu-latest`)이 `./gradlew bootJar`로 `eduhub-<커밋SHA 12자리>.jar`를 만들어 **Actions artifact**(30일 보관)로 올린다.
- `deploy` job(이 PC, self-hosted)이 `actions/checkout`으로 저장소를 받아 배포 스크립트를 실행하되, 스크립트는 artifact를 받아 **`C:\eduhub-staging\backend\releases\`**(저장소 클론 밖, 4-0)에 저장(최근 5개만 남기고 오래된 것 삭제), `current.txt`/`previous.txt`로 "지금 버전/직전 버전"을 기록한다.
- 실행은 **Windows 작업 스케줄러**(이 PC가 늘 켜져 있다는 전제 — 러너도 Windows 서비스로 상주, `register-backend-task.ps1`이 최초 1회 등록, 작업 디렉터리·jar 경로는 모두 `C:\eduhub-staging\backend\current`로 고정).

### 4-2. 워크플로우

**`.github/workflows/deploy-backend.yml`** (신규)
```yaml
name: Deploy Backend (Staging)
on:
  push:
    branches: [main]
    paths: ["backend/**"]
  workflow_dispatch:
    inputs:
      rollback:
        type: boolean
        default: false
      version:
        description: "되돌릴 버전(커밋 SHA 12자리). 비우면 previous.txt"
        required: false

concurrency:
  group: deploy-backend-staging
  cancel-in-progress: false   # 배포 도중 취소하면 중간 상태가 남을 수 있어 대기시킨다

permissions:
  contents: read

jobs:
  build:
    if: ${{ !inputs.rollback }}
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with: { distribution: temurin, java-version: '8', cache: gradle }
      - run: ./gradlew bootJar
        working-directory: backend
      - uses: actions/upload-artifact@v4
        with:
          name: backend-jar
          path: backend/build/libs/*.jar
          retention-days: 30

  deploy:
    needs: [build]
    if: ${{ !failure() && !cancelled() }}   # build 실패·취소 시 승인 요청까지 가지 않는다(rollback은 build가 skip이라 통과)
    runs-on: [self-hosted, windows, eduhub-staging]
    environment: staging   # 필수 승인자 + 이 환경에 등록된 Variables만 전달(비밀은 4-0의 로컬 .env, Secrets 불필요)
    steps:
      - uses: actions/checkout@v4   # 배포 스크립트 자체를 받기 위해 필요(C1). 상태 폴더는 4-0처럼 클론 밖이라 clean에 안 지워짐
      - name: (빌드 결과일 때만) jar 받기
        if: ${{ !inputs.rollback }}
        uses: actions/download-artifact@v4
        with: { name: backend-jar, path: .\artifact }
      - name: 되돌릴 버전 검증
        if: ${{ inputs.rollback && inputs.version != '' }}
        shell: pwsh
        run: |
          if ($env:ROLLBACK_VERSION -notmatch '^[0-9a-f]{12}$') { throw "버전은 커밋 SHA 12자리여야 합니다" }
        env:
          ROLLBACK_VERSION: ${{ inputs.version }}
      - name: 배포 또는 롤백
        shell: pwsh
        run: |
          if ($env:ROLLBACK -eq 'true') {
            .\scripts\deploy-backend.ps1 -Rollback -Version $env:ROLLBACK_VERSION
          } else {
            .\scripts\deploy-backend.ps1 -JarPath (Get-ChildItem .\artifact\*.jar).FullName -CommitSha $env:GITHUB_SHA.Substring(0, 12)
          }
        env:
          ROLLBACK: ${{ inputs.rollback }}
          ROLLBACK_VERSION: ${{ inputs.version }}
```

- `java-version: '8'`로 명시(교재 예시는 Java 21 — EduHub는 Java 8/Spring Boot 2.7이므로 반드시 맞춘다).
- Java 8이 `actions/setup-java` **self-hosted 러너**에서도 그대로 동작하려면 이 PC에 JDK 8이 설치돼 있어야 한다 — 이미 로컬 개발에 쓰고 있으므로 전제 충족.
- `environment: staging`은 **GitHub 저장소 Settings에서 사람이 미리 만들어야** 동작한다(아래 6절). 비밀 값(DB 접속 정보, JWT secret)은 4-0처럼 이 PC의 로컬 `.env` 파일로만 관리하므로, 이 Environment에는 **Secrets 없이 Variables만** 등록한다.
- `push`+`workflow_dispatch`만 쓰고 `pull_request`/`pull_request_target`을 쓰지 않는다 — Public 저장소에서 self-hosted 러너를 안전하게 쓰는 핵심 조건이다(1절 참고). `push`는 `main`에 실제 병합(= 쓰기 권한자)됐을 때만, `workflow_dispatch`는 수동 실행(역시 쓰기 권한 필요)만 트리거한다.
- 버전 값은 셸 문자열에 직접 끼워 넣지 않고 `env:`로 전달·정규식으로 검증한다(인젝션 방지). 새 배포의 버전은 `git rev-parse`가 아니라 `$env:GITHUB_SHA`(앞 12자리)로 구한다 — 작업 폴더가 항상 같은 클론이라고 가정하지 않는다.

**`.github/workflows/deploy-frontend.yml`** (신규): 구조는 위와 같되, `changed-apps` job이 `bash scripts/changed-frontend-apps.sh`(실행 권한에 기대지 않고 `bash`로 명시 호출 — C4)로 이번 push 직전(`github.event.before`) 대비 바뀐 앱(shell/course-mfe/enrollment-mfe)만 골라 matrix로 넘긴다. `frontend/packages/**`처럼 앱 폴더 밖(공유 패키지)만 바뀌어 **결과가 빈 배열**이면 "바뀐 앱 없음"이 아니라 **전체 재배포**로 처리한다(공유 코드 변경이 어느 앱에 영향을 줬는지 diff만으로는 알 수 없으므로 안전하게 전부 배포, W6). `build` job은 `npm run build:deploy -w apps/<앱>` 후 기존 `scripts/deploy-frontend.ps1`(6주차, `-App`·`-Rollback`·`-WebRoot` 이미 있음)을 `-WebRoot`에 **`C:\eduhub-staging\web`**(4-0, 고정 경로)을 넘겨 그대로 호출한다. **이 워크플로우는 기존 스크립트를 재사용하는 것**이 핵심이라 새 배포 로직을 만들지 않는다. `deploy` job도 backend와 동일하게 `actions/checkout`을 먼저 수행한다(C1).

**`.github/workflows/runner-check.yml`** (신규): `workflow_dispatch`만, `runs-on: [self-hosted, windows, eduhub-staging]`에서 echo 한 줄만 실행 — 러너 등록이 됐는지 **아무것도 바꾸지 않고** 확인하는 용도(6절의 러너 등록 직후 첫 확인에 쓴다).

### 4-3. 스크립트

- **`scripts/new-jwt-secret.ps1`**: `EDUHUB_JWT_SECRET`용 무작위 Base64 값(디코드 48바이트, NFR-03의 32바이트 이상 기준보다 여유 있게) 생성해 출력만 한다(파일에 쓰지 않음 — 사람이 보고 **`C:\eduhub-staging\backend\current\.env`**에 직접 붙여넣는다, GitHub Secrets 아님 — 4-0).
- **`scripts/register-backend-task.ps1`**: 스테이징 PC에서 **사람이 1회** 실행. 비밀 값을 인자로 받지 않는다(파라미터 없음 — W5). Windows 작업 스케줄러에 `eduhub-backend-staging` 작업을 등록해, PC 재시작 시 `C:\eduhub-staging\backend\current\eduhub.jar`를 자동으로 다시 띄운다. 액션은 `cmd.exe` 경유 없이 `java.exe -Dspring.profiles.active=staging -jar ...`를 직접 실행하도록 등록하고, 작업 디렉터리를 `C:\eduhub-staging\backend\current`로 지정한다(비밀은 그 안의 `.env`에서 자동 로드, Machine 환경변수 없음 — C5).
- **`scripts/deploy-backend.ps1`**(`.sh`는 참고용, 실제 배포는 Windows): `-JarPath -CommitSha <sha12>`(새 jar로 교체) / `-Rollback -Version <sha>`(이전 jar로 교체) 두 모드, 대상은 모두 `C:\eduhub-staging\backend\`(4-0, 고정 경로 — 저장소 클론과 무관). 둘 다: 작업 스케줄러 작업 중지 → **포트 8081이 실제로 풀릴 때까지 대기(최대 N초, 안 풀리면 중단하고 에러)** → `releases\`에 배포(또는 교체) → `current.txt`/`previous.txt` 갱신(최근 5개 유지, 그 이전은 삭제; **새 버전이 현재 버전과 같으면 `previous.txt`는 그대로 둔다** — W7) → 작업 재시작 → `http://localhost:8081/api/health`(포트는 3-1의 8081과 일치) 가 200일 때까지 재시도(**3초 간격 최대 40회 ≈ 120초**, Spring Boot 기동 여유 확보 — W3) → 실패하면 직전 버전으로 자동 롤백(1회만, 재귀 금지)하고 종료 코드 1. 모든 단계를 `deploy-history.log`에 시각과 함께 남긴다.
- **`scripts/changed-frontend-apps.sh`**: 인자로 받은 이전 배포 커밋 SHA 대비 `git diff --name-only`로 바뀐 `frontend/apps/*` 디렉터리만 뽑아 배포 대상 목록을 만든다. 인자가 없으면(최초 배포) 세 앱 전체를 출력한다. 커밋 시 실행 권한을 부여하되(`git update-index --chmod=+x`), 워크플로우에서도 `bash scripts/changed-frontend-apps.sh`로 호출해 실행 권한 유무와 무관하게 동작하게 한다(C4).

### 4-4. `.claude/settings.json` 보강

이미 `deploy-frontend`류 명령은 없지만(6주차는 사람이 직접 실행했었음), 이제 자동 배포 스크립트가 생기므로:
- `deny`에 `Bash(*deploy-backend*)`, `Bash(*deploy-frontend*)` 추가 — Claude가 실제 배포·롤백 명령을 직접 실행하지 못하게 막는다(런북 원칙: 실행은 반드시 사람 또는 승인된 워크플로우). 이 패턴은 파일 경로를 읽기만 하는 명령(예: `cat scripts/deploy-backend.ps1`)도 같이 막는 부작용이 있다 — 실질적인 보호는 `environment: staging`의 필수 승인자라는 점을 런북에 적는다(5절).
- `ask`에 `Edit(./.github/workflows/**)`, `Write(./.github/workflows/**)`, `Bash(gh workflow run *)` 추가 — 배포 워크플로우 파일을 새로 만들거나 수정하는 것, 수동 배포 트리거는 매번 확인받는다(1차 구현은 `Edit`만 막아 `Write`로 새 파일을 만드는 경로가 비어 있었다 — W4).

## 5. C. 런북 (`docs/runbook.md`)

목차: 0) 증상 → 찾을 절 표 / 1) 로컬 빌드 / 2) 배포(버전 확인→승인→스모크) / 3) 백엔드 롤백 / 4) 프론트 배포·롤백 / 5) 수동 핫픽스(8회차에서 완성) / 6) 연락처·권한.

- Claude(implementer)는 **초안**만 쓴다. 명령을 실제로 실행해 "이 문서만 보고 따라 할 수 있는지" 확인하는 건 **반드시 사람**이 한다 — `.claude/settings.json`의 deny 규칙이 Claude의 실제 배포·롤백 실행 자체를 막아 둔다(위 4-4).
- "3. 백엔드 롤백" 절 예시 형식: 현재/직전 버전 확인(`current.txt`/`previous.txt`) → A. 파이프라인(`gh workflow run deploy-backend.yml -f rollback=true`) 또는 B. PC에서 직접(`.\scripts\deploy-backend.ps1 -Rollback`) → 확인(`/api/health` 200, `current.txt` 갱신) → 실패 시 표 → **롤백 후 반드시 revert PR + 팀 기록**.
- 런북 작성 원칙(교재 1-4절): 복사해서 바로 실행 가능 / 전제 명시 / 판단 기준 적시 / 절마다 확인 방법 / 실패 시 다음 단계 / 비밀은 **위치만**(값 아님) / 배포 워크플로우가 바뀌면 같은 PR에서 런북도 같이 갱신.

## 6. 개발자가 직접 해야 하는 일 (GitHub Settings + 이 PC)

B(배포 워크플로우) 구현이 끝난 뒤, 실제로 동작하려면:

1. **`C:\eduhub-staging\` 폴더 구성**(4-0): `backend\current\`, `backend\releases\`, `web\` 폴더를 만들고, `backend\current\.env`에 `POSTGRES_HOST/PORT/DB/USER/PASSWORD`, `EDUHUB_JWT_SECRET`(`scripts/new-jwt-secret.ps1`로 생성한 값), `EDUHUB_WEB_ROOT=C:/eduhub-staging/web`를 `.env.example`과 같은 형식으로 직접 작성한다(커밋 안 됨 — GitHub Secrets가 아니라 이 PC에만 두는 로컬 파일). **주의**: `.env`는 properties 형식으로 읽혀 `\`가 이스케이프 문자로 해석된다 — Windows 경로나 비밀번호에 백슬래시가 들어가면 **`/`(슬래시)로 쓰거나 `\\`(두 번)로 이스케이프**한다(예: `C:/eduhub-staging/web`, 틀린 예: `C:\eduhub-staging\web` → 실제로는 `C:eduhub-stagingweb`으로 깨짐). `POSTGRES_PASSWORD`에 우연히 백슬래시가 섞인 값을 쓰는 경우도 마찬가지로 조심한다.
2. **GitHub 저장소 → Settings → Environments → New environment → `staging`** — **Deployment branches**를 `main`으로 제한한다(`workflow_dispatch`가 다른 브랜치에서 실행되는 것을 막음)
3. 이 환경에 **필수 승인자**(본인 또는 팀원) 지정 — 배포 전 승인 단계가 생긴다. 비밀(DB 접속 정보, JWT secret)과 경로(`BACKEND_ROOT`·`FRONTEND_WEB_ROOT`·`APP_URL` 등)는 **GitHub Secrets/Variables로 등록하지 않는다** — 워크플로우가 전부 고정 경로(`C:\eduhub-staging\...`)를 그대로 쓰므로, 이 Environment는 승인 게이트 용도로만 만든다
4. **이 PC에서 러너 등록**: GitHub 저장소 → Settings → Actions → Runners → New self-hosted runner → 안내된 `config.cmd --url ... --labels eduhub-staging` 실행 후 `run.cmd`(또는 서비스로 등록) — **관리자 권한 계정으로 서비스를 등록한다**(기본 NETWORK SERVICE 계정은 `register-backend-task.ps1`이 SYSTEM·Highest로 등록한 작업을 중지·시작할 권한이 없을 수 있다). PowerShell 7(`pwsh`)이 이 PC에 설치돼 있어야 한다. 등록 직후 `runner-check.yml`을 `workflow_dispatch`로 한 번 실행해 러너가 잡히는지 확인
5. `C:\eduhub-staging\`의 접근 권한을 Administrators·SYSTEM·러너 서비스 계정으로만 제한한다(상속되는 기본 ACL은 이 PC의 모든 로그인 사용자가 `.env`의 비밀 값을 읽거나 `current\eduhub.jar`를 바꿔치기할 수 있을 만큼 열려 있다 — 폴더 속성 → 보안에서 상속 해제 후 재설정)
6. `scripts/register-backend-task.ps1` 1회 실행(작업 스케줄러 등록, 인자 없음 — 비밀은 1번의 `.env`에서 자동으로 읽힘)
7. 런북 3절(롤백)을 실제로 한 번 실행해 본다(C 작업의 완료 조건)

## 7. 위험

| 위험 | 대응 |
|---|---|
| Public 저장소 + self-hosted 러너 | `pull_request` 트리거를 쓰지 않는다(4-2). `pull_request_target`도 쓰지 않는다 |
| 이 PC가 개발·스테이징 겸용이라 개발 작업과 배포가 같은 자원(포트 8080, DB)을 다툼 | **결정(2026-12-03, 승인됨)**: 스테이징은 포트 **8081**(`server.port`), DB는 **`eduhub_staging`**(개발 `POSTGRES_DB`와 다른 이름)으로 완전히 분리 |
| `environment: staging`이 아직 없는 상태로 워크플로우를 먼저 병합하면 `deploy` job이 "환경 없음" 오류로 실패 | B 구현계획의 완료 조건에 "6절 1~4번을 먼저 끝낸 뒤 실제 push로 확인"을 명시 |
| 런북을 Claude가 쓰고 검증은 안 해서 "그럴듯하지만 안 되는 문서"가 됨 | 6절 7번(사람이 실제 실행)을 C 작업의 완료 조건으로 못박는다 |
| 스크립트(PowerShell)가 실제 Windows 환경에서만 검증 가능 | 로컬(이 PC)이 곧 스테이징이므로 로컬 실행으로 확인 가능 — 범위 밖 환경 추정 불필요 |
| 배포 상태를 러너 작업 폴더(저장소 클론)에 두면 checkout의 clean이 지우거나, 반대로 jar 경로가 어긋남(2차 critical-review C1~C3) | **결정(2026-12-03)**: 4-0처럼 `C:\eduhub-staging\`(클론 밖 고정 경로) 하나로 통일. 작업 스케줄러·배포 스크립트·`EDUHUB_WEB_ROOT`가 모두 같은 경로를 본다 |
| 비밀 값을 Machine 레벨 환경변수나 스크립트 인자로 넘기면 개발 환경과 섞이거나 프로세스 인자·히스토리에 노출(C5, W5) | 비밀은 `C:\eduhub-staging\backend\current\.env`(프로세스 작업 디렉터리 범위) 파일로만 관리 — 사람이 직접 작성, GitHub Secrets·Machine 환경변수 둘 다 쓰지 않는다 |
| 작업 스케줄러 중지가 끝나기 전에 jar를 교체하면 파일이 잠겨 있어 배포가 중간에 끊김 | `deploy-backend.ps1`이 포트 8081이 풀릴 때까지 대기한 뒤에만 교체를 진행, 시간 초과 시 중단 후 보고 |
| health check 재시도 시간이 Spring Boot 기동보다 짧으면 정상 배포를 실패로 오판해 불필요하게 롤백 | 3초 간격 최대 40회(약 120초)로 설정 |

> 2차 critical-review에서 나온 낮은 위험(스크립트 인젝션, 같은 버전 재배포 시 `previous.txt` 오염 등)은 4-2·4-3에 반영했다. 전체 대응은 PR 설명에 다시 정리한다.
