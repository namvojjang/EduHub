# 구현계획: 환경 분리·비밀 관리·승인 스테이징 배포·런북 (NFR-06)

- 상태: 승인됨 (설계명세 `docs/design/NFR-06-env-staging-deploy.md` 승인, 2026-12-03. 스테이징 포트 8081, DB `eduhub_staging`)
- 브랜치: A `chore/nfr06-env-secrets`, B `chore/nfr06-staging-deploy`, C `docs/nfr06-runbook` (순서대로, 각각 별도 PR)
- 범위 밖: 운영(prod) 배포, 사내 공통 모듈, 토큰 사용량 리포트

## A. 환경 분리 (브랜치 `chore/nfr06-env-secrets`)

### T-A1 (implementer) — 스테이징 프로필 추가

- 신규 파일: `backend/src/main/resources/application-staging.yml`
- 설계명세 3-1절 YAML 그대로(`server.port: 8081`, datasource 변수 기본값 없음, swagger-ui 비활성화, 로그 레벨 INFO)
- `.env.example`을 읽어(사람이 이미 채워 둔 상태) `POSTGRES_HOST/PORT/DB/USER/PASSWORD`, `EDUHUB_JWT_SECRET`, `EDUHUB_WEB_ROOT` 이름이 전부 있는지 확인한다. **값은 절대 보지 않는다**(이름만 확인). 빠진 이름이 있으면 `.env.example`에 값 없이 추가한다(기존 PR #23처럼 — `protect-files.sh`가 `.env.example`은 예외로 허용).
- 완료 명령: `cd backend && ./gradlew test`(전체 테스트가 새 프로필 파일 추가로 영향받지 않는지 확인 — 새 프로필은 테스트에서 활성화하지 않으므로 통과해야 정상)
- 완료 명령 2: `git grep -niE "password\s*[:=]\s*['\"a-z0-9]" -- backend/src/main/resources` 로 하드코딩된 비밀번호 문자열이 없는지(변수 참조 `${...}`만 있어야 함) 확인하고 결과를 보고에 남긴다.

### T-A2 — 검토 → PR

- reviewer로 diff 검토(심각·경고는 implementer가 수정, 최대 2회)
- 작은 범위(신규 설정 파일 1개 + 문서 확인)라 critical-reviewer는 생략하고 reviewer 승인만으로 PR 진행 (CLAUDE.md 5번 규칙 기준으로도 1개 파일, 단일 계층이라 개발자 추가 보고 불필요)
- PR 생성(Conventional Commits + 한국어 설명), 병합은 개발자 지시("N번 병합해줘")로

## B. 승인 스테이징 배포 (브랜치 `chore/nfr06-staging-deploy`, A 병합 후 시작)

> **2026-12-03 재작업**: 1차 구현(스크립트 5개·워크플로우 3개·settings.json)에 대해 critical-reviewer가 2차 검토에서 심각 6건(C1~C6)을 찾아 PR을 막았다 — 핵심 원인은 "배포 상태를 러너 작업 폴더(저장소 클론)에 둔 설계"와 "비밀 값을 Machine 환경변수·커맨드라인 인자로 다룬 것". 설계명세 4절을 **클론 밖 고정 경로(`C:\eduhub-staging\`) + 로컬 `.env` 파일** 방식으로 다시 썼다(설계명세 4-0절). 아래 T-B1~T-B5는 기존 파일을 그 설계에 맞게 **수정**하는 작업이다(완전히 새로 쓰는 게 아니라 기존 5개 스크립트·3개 워크플로우·settings.json을 고친다).

### T-B1 (implementer) — 배포 스크립트 수정 (고정 경로·로컬 .env 방식으로)

- 대상 파일(모두 기존 파일 수정, 신규 아님):
  - `scripts/new-jwt-secret.ps1`: 로직은 그대로(48바이트 무작위 Base64, 콘솔 출력만). 주석만 "GitHub Secrets"가 아니라 "**`C:\eduhub-staging\backend\current\.env`의 `EDUHUB_JWT_SECRET`에 직접 붙여넣는다**(설계명세 4-0·4-3)"로 수정.
  - `scripts/register-backend-task.ps1`: **비밀 값 파라미터(`-PostgresHost` 등 6개)를 전부 제거**한다. Machine 레벨 `SetEnvironmentVariable` 호출도 전부 제거한다. 대신: 작업 이름 `eduhub-backend-staging`, 동작은 `java.exe -Dspring.profiles.active=staging -jar C:\eduhub-staging\backend\current\eduhub.jar`를 `cmd.exe` 경유 없이 직접 실행하도록 등록, `-WorkingDirectory`는 `C:\eduhub-staging\backend\current`로 고정(이 디렉터리의 `.env`를 Spring Boot가 자동으로 읽음 — 사람이 1번 항목에서 미리 채워 둔다는 전제). 이미 등록돼 있으면 멱등하게(먼저 삭제 후 재등록).
  - `scripts/deploy-backend.ps1`: 파라미터를 `-JarPath <path> -CommitSha <sha12>`(새 배포) 또는 `-Rollback [-Version <sha12>]`(롤백)로 정리(`-CommitSha` 신규 — 워크플로우가 `$env:GITHUB_SHA`를 넘겨준다, `git rev-parse HEAD`에 의존하지 않는다). 대상 경로를 모두 `C:\eduhub-staging\backend\`(저장소 클론 밖, 고정)로 바꾼다(`$repoRoot` 기준 상대경로였던 부분 전부). 추가: (a) 작업 스케줄러 중지 후 **포트 8081이 실제로 풀릴 때까지 폴링**(예: 2초 간격 최대 15회)하고 안 풀리면 교체 없이 에러로 중단 — 지금처럼 바로 `Remove-Item`하지 않는다. (b) health check를 **3초 간격 최대 40회**(약 120초)로 늘리고 URL은 `http://localhost:8081/api/health`. (c) `current.txt`/`previous.txt` 갱신 시 **새 버전이 현재 버전과 같으면 `previous.txt`는 건드리지 않는다**(같은 SHA 재배포 시 롤백 대상이 사라지는 것 방지). (d) 나머지(최근 5개 유지, 자동 롤백 1회만, `deploy-history.log` append)는 기존 로직 유지.
  - `scripts/changed-frontend-apps.sh`: 로직은 유지하되 (a) 인자 없을 때 "존재하지 않는 `run/frontend-current.txt`를 읽는다"는 주석·분기를 지우고 "인자 없으면 최초 배포로 보고 전체 출력"으로 단순화한다(실제로 그 파일을 아무도 안 만든다는 게 이번 검토에서 확인됨). (b) `git update-index --chmod=+x scripts/changed-frontend-apps.sh`로 실행 권한을 커밋에 포함시킨다.
- 완료 명령: 이 PC에서 **실제로 실행**해 확인한다(`C:\eduhub-staging\` 폴더와 그 안의 `.env`는 이미 개발자가 6절 1번을 끝내 준비돼 있다고 가정 — 없으면 폴더만 테스트용으로 임시 생성해도 된다고 보고에 적는다. 단 `.env` **내용(비밀 값)은 implementer가 채우지 않는다** — 빈 파일이나 더미 값으로 기동 실패 여부만 확인):
  1. `./scripts/new-jwt-secret.ps1` 실행 → 값이 매번 다르고 48바이트 디코드인지 확인
  2. `./scripts/register-backend-task.ps1`(인자 없음) 실행 → `Get-ScheduledTask eduhub-backend-staging`·`(Get-ScheduledTask ...).Actions`로 등록 내용(작업 디렉터리·명령) 확인 — Machine 환경변수가 더 이상 설정되지 않는지도 `[System.Environment]::GetEnvironmentVariable('POSTGRES_HOST','Machine')`가 `$null`인지로 확인
  3. `./scripts/deploy-backend.ps1 -JarPath <테스트 jar> -CommitSha <아무 12자리>` → `releases\`·`current.txt` 갱신 확인(실제 DB 접속은 `.env` 더미 값 때문에 실패할 수 있음 — 그 경우 "health check 재시도 끝에 자동 롤백"이 올바르게 동작하는지로 대체 확인)
  4. 같은 `-CommitSha`로 2번 연속 배포해 `previous.txt`가 그대로인지 확인(W7 수정 검증)
  5. 확인이 끝나면 테스트용으로 등록한 작업 스케줄러 항목·`C:\eduhub-staging\` 임시 폴더는 정리할지 보고에 적어 개발자가 결정하게 한다

### T-B2 (implementer) — 배포 워크플로우 수정

- 대상 파일(기존 파일 수정): `.github/workflows/deploy-backend.yml`, `.github/workflows/deploy-frontend.yml`
- 설계명세 4-2절(수정판) 반영:
  - 두 워크플로우의 `deploy` job에 **`actions/checkout@v4`를 가장 먼저** 추가(C1) — 상태 폴더는 이제 클론 밖(`C:\eduhub-staging`)이라 checkout의 clean이 영향 없음.
  - `deploy` job 조건을 `if: always()`에서 **`if: ${{ !failure() && !cancelled() }}`**로 변경(W8).
  - `deploy-backend.yml`: 롤백 시 `inputs.version`을 정규식(`^[0-9a-f]{12}$`)으로 검증하는 스텝 추가, 값은 `env:`로 전달(쉘 문자열 직접 삽입 금지, W9). 새 배포 시 `deploy-backend.ps1`에 `-CommitSha $env:GITHUB_SHA`(앞 12자리로 자름)를 추가로 넘긴다.
  - `deploy-frontend.yml`의 `changed-apps` job: `./scripts/changed-frontend-apps.sh` 호출을 **`bash scripts/changed-frontend-apps.sh`**로 바꾼다(C4, 실행 권한에 기대지 않음). matrix 계산 결과가 빈 배열이면 세 앱 전체로 대체하는 분기를 추가한다(W6, 공유 패키지만 바뀐 경우 안전하게 전체 배포). `build`/`deploy` job에서 `scripts/deploy-frontend.ps1`을 호출할 때 `-WebRoot C:\eduhub-staging\web`을 명시적으로 넘긴다(C6).
  - `runner-check.yml`은 변경 없음.
- **이 작업은 YAML만 수정한다 — 실제 실행 확인은 T-B4에서.** 로컬에서는 각 run 스텝에 해당하는 셸 명령만 개별 확인(`gradlew bootJar`, `bash scripts/changed-frontend-apps.sh`가 실제로 도는지)하고, self-hosted 섹션 자체는 로컬 재현 대상이 아님을 보고에 명시한다.
- 완료 명령: YAML 문법 검사(`actionlint`가 있으면 사용, 없으면 YAML 파서로 구문만 확인) + `./gradlew bootJar`(backend) 단독 실행 확인 + `bash scripts/changed-frontend-apps.sh`(인자 없이, 인자 하나 줘서 두 경우 다) 단독 실행 확인

### T-B3 — `.claude/settings.json` 보강 (이미 반영된 부분 확인 + 1건 추가)

- 변경 파일: `.claude/settings.json`
- 확인: `deny`의 `Bash(*deploy-backend*)`, `Bash(*deploy-frontend*)`, `ask`의 `Edit(./.github/workflows/**)`, `Bash(gh workflow run *)`는 1차 작업에서 이미 반영됨(유지).
- 추가: `ask`에 **`Write(./.github/workflows/**)`**를 추가한다(W4 — 1차는 `Edit`만 막아 새 워크플로우 파일을 `Write`로 만드는 경로가 비어 있었다).
- **주의**: 이 작업은 implementer가 아니라 **메인 세션(저)이 직접** 한다(보안 설정).
- 완료 확인: 변경 후 `cat .claude/settings.json | jq .`로 JSON 문법 확인

### T-B4 (메인 세션) — 실제 배포 확인 (개발자의 6절 작업 완료 후)

- 선행조건: 개발자가 설계명세 6절(1. `C:\eduhub-staging\` 폴더·`.env` 작성, 2~4. Environment `staging`·Variables·필수 승인자, 5. 러너 등록, 6. `register-backend-task.ps1` 실행)을 끝냈다는 확인을 받는다.
- B 브랜치를 push(사람 승인 필요) → PR → `backend` job(ubuntu, 빌드)은 자동으로 돌고, `deploy` job은 **필수 승인자 승인 후** 이 PC(self-hosted)에서 실행됨을 Actions 탭에서 확인
- 배포 후 실제로 `http://localhost:8081`이 뜨는지, 화면(`C:\eduhub-staging\web`)이 같이 떠서 8081에서 보이는지, 롤백(`workflow_dispatch` + `rollback: true`)도 한 번 실행해 확인
- 확인 결과(성공/실패, 로그)를 보고

### T-B5 — 검토 → critical-reviewer → PR

- reviewer로 스크립트·워크플로우 diff 검토(이번 수정이 C1~C6·W1·W3·W4·W6~W9를 실제로 해결했는지 항목별로 확인)
- **critical-reviewer 필수**(배포·롤백은 위험 영역) — 이번이 2차 critical-review이므로, 여기서 또 심각 문제가 나오면 CLAUDE.md의 "수정·재검토 최대 2회" 기준에 따라 **3차 implementer 라운드를 자동으로 돌리지 않고 개발자에게 보고**한다.
- PR 생성(설명에 C1~C6·주요 W 대응을 표로 정리), 병합은 개발자 지시로

## C. 런북 (브랜치 `docs/nfr06-runbook`, B 병합 후 시작 — 실제 배포 경험이 있어야 쓸 수 있음)

### T-C1 (implementer) — 런북 초안 작성

- 신규 파일: `docs/runbook.md`
- 설계명세 5절 목차 그대로: 0) 증상→절 찾기표 / 1) 로컬 빌드 / 2) 배포(승인·스모크) / 3) 백엔드 롤백 / 4) 프론트 배포·롤백 / 5) 수동 핫픽스(자리만 두고 "8회차에서 작성" 표시) / 6) 연락처·권한
- 각 절은 실제 B 작업에서 만든 스크립트·워크플로우 이름을 그대로 인용한다(가상의 명령을 쓰지 않는다 — `deploy-backend.ps1`, `gh workflow run deploy-backend.yml -f rollback=true` 등 실제 존재하는 것만).
- 완료 명령: 문서 작업이라 코드 실행 확인 없음. 대신 "복사해서 바로 실행 가능"한지 **문장 단위로 자체 점검**(명령어 앞뒤에 백틱, 전제조건 명시, 실패 시 다음 단계 명시)하고 체크리스트를 보고에 남긴다.

### T-C2 (개발자) — 실제 실행 확인 (Claude는 하지 않음)

- 개발자(또는 다른 팀원)가 런북 3절만 보고 실제로 백엔드 롤백을 한 번 실행해 본다. `.claude/settings.json`의 deny 규칙(T-B3)이 Claude가 이 단계를 대신 실행하지 못하게 막는다 — 설계대로 작동하는 것이 맞다.
- 실행 중 막히는 부분이 있으면 그 내용을 알려주시면 런북을 수정한다.

### T-C3 — 검토 → PR

- reviewer로 문서 검토(실제 명령·파일 경로가 맞는지만 확인, critical-reviewer 불필요 — 코드 변경 없음)
- PR 생성, 병합은 개발자 지시로

## 위험

| 위험 | 대응 |
|---|---|
| 스테이징 DB(`eduhub_staging`)를 실제로 만드는 것은 로컬 PostgreSQL 관리자 권한이 필요 — implementer가 `psql` 직접 실행 불가(훅으로 차단, NFR-05에서도 같은 제약을 겪음) | T-B4 전에 개발자가 직접 DB·역할을 만든다(설계명세 6절에 추가할 항목으로 구현 중 발견되면 보고) |
| 자동 롤백 로직이 무한 루프(롤백해도 또 실패)에 빠질 수 있음 | `deploy-backend.ps1`은 롤백을 **한 번만** 시도하고, 그래도 실패하면 사람에게 알리고 멈춘다(재귀적으로 더 이전 버전을 시도하지 않음) — T-B5에서 critical-reviewer가 이 점을 반드시 확인 |
| `environment: staging`이 없는 채로 워크플로우가 먼저 병합되면 `deploy` job 실패 | T-B4를 "개발자의 6절 작업 완료 후"로 명시적으로 순서를 늦춤 |
| 개발 PC 재부팅 시 스테이징 서비스가 자동으로 안 뜸 | `register-backend-task.ps1`이 "시스템 시작" 트리거로 등록(T-B1) |
| 이번 작업 범위가 크다(워크플로우 3개, 스크립트 5개, 새 설정 파일, 문서) | A/B/C 세 브랜치·세 PR로 분리(이미 반영). 각 PR은 CLAUDE.md 5번 규칙의 "3개 이상 파일" 기준에 해당할 수 있어, PR 생성 전 diff 규모를 다시 보고하고 진행 여부를 확인받는다 |
