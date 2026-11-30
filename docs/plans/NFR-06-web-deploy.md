# 설계·구현계획: 한 주소로 배포 — run/web 서비스, build:deploy, 배포·롤백 스크립트 (NFR-06)

- 상태: 진행 (2026-11-30, 개발자 지시 "세션6도 완료해줘"). 교육 6회차 4장 Step 4(과제 ⭐). 7회차 자동 배포가 이 구성을 쓴다
- 브랜치: `chore/web-deploy`
- 범위: 운영의 웹 서버 자리를 실습에서는 Spring Boot(8080)가 대신해, 세 앱 빌드 결과를 한 주소의 경로별 폴더로 서비스한다. nginx(Step 4-7)는 선택이라 하지 않는다
- 범위 밖: CI/CD(7회차), nginx, 기능 변경

## 1. 구성

```
http://localhost:8080
  /, /assets/…, /remoteEntry-*.js  → <web-root>/shell/
  /mfe/course/…                    → <web-root>/mfe/course/
  /mfe/enrollment/…                → <web-root>/mfe/enrollment/
  /api/…                           → 컨트롤러 (같은 서버)
  /courses/1 등 화면 주소           → shell index.html (새로고침 대비)
```

- `<web-root>` = `eduhub.web-root` = `${EDUHUB_WEB_ROOT:../run/web}`(backend 폴더에서 실행하면 프로젝트 루트 `run/web`). 빈 값이면 화면 서비스 끔(API만)
- 화면 파일은 jar에 넣지 않는다(독립 배포). `run/`은 `.gitignore`

## 2. 교재와 다르게 하는 것

| 교재 | 이 프로젝트 | 이유 |
|---|---|---|
| Java 17(`Path.of`, `isBlank`) | Java 8(`Paths.get`, SpEL `trim().isEmpty()`) | 백엔드 Java 8 |
| SecurityConfig: `/api` 밖 permitAll | D-06(로그인 먼저) 뒤에도 화면 파일·화면 주소는 로그인 없이 받아야 한다 → 아래 "공개 범위" 행의 GET 허용 목록으로 구현(처음의 `/api` 밖 permitAll은 최종 검토에서 우회가 발견돼 폐기) | 화면 파일까지 401이면 로그인 화면도 못 띄운다. 로그인 강제는 shell(RequireAuth)과 `/api` 401이 한다 |
| shared에 MUI | Mantine (MFE 분리 때와 같음) | – |
| 진입 파일 Last-Modified | `setUseLastModified(false)`(index.html·루트 *.js·remoteEntry.js) | 롤백하면 파일 수정 시각이 더 오래돼 If-Modified-Since에 304가 나가 문제 버전이 계속 쓰임 |
| ps1 `$WebRoot` 기본값 | param에서 제거하고 본문에서 `$PSScriptRoot`로 계산 | 5.1은 param 기본값 계산 때 `$PSScriptRoot`가 비어 있음(교재는 둘 다 둠) |
| SecurityConfig 공개 범위 | `/api/` 접두 부정 검사 대신 GET 허용 목록(`/`, `/index.html`, `/*.js`, `/assets/**`, `/mfe/**`, 화면 경로) | 원문 URI 검사는 `/%61pi/...`로 우회됨(D-06). antMatchers는 디코딩된 경로로 비교 |
| remote 핸들러 | `/mfe/course/**`·`/mfe/enrollment/**`로 앱 이름 명시 | `/mfe/*/`면 .prev·.broken·.new가 서비스됨 |
| SPA 경로 목록 | 우리 라우트: `/`, `/login`, `/courses/**`, `/my/**`, `/admin/**` | shell App.tsx 기준 |

## 3. 작업

- T1 (implementer)
  - 프론트: 세 앱 `package.json`에 `build:deploy`(`tsc --noEmit && vite build --mode deploy`). shell `vite.config.ts`는 mode deploy일 때 remote entry를 `/mfe/course/remoteEntry.js`, `/mfe/enrollment/remoteEntry.js`로. 두 remote는 deploy일 때 `base: '/mfe/course/'`·`'/mfe/enrollment/'`. 개발 서버·preview·test는 그대로
  - 백엔드: `application.yml`에 `eduhub.web-root`, `com.example.eduhub.common.web`(또는 적절한 위치)에 `FrontendResourceConfig`(경로별 폴더, 캐시: index.html·루트 *.js·remoteEntry.js no-cache, assets max-age 1년 public immutable), `SpaForwardController`(화면 주소 → forward:/index.html), `SecurityConfig` 한 줄. 테스트: 캐시 헤더·SPA forward·`/api` 보호 유지(비로그인 401)·web-root 빈 값이면 화면 꺼짐
  - `scripts/deploy-frontend.ps1`(교재 4-5 그대로, `-App`, `-Source`, `-WebRoot`, `-Rollback`), `scripts/deploy-frontend.sh`
  - `.gitignore`에 `run/`, `build.gradle.kts`에 `processResources { exclude("static/**", "public/**") }`
  - 문서: `frontend/CLAUDE.md`·루트 `CLAUDE.md` 명령(build:deploy, 배포·롤백), `.claude/launch.json`(필요 시)
- T2 (메인 세션): Step 4-6 확인 N1~N6 — 개발 서버를 끄고 8080에서. N5는 course-mfe 문구를 잠깐 바꿔 배포 → 재시작 없이 반영 → 롤백 확인 후 문구 원복
- T3: 검토 → PR

## 4. 위험

| 위험 | 대응 |
|---|---|
| 화면 파일 permitAll이 API 보호를 약하게 함 | `/api/`로 시작하지 않는 요청만, 테스트로 비로그인 `/api/v1/courses` 401 유지 확인 |
| shell 루트의 federation 파일(`remoteEntry-*.js`, `hostInit-*.js` 등) 누락 | 루트 `/*.js`와 `/assets/**`를 shell에서 서비스, 브라우저 N3 확인 |
| Windows PowerShell 5.1 스크립트 동작 | 실제 실행(N5·N6)으로 확인 |
| 디자인 시스템 작업(다른 세션)과 vite.config 충돌 | 빌드 모드 부분만 바꾸고, 그 세션에 알림 |
