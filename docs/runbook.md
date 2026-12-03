# EduHub 런북 (NFR-06)

스테이징(포트 8081) 배포·롤백·장애 대응 절차. 이 PC가 스테이징 PC다(개발 PC 겸용).

관련 설계명세: `docs/design/NFR-06-env-staging-deploy.md`. 배포 워크플로우(`.github/workflows/deploy-backend.yml`, `deploy-frontend.yml`)가 바뀌면 이 문서도 같은 PR에서 같이 갱신한다.

이 문서에 나오는 명령은 **사람이 직접** 실행한다. `.claude/settings.json`의 deny 규칙이 Claude의 실제 배포·롤백 실행(`deploy-backend*`, `deploy-frontend*`)을 막아 둔다 — 실질적인 안전장치는 그보다 `environment: staging`의 필수 승인자 게이트다(GitHub Actions에서 `deploy` job이 승인 전까지 멈춘다).

## 0. 증상 → 찾을 절 표

| 증상 | 의심 원인 | 갈 절 |
|---|---|---|
| 배포 후 화면(프론트)이 깨지거나 옛날 그대로, API는 정상 | 프론트 배포 실패 또는 안 됨 | 4 |
| 배포 후 화면이 404 | `web` 폴더 경로가 잘못됐거나 빌드 산출물이 없음 | 4 |
| 배포 후 API가 500 / 응답 없음 | 백엔드가 새 버전에서 기동 실패, DB·환경변수 문제 | 3 |
| GitHub Actions `deploy` job에서 헬스체크 타임아웃(약 120초 후 실패) | 신규 버전이 정상 기동하지 못함, 자동 롤백 1회 시도됨 | 2, 3 |
| 디자인(화면)이 예전 그대로인데 분명히 배포는 성공했다고 나옴 | **"한 주소 배포"(8080, `run/web`)와 스테이징(8081, `C:\eduhub-staging\web`)은 서로 다른 배포 대상이다.** 둘 중 하나만 배포하고 다른 쪽을 열어 보면 안 바뀐 것처럼 보인다 — 지금 보고 있는 주소(8080 vs 8081/`staging.eduhub.local`)와 방금 배포한 대상이 같은지부터 확인 | 2, 4 |
| 러너가 작업을 전혀 받지 않음(Actions에서 `deploy` job이 "Waiting for a runner" 상태로 멈춤) | self-hosted 러너가 꺼져 있거나 라벨이 안 맞음 | 6 |
| 작업 스케줄러로 띄운 백엔드가 PC 재부팅 후 안 뜸 | `eduhub-backend-staging` 작업 미등록 또는 실패 | 3, 6 |

## 1. 로컬 빌드

전제: 이 저장소가 로컬에 클론돼 있고 `backend/`, `frontend/` 의존성 설치가 끝나 있어야 한다.

백엔드:
```bash
cd backend && ./gradlew bootJar
```
확인: `backend/build/libs/*.jar`가 생성됐는지.

프론트(앱 하나, 예: `course-mfe`):
```bash
cd frontend && npm run build:deploy -w apps/course-mfe
```
확인: `frontend/apps/course-mfe/dist/remoteEntry.js`(shell은 `index.html`)가 생성됐는지.

실패 시: 빌드 로그의 첫 에러부터 본다. 로컬 빌드가 실패하면 배포 파이프라인도 같은 지점(`build` job)에서 실패하므로, 파이프라인을 다시 돌리기 전에 로컬에서 먼저 고친다.

## 2. 배포 (버전 확인 → 승인 → 스모크)

전제: `staging` Environment(GitHub Settings)가 만들어져 있고 본인이 그 환경의 필수 승인자이거나 승인자에게 요청할 수 있어야 한다. self-hosted 러너(`eduhub-staging` 라벨)가 "Listening for Jobs" 상태여야 한다(6절 확인 방법 참고).

1. 배포 전 현재 버전 확인:
   ```powershell
   Get-Content C:\eduhub-staging\backend\current.txt
   Get-Content C:\eduhub-staging\backend\previous.txt
   ```
2. 배포 트리거(둘 중 하나):
   - main에 `backend/**` 또는 `frontend/**` 변경이 포함된 push가 들어가면 각각 `deploy-backend.yml`/`deploy-frontend.yml`이 자동으로 트리거된다(`build` job까지는 승인 없이 진행).
   - 수동으로 같은 파이프라인을 다시 돌리고 싶으면:
     ```bash
     gh workflow run deploy-backend.yml
     gh workflow run deploy-frontend.yml -f app=all
     ```
3. `deploy` job 직전에 GitHub Actions 화면(저장소 → Actions → 해당 run)에서 "Review deployments" 승인 대기가 뜬다. 배포 내용(커밋, 변경 파일)을 확인한 뒤 승인한다.
4. 승인 후 `deploy` job이 끝나면 스모크 테스트:
   ```bash
   curl -i http://localhost:8081/api/health
   ```
   200과 본문을 확인하고, 브라우저로 `http://staging.eduhub.local`(또는 `http://localhost:8081`)에서 로그인·핵심 화면(과정 목록 등)이 뜨는지 확인한다.
5. 버전 반영 확인:
   ```powershell
   Get-Content C:\eduhub-staging\backend\current.txt
   ```
   방금 배포한 커밋 SHA 앞 12자리와 일치하는지 본다.

판단 기준: 3~5단계에서 하나라도 실패하면(헬스체크 비정상, 화면 깨짐, `current.txt`가 안 바뀜) 3절(백엔드) 또는 4절(프론트)로 간다.

실패 시 다음 단계: `deploy` job 로그의 "배포 또는 롤백" 스텝 출력(특히 백엔드는 `deploy-history.log` 내용이 그대로 찍힘)을 먼저 본다. 헬스체크 실패로 자동 롤백이 이미 1회 시도됐다면(설계명세 4-3), 그 결과(`자동 롤백 성공` 또는 `자동 롤백 후에도 health check 실패`)를 확인하고 3절로 간다.

## 3. 백엔드 롤백

전제: `staging` Environment 승인 권한(A 경로) 또는 이 PC에 대한 직접 실행 권한(B 경로, 관리자 권한 PowerShell)이 있어야 한다.

1. 현재/직전 버전 확인:
   ```powershell
   Get-Content C:\eduhub-staging\backend\current.txt
   Get-Content C:\eduhub-staging\backend\previous.txt
   ```
2. 롤백 실행 — 둘 중 하나를 고른다.
   - **A. 파이프라인으로(권장 — 기록이 Actions에 남는다)**:
     ```bash
     gh workflow run deploy-backend.yml -f rollback=true
     ```
     특정 버전으로 되돌리려면:
     ```bash
     gh workflow run deploy-backend.yml -f rollback=true -f version=<sha12>
     ```
     이후 2절의 3번처럼 "Review deployments" 승인이 필요하다.
   - **B. 이 PC에서 직접(러너가 멈춰 있거나 급할 때)**:
     ```powershell
     .\scripts\deploy-backend.ps1 -Rollback
     ```
     특정 버전 지정:
     ```powershell
     .\scripts\deploy-backend.ps1 -Rollback -Version <sha12>
     ```
3. 확인:
   ```bash
   curl -i http://localhost:8081/api/health
   ```
   200인지, 그리고
   ```powershell
   Get-Content C:\eduhub-staging\backend\current.txt
   ```
   값이 롤백 대상 버전으로 바뀌었는지 확인한다.

| 실패 상황 | 다음 단계 |
|---|---|
| `previous.txt`가 없어 `-Version` 없이 롤백 불가 | `current.txt` 외에 되돌릴 버전이 없다는 뜻 — 더 이전 커밋 SHA를 알고 있으면 `-Version <sha12>`로 명시, 없으면 해당 커밋으로 빌드부터 다시(1절) |
| 포트 8081이 안 풀려 "배포를 중단합니다" | 작업 스케줄러 작업(`eduhub-backend-staging`)이나 남은 `java.exe` 프로세스를 직접 확인(`Get-Process java`), 강제 종료 후 재시도 |
| 롤백 후에도 헬스체크 실패(`deploy-backend.ps1`이 자동 롤백까지 1회 시도하고도 실패) | 더 되돌릴 버전이 없을 수 있다 — `deploy-history.log`를 보고 DB 마이그레이션 등 롤백으로 못 되돌리는 변경이 있었는지 확인, 사람이 즉시 개입 |
| `gh workflow run` 이후 승인 대기만 계속되고 안 끝남 | 승인자에게 직접 알리거나 B 경로(직접 실행)로 전환 |

**롤백을 했으면 반드시 그 원인이 된 변경을 되돌리는 revert PR을 올리고, 롤백 사실과 원인을 팀에 기록(이슈 코멘트 등)으로 남긴다.** 롤백만 하고 원인 커밋을 main에 그대로 두면 다음 배포(push 트리거)에서 같은 문제가 재발한다.

## 4. 프론트 배포·롤백

전제: 2절과 동일(staging Environment 승인, 러너 동작). **"한 주소 배포"(8080, 프로젝트 루트의 `run/web`)와 스테이징(8081, `C:\eduhub-staging\web`)은 서로 다른 대상이다** — 어느 쪽을 배포·확인하는지 항상 먼저 확인한다.

배포(파이프라인):
```bash
gh workflow run deploy-frontend.yml -f app=course-mfe       # 앱 하나만
gh workflow run deploy-frontend.yml -f app=all              # 전체
```
`app`은 `shell`/`course-mfe`/`enrollment-mfe`/`all` 중 하나다(기본값 `all`). main에 `frontend/**` 변경이 포함된 push가 들어가도 자동 트리거된다(바뀐 앱만 골라 배포하되, `frontend/packages/**`처럼 앱 폴더 밖 공유 코드만 바뀌면 안전하게 전체 배포로 처리된다).

롤백(파이프라인):
```bash
gh workflow run deploy-frontend.yml -f app=course-mfe -f rollback=true
```

이 PC에서 직접(러너 없이):
```powershell
.\scripts\deploy-frontend.ps1 -App course-mfe -WebRoot C:\eduhub-staging\web
.\scripts\deploy-frontend.ps1 -App course-mfe -WebRoot C:\eduhub-staging\web -Rollback
```
`-WebRoot`를 생략하면 스크립트 기본값은 프로젝트 루트의 `run\web`(한 주소 배포용, 8080)이다 — **스테이징(8081)에 적용하려면 반드시 `-WebRoot C:\eduhub-staging\web`을 명시한다.** 롤백은 직전 1단계만 보관되므로 연속 롤백은 안 된다.

확인: 브라우저에서 `http://staging.eduhub.local`(또는 `http://localhost:8081`)로 해당 화면을 열어 새/이전 버전이 반영됐는지 본다. 캐시 때문에 안 바뀐 것처럼 보이면 강력 새로고침(Ctrl+Shift+R) 먼저 시도.

실패 시 다음 단계: "되돌릴 이전 버전이 없습니다" 에러가 나면 `.prev` 폴더가 없다는 뜻(최초 배포 직후 롤백 시도 등) — 더 되돌릴 수 없으므로 다시 올바른 버전으로 배포한다. 배포 자체가 실패(빌드 산출물 없음 등)하면 1절로 가서 로컬 빌드부터 확인한다.

## 5. 수동 핫픽스

8회차에서 작성.

## 6. 연락처·권한

- **`staging` Environment 필수 승인자**: GitHub 저장소 → Settings → Environments → `staging`에서 확인(배포마다 이 사람(들)의 승인이 필요).
- **self-hosted 러너 상태 확인**: GitHub 저장소 → Settings → Actions → Runners에서 `eduhub-staging` 라벨 러너가 "Idle"(대기 중)인지 확인. 꺼져 있으면 러너를 Windows 서비스로 등록해 뒀는지(`services.msc`) 확인 후 서비스를 시작한다. 등록 상태만 가볍게 확인하려면:
  ```bash
  gh workflow run runner-check.yml
  ```
  이 workflow는 아무것도 바꾸지 않고 echo 한 줄만 실행한다.
- **비밀 값 위치**(값 아님 — 위치만): `C:\eduhub-staging\backend\current\.env`에 `POSTGRES_HOST`/`POSTGRES_PORT`/`POSTGRES_DB`/`POSTGRES_USER`/`POSTGRES_PASSWORD`/`EDUHUB_JWT_SECRET`/`EDUHUB_WEB_ROOT`가 들어 있다. 새 JWT 값이 필요하면:
  ```powershell
  .\scripts\new-jwt-secret.ps1
  ```
  출력된 값을 위 `.env` 파일에 사람이 직접 붙여넣는다(파일에 자동 저장되지 않음, GitHub Secrets 아님).
- **작업 스케줄러 작업(`eduhub-backend-staging`) 재등록**(최초 1회 또는 설정이 꼬였을 때, 관리자 권한 PowerShell):
  ```powershell
  .\scripts\register-backend-task.ps1
  ```
- **고정 경로**(저장소 클론과 무관, 이 PC 전용): `C:\eduhub-staging\backend\current\`, `C:\eduhub-staging\backend\releases\`, `C:\eduhub-staging\web\`. 접근 권한은 Administrators·SYSTEM·러너 서비스 계정으로만 제한돼 있어야 한다.
