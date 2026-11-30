# backend/CLAUDE.md

백엔드 작업 지침. 공통 규칙은 루트 `CLAUDE.md`를 따른다.

## 명령 (`backend/`에서 실행)

```bash
./gradlew test                                              # 전체 테스트
./gradlew test --tests "com.example.eduhub.common.health.HealthControllerTest"   # 테스트 하나
./gradlew check                                             # 테스트 + 포맷 검사(spotlessCheck)
./gradlew spotlessApply                                     # 포맷 적용 (google-java-format 1.7)
```

- 프로필: 기본 프로필 없음. 로컬 `./gradlew bootRun`은 dev를 자동 지정. 운영·배포는 반드시 프로필을 지정한다(지정하지 않으면 기동 실패). IDE에서 `EduHubApplication`을 바로 실행할 때는 Active profiles에 `dev`를 넣는다(없으면 DataSource 오류). `dev`(로컬 PostgreSQL의 `POSTGRES_DB`), `test`(같은 서버의 `POSTGRES_TEST_DB`, 기본 `eduhub_test`). **테스트 DB 이름은 `POSTGRES_DB`와 달라야 한다** — 같으면 `TestDatabaseGuard`(src/test)가 모든 테스트를 시작 전에 실패시킨다(테스트 데이터가 개발 화면에 쌓이는 것을 막음). Docker·Testcontainers는 쓰지 않는다.
- 화면 서비스(NFR-06): 화면 파일은 jar 밖 `eduhub.web-root`(환경 변수 `EDUHUB_WEB_ROOT`, 기본 `../run/web` = 프로젝트 루트 `run/web`)에서 서비스한다. 빈 값이면 API만(테스트 프로필은 빈 값). `run/`은 커밋하지 않는다. 운영·스테이징은 `EDUHUB_WEB_ROOT`를 지정한다. SPA 경로(`/`, `/login`, `/courses/**`, `/my/**`, `/admin/**`) 밖 주소는 로그인 전 401, 로그인 후 404다(nginx `try_files`와 다름). 화면 파일 공개는 SecurityConfig의 GET·HEAD 허용 목록(`SCREEN_PATHS`)이며, 새 화면 경로를 추가하면 `SpaForwardController`와 함께 고친다.
- 접속 정보는 `POSTGRES_USER`·`POSTGRES_PASSWORD` 등. 루트 `.env`를 `spring.config.import`로 읽는다. 저장소 테스트(`@DataJpaTest`)는 로컬 DB가 떠 있어야 통과한다.
- 로컬 실행(`bootRun`)에는 `.env`에 `EDUHUB_JWT_SECRET`(32바이트 이상)이 필요하다. 없으면 시작에 실패한다 (NFR-03).
- Java 8이다. `var`, record, text block을 쓰지 않는다. Spring Boot 2.7이므로 `javax.*` 패키지를 쓴다(`jakarta.*` 아님).

## 패키지와 계층 규칙 (NFR-07)

- 도메인 패키지: `com.example.eduhub.course`, `com.example.eduhub.enrollment`, `com.example.eduhub.auth`(인증·사원). 공통 코드는 `com.example.eduhub.common`.
- `enrollment`는 `course`를 참조할 수 있다. `course`는 `enrollment`에 의존하지 않는다. course는 `SeatCounter` 인터페이스로만 자리 수를 받는다(enrollment의 `EnrollmentSeatCounter`가 구현, FR-02).
- `notification`은 `enrollment`의 이벤트(`EnrollmentConfirmedEvent`)만 참조한다. `enrollment`는 `notification`을 모른다(이벤트만 발행, FR-09).
- `enrollment`는 `auth`의 `CurrentUser`와 `Employee`(명단 조회 읽기)만 참조한다. `course`는 `auth`에 의존하지 않는다.
- `com.example.eduhub.devdata`: dev 프로필 전용 기본 데이터(`DevCourseLoader`). 도메인 패키지를 참조할 수 있지만, 도메인 패키지는 이 패키지를 참조하지 않는다.
- 계층: Controller → Service → Repository. Controller에서 Repository를 직접 호출하지 않는다.
- 서비스 계층 테스트 커버리지 70% 이상 (NFR-05).

## 인증 (NFR-03)

- dev 프로필에서 사원이 없으면 `DevAccountLoader`가 개발 계정을 만든다. 비밀번호는 모두 `dev-password`(운영 비밀 아님, test·운영 프로필에서는 만들어지지 않음).

| 사번 | 이름 | 역할 |
|---|---|---|
| E1001 | 김사원 | EMPLOYEE |
| E1002 | 이사원 | EMPLOYEE |
| A0001 | 박관리 | ADMIN |

- 과정이 없으면 `DevCourseLoader`가 과정 3개(데이터 분석 with SQL, Java 백엔드 기초, 업무 커뮤니케이션)와 회차를 만든다. '데이터 분석 with SQL'의 어제 시작한 회차에 E1001·E1002가 확정돼 있어 바로 교육 완료·수료 처리를 확인할 수 있다. 이미 과정이 있는 DB에서는 만들지 않는다.
  사번 E1001은 SQL·Java 과정, E1002는 SQL 과정에 이미 유효 신청이 있어 같은 과정의 다른 회차 신청은 D-03으로 409다. 새로 신청해 볼 수 있는 곳은 E1001은 업무 커뮤니케이션, E1002는 Java·업무 커뮤니케이션. 사원이 2명뿐이라 대기는 손으로 만든 회차에서 확인한다.

- "내 것" 조회 API는 `/api/v1/me/...` 아래에 두고, 사원 ID는 `CurrentUser.from(jwt).getEmployeeId()`에서만 꺼낸다. 경로·쿼리·본문으로 사원 ID를 받지 않는다 (예: FR-07 `MyEnrollmentController`).
- 컨트롤러 테스트: 요청에 `.with(TestAuth.as(employeeId, "EMPLOYEE"))`로 로그인 사용자를 지정한다.
- `@WebMvcTest`에는 `@Import({SecurityConfig.class, SecurityErrorHandlers.class})`와 `@MockBean JwtDecoder`를 붙인다. 빠지면 Boot 기본 보안이 적용된다.

## JPA 규칙

- 연관 관계는 `FetchType.LAZY`로 둔다.
- 엔티티를 API 응답으로 그대로 반환하지 않는다. DTO로 바꿔 반환한다.
- `spring.jpa.open-in-view=false`를 유지한다 (NFR-02).
- 스키마는 Flyway 마이그레이션(`src/main/resources/db/migration`)으로만 바꾼다. `ddl-auto`는 `validate`다 (NFR-06).

## API 추가 (플러그인 `spring-api` 스킬의 이 저장소 값)

- 기준 예시 패키지는 `com.example.eduhub.course`다(`CourseRequest`, `SessionResponse`, `CourseAdminService`, `CourseQueryService`). 같은 이름 규칙과 구조를 따른다.
- 오류 code 예: `COURSE_NOT_FOUND`(404), `COURSE_CLOSED`(409). 공통 예외와 `GlobalExceptionHandler`는 `common/error`.
- 페이지 응답은 `common`의 `PageResponse.from(page)`.
- 프론트 클라이언트 재생성: 백엔드(8080)를 띄운 뒤 `cd frontend && npm run generate:api`. 생성기는 Java 8용 5.4.0 고정(`frontend/openapitools.json`), 결과는 `frontend/packages/api-client/src`(손대지 않음).

## OpenAPI 규칙 (NFR-04)

- springdoc-openapi 1.x. 문서는 `/swagger-ui.html`, 스펙은 `/v3/api-docs`.
- 프론트 API 클라이언트는 이 스펙에서 생성하므로, API 변경은 곧 계약 변경이다.

## 도메인 핵심 규칙 (상세는 `docs/requirements.md` D-01~05)

- 정원 정합성: 동시에 100명이 마지막 1자리에 신청해도 정원을 넘으면 안 된다 (NFR-01). 동시성 테스트로 검증한다.
- 대기 순번은 저장하지 않고 신청 시각 순으로 계산한다 (D-04). 시각이 같으면 id 순이다 (`(applied_at, id)`, `docs/design/FR-05-06-waiting-cancel.md` Q1).
- 자동 승급: 확정 취소·정원 증가로 자리가 생기면 같은 트랜잭션에서 대기 1순위를 확정하고, 확정 시각과 승급 여부를 기록한다 (D-02, D-04).
- 회차 상태: 모집 중 → 모집 마감 → 교육 완료. "정원 마감"은 남은 자리 0으로 계산한다. 회차 시작 시 남은 대기는 취소된다 (D-01).
- 같은 과정에는 유효 신청(확정·대기) 1건만. 수료한 과정은 재신청 불가 (D-03).
- 정원은 확정 인원보다 작게 줄일 수 없다. 신청이 있는 회차·과정은 삭제하지 않는다 (D-02).
- 수료 처리는 교육 완료된 회차의 확정 신청만, 수료 또는 미수료로 (D-05). 신청 상태: 확정, 대기, 취소, 수료, 미수료.
