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

### T-B1 (implementer) — 배포 스크립트 작성

- 신규 파일(모두 PowerShell, `.sh`는 만들지 않는다 — 실제 배포는 이 Windows PC에서만 일어나므로 설계명세 4-3절의 "`.sh`는 참고용" 방침을 실행에 옮겨 **PowerShell만** 작성):
  - `scripts/new-jwt-secret.ps1`: 48바이트 무작위 값을 Base64로 인코딩해 **콘솔에 출력만** 한다(파일 저장 없음). 주석으로 "GitHub staging Environment Secrets의 EDUHUB_JWT_SECRET에 직접 등록, 이 스크립트는 값을 어디에도 저장하지 않음" 명시.
  - `scripts/register-backend-task.ps1`: Windows 작업 스케줄러에 `eduhub-backend-staging` 작업을 등록한다(트리거: 시스템 시작, 동작: `releases\current\eduhub.jar` 실행 + `SPRING_PROFILES_ACTIVE=staging` 환경변수 고정). 이미 등록돼 있으면 멱등하게(먼저 삭제 후 재등록) 동작.
  - `scripts/deploy-backend.ps1`: 파라미터 `-JarPath <path>` 또는 `-Rollback [-Version <sha12>]`.
    - 배포 모드: 작업 스케줄러 작업 중지 → `releases\<sha12>\eduhub.jar`로 복사 → `releases\current`를 그 폴더로 교체(심볼릭 링크 또는 복사, PowerShell 5.1 호환 방식 선택 — 교재의 `deploy-frontend.ps1`과 같은 방식 참고) → `previous.txt`에 이전 `current.txt` 내용 저장 후 `current.txt` 갱신 → 작업 재시작 → `http://localhost:8081/api/health`가 200 될 때까지 최대 10회(2초 간격) 재시도 → 실패하면 `previous.txt`의 버전으로 **자동 롤백**하고 `exit 1` → `releases\`에 5개 넘으면 오래된 것부터 삭제.
    - 롤백 모드: `-Version` 없으면 `previous.txt` 사용, 있으면 해당 `releases\<version>\eduhub.jar` 사용. 이후 흐름은 배포 모드와 같다(복사 단계만 다름).
    - 모든 단계는 `deploy-history.log`에 타임스탬프와 함께 append(런북 3절이 참조).
  - `scripts/changed-frontend-apps.sh`: `git diff --name-only <이전 배포 SHA> HEAD -- frontend/apps`로 바뀐 앱 디렉터리명(shell/course-mfe/enrollment-mfe)만 한 줄씩 출력. 이전 배포 SHA는 `releases\frontend\current.txt`(신규, deploy-frontend가 관리)에서 읽는다.
- 완료 명령: 이 PC에서 **실제로 실행**해 확인한다(배포 대상은 테스트용 임시 jar, 즉 `cd backend && ./gradlew bootJar`로 만든 결과물을 써서 리허설):
  1. `./scripts/new-jwt-secret.ps1` 실행 → 값이 매번 다르고 48바이트 디코드인지 확인
  2. `./scripts/register-backend-task.ps1` 실행 → `Get-ScheduledTask eduhub-backend-staging`으로 등록 확인
  3. `./scripts/deploy-backend.ps1 -JarPath <방금 만든 jar>` → `http://localhost:8081/api/health` 200 확인, `releases\current\`·`current.txt` 갱신 확인
  4. 일부러 health check가 실패하게(예: 포트를 잠시 막거나 잘못된 jar로) 해서 **자동 롤백이 실제로 동작**하는지 1회 확인
  5. 확인이 끝나면 테스트용으로 등록한 작업 스케줄러 항목은 정리할지 보고에 적어 개발자가 결정하게 한다(계속 떠 있는 스테이징 서비스가 되길 원하면 유지)

### T-B2 (implementer) — 배포 워크플로우 작성

- 신규 파일: `.github/workflows/deploy-backend.yml`, `.github/workflows/deploy-frontend.yml`, `.github/workflows/runner-check.yml`
- 설계명세 4-2절 YAML을 기준으로 작성(`java-version: '8'`, `push(main, paths: backend/**)` + `workflow_dispatch`, `concurrency`, `environment: staging`, self-hosted 러너 라벨 `[self-hosted, windows, eduhub-staging]`)
- `deploy-frontend.yml`은 `changed-frontend-apps.sh` 결과로 매트릭스(또는 조건 분기)를 만들어 바뀐 앱만 `npm run build:deploy -w apps/<앱>` 후 기존 `scripts/deploy-frontend.ps1 -App <앱>` 호출(새 배포 로직 작성 금지, 기존 스크립트 재사용)
- `runner-check.yml`은 `workflow_dispatch`만, echo 한 줄
- **이 작업은 YAML만 작성한다 — 실제 실행 확인은 T-B4(아래)에서, 개발자가 6절의 GitHub 설정을 끝낸 뒤에 한다.** 로컬에서는 `actions/checkout` 이후 각 run 스텝에 해당하는 셸 명령만 개별적으로 실행 가능한 범위까지 확인(예: `gradlew bootJar`가 되는지)하고, self-hosted 섹션 자체는 로컬 재현 대상이 아님을 보고에 명시한다.
- 완료 명령: YAML 문법 검사(`gh workflow view` 또는 `actionlint`가 있으면 사용, 없으면 YAML 파서로 구문만 확인) + `./gradlew bootJar`(backend) 단독 실행 확인

### T-B3 — `.claude/settings.json` 보강

- 변경 파일: `.claude/settings.json`
- `deny`에 `Bash(*deploy-backend*)`, `Bash(*deploy-frontend*)` 추가(이미 있는 `flywayClean`·`psql` 등 옆에)
- `ask`에 `Edit(./.github/workflows/**)`, `Bash(gh workflow run *)` 추가
- **주의**: 이 작업은 implementer가 아니라 **메인 세션(저)이 직접** 한다 — `.claude/settings.json`은 보안 설정이라 서브에이전트에게 맡기지 않는다. T-B1·T-B2와 같은 브랜치에 포함하되 별도 커밋으로 분리.
- 완료 확인: 변경 후 `cat .claude/settings.json | jq .`로 JSON 문법 확인

### T-B4 (메인 세션) — 실제 배포 확인 (개발자의 6절 작업 완료 후)

- 선행조건: 개발자가 설계명세 6절(Environment `staging`, Secrets/Variables, 러너 등록, `register-backend-task.ps1` 실행)을 끝냈다는 확인을 받는다.
- B 브랜치를 push(사람 승인 필요) → PR → `backend` job(ubuntu, 빌드)은 자동으로 돌고, `deploy` job은 **필수 승인자 승인 후** 이 PC(self-hosted)에서 실행됨을 Actions 탭에서 확인
- 배포 후 실제로 `http://localhost:8081`이 뜨는지, 롤백(`workflow_dispatch` + `rollback: true`)도 한 번 실행해 확인
- 확인 결과(성공/실패, 로그)를 보고

### T-B5 — 검토 → critical-reviewer → PR

- reviewer로 스크립트·워크플로우 diff 검토
- **critical-reviewer 필수**(배포·롤백은 위험 영역, CLAUDE.md 3번: 모든 작업 끝나면 critical-reviewer에게 설계명세+전체 diff+1차 검토 결과를 넘긴다) — 특히 롤백 자동화의 실패 시나리오(health check 판단 로직, 동시 배포 방지(`concurrency`) 등)를 중점 검토 요청
- PR 생성, 병합은 개발자 지시로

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
