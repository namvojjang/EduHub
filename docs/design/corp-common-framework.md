# 설계명세: 사내 공통 모듈 `corp-common`과 강제 장치 (7회차 실습, NFR-07·NFR-08 연장)

- 상태: 승인됨(2026-12-03, 개발자 지시 "나머지 작업 진행해줘" + 추천 순서 승인)
- 관련: NFR-07(유지보수성, 계층 규칙), NFR-08(이해도). 정식 요구사항 ID는 없음 — 7회차 교재(`session-07-cicd-framework-tokens.md` 2장)의 실습 과제를 EduHub에 적용한다.
- 참고: 교재 2장(사내 공통 모듈), 예제 35(`examples/35-corp-common-library.md`, 로컬에 없어 교재 2-1절의 API 설명만으로 직접 작성 — 교재도 "강사 배포본이 없으면 Claude에게 맡겨도 된다"고 명시)
- 범위 밖: 실제 사내 인증 필터(`CorpAuthFilter`) — 회사마다 SSO가 달라 교재도 실습에서 5회차 JWT 인증을 그대로 쓴다. 이번에도 기존 JWT 인증은 그대로 두고, `CurrentUser` 타입만 `corp-common`으로 옮긴다.

## 0. 중요한 적용 차이 — 교재 환경 vs EduHub 실제 스택

교재 예제(2-1절의 `ApiResponse<T>` 등)는 **Java 21 record**로 적혀 있다. EduHub는 `backend/CLAUDE.md`에 명시된 대로 **Java 8, Spring Boot 2.7, `var`·record·text block 금지**다. 그래서 교재 코드를 그대로 베끼지 않고 다음처럼 바꾼다:

| 교재(Java 21) | EduHub(Java 8) |
|---|---|
| `public record ApiResponse<T>(...) {}` | `@Value`(Lombok, 프로젝트에 이미 씀 — `auth.CurrentUser` 참고) 또는 일반 `final class` + 생성자·getter |
| `record`의 `ErrorBody` | 같은 방식으로 `@Value` 클래스 |
| 그 외(`BizException`, `ErrorCode` 인터페이스) | 교재와 동일(이미 Java 8 호환 문법) |

## 1. 지금 상태

- 공통 응답 포맷 없음 — 컨트롤러마다 DTO를 그대로 반환하거나 `ResponseEntity`를 각자 사용.
- 공통 예외 없음 — `course.CourseNotFoundException`, `enrollment.DuplicateEnrollmentException` 등 도메인마다 별도 예외 클래스 + `common/error/GlobalExceptionHandler`가 처리(`NotFoundException`·`ConflictException`·`UnauthorizedException` 3종 공통 베이스는 있음).
- `CurrentUser`(`auth.CurrentUser`, `@Value`, 사번·이름·역할·`from(jwt)`·`isAdmin()`)가 이미 교재가 말하는 `corp-common`의 `CurrentUser`와 거의 같은 모양으로 존재.
- 계층 규칙(`backend/CLAUDE.md`)은 이미 있지만, **강제하는 자동 테스트(ArchUnit 등)는 아직 없다** — 지금은 사람이 리뷰로만 확인.

## 2. 목표 구조

```
libs/corp-common/                         (신규, 독립 Gradle 모듈)
  build.gradle.kts
  src/main/java/com/example/corp/common/
    ApiResponse.java
    ErrorBody.java
    ErrorCode.java        (인터페이스)
    BizException.java
    CurrentUser.java       (auth.CurrentUser를 그대로 옮김 — 로직 변경 없음)
  src/test/java/com/example/corp/common/
    ApiResponseTest.java
    BizExceptionTest.java
    CurrentUserTest.java   (기존 auth.CurrentUserTest를 옮겨 그대로 통과시킨다)

backend/
  settings.gradle.kts      (includeBuild("../libs/corp-common") 추가)
  build.gradle.kts         (implementation("com.example.corp:corp-common:1.0.0") 추가)
  src/main/java/com/example/eduhub/
    auth/CurrentUser.java  (삭제 — corp-common.CurrentUser로 대체)
    course/, enrollment/   (Controller·Service의 예외 처리를 BizException+ErrorCode로 전환,
                             CurrentUser import를 corp-common 것으로 교체)
  src/test/java/.../architecture/
    CorpRulesTest.java     (신규, ArchUnit — "컨트롤러는 ApiResponse로 감싼다" 등 강제)

.claude/skills/corp-common/  (또는 플러그인 스킬 — 6절 참고)
  SKILL.md                 (ApiResponse·BizException·ErrorCode·CurrentUser 사용법 + 템플릿)
```

## 3. 핵심 API (Java 8 버전)

```java
package com.example.corp.common;

import lombok.Value;
import org.springframework.http.HttpStatus;

@Value
public class ApiResponse<T> {
  boolean success;
  T data;
  ErrorBody error;

  public static <T> ApiResponse<T> ok(T data) {
    return new ApiResponse<>(true, data, null);
  }

  public static ApiResponse<Void> fail(ErrorCode code) {
    return new ApiResponse<>(false, null, new ErrorBody(code.name(), code.message()));
  }
}

@Value
public class ErrorBody {
  String code;
  String message;
}

public interface ErrorCode {
  String name();
  HttpStatus status();
  String message();
}

public class BizException extends RuntimeException {
  private final ErrorCode code;
  public BizException(ErrorCode code) {
    super(code.message());
    this.code = code;
  }
  public ErrorCode code() {
    return code;
  }
}
```

- `CurrentUser`는 `auth.CurrentUser`(`backend/src/main/java/com/example/eduhub/auth/CurrentUser.java`)의 내용을 **그대로**(로직 변경 없이) `com.example.corp.common` 패키지로 옮긴다. `auth` 패키지의 원본은 삭제한다.

## 4. Gradle composite build 연결

교재 2-1절(따라하기 ② Step 1~2) 그대로:

- `backend/settings.gradle.kts`에 `includeBuild("../libs/corp-common")` 추가.
- `backend/build.gradle.kts`의 `dependencies`에 `implementation("com.example.corp:corp-common:1.0.0")` 추가.
- `libs/corp-common/build.gradle.kts`는 독립 Gradle 모듈로 `group = "com.example.corp"`, `version = "1.0.0"`, Java 8 타깃(`sourceCompatibility`), Lombok·`spring-web`(HttpStatus만 필요하므로 `org.springframework:spring-web` 또는 그 상위 BOM 중 가볍게) 의존성만 최소로 둔다.
- 확인: `cd backend && ./gradlew dependencies --configuration runtimeClasspath | grep corp-common`로 `project :corp-common`으로 대체됐는지 확인. `cd backend && ./gradlew :corp-common:test`로 모듈 자체 테스트 통과 확인(교재는 "공통 모듈 테스트 5개"라고 하나, 숫자는 강제하지 않고 실제 작성된 테스트가 전부 통과하면 된다).

## 5. 6단계 장치 (교재 2-2절)

| 단계 | 이번 실습에서 하는 일 |
|---|---|
| ① CLAUDE.md | `backend/CLAUDE.md`의 "API 추가" 절에 "공통 응답·예외는 `corp-common`의 `ApiResponse`·`BizException`·`ErrorCode`를 쓴다, 자세한 사용법은 `corp-common` 스킬 참고"를 한두 줄만 추가(상세 내용은 스킬로 — 토큰 비용 때문에 CLAUDE.md에 다 안 쓴다, 교재 강사 노트) |
| ② 스킬 | `.claude/skills/corp-common/SKILL.md`: `description`에 "언제 쓰는지"(Controller·Service에서 공통 응답·예외·에러 코드·CurrentUser를 새로 만들거나 고칠 때)를 분명히 쓰고, `ApiResponse`·`BizException`·`ErrorCode`·`CurrentUser`의 실제 시그니처와 쓰는 법만 담는다(지어낸 메서드 금지) |
| ③ 참조 코드 | `course` 패키지의 컨트롤러 하나(예: `CourseAdminController`의 과정 등록 API)를 "골든 예제"로 전환해 스킬에서 참조 |
| ④ 소스·문서 접근 | 별도 장치 불필요 — `libs/corp-common` 소스가 이미 이 저장소 안에 있어 Claude가 직접 읽는다 |
| ⑤ 강제 | `CorpRulesTest`(ArchUnit): "course·enrollment의 `@RestController`는 메서드 반환 타입에 `ApiResponse`를 쓴다", "`course`·`enrollment`는 `RuntimeException`을 직접 던지지 않고 `BizException`만 던진다" 등. Gradle 7.6.4/Java 8과 호환되는 ArchUnit 버전 사용(구현 중 implementer가 실제 호환 버전 확인 후 보고) |
| ⑥ 플러그인 배포 | 이번 범위 밖 — 6회차에서 이미 `eduhub-team-kit` 플러그인으로 공통 자산을 배포하는 패턴을 써 봤으므로, 이번엔 "스킬을 플러그인으로 옮길 수 있다"는 점만 설계에 기록하고 실제 이전은 하지 않는다 |

## 6. 전환 범위 (course·enrollment)

- `course.CourseNotFoundException`, `course.CourseSessionNotFoundException`, `enrollment.DuplicateEnrollmentException`, `enrollment.EnrollmentNotFoundException` → 각 도메인의 `ErrorCode` enum(예: `CourseErrorCode.COURSE_NOT_FOUND`)으로 교체하고, 기존 예외 클래스는 `BizException(ErrorCode)`를 상속하거나(가장 적은 변경) 완전히 `BizException` 직접 사용으로 교체(설계 중 둘 중 하나를 implementer 구현 단계에서 더 간단한 쪽으로 확정 — 과도한 추상화 금지, CLAUDE.md 공통 규칙).
- `GlobalExceptionHandler`(`common/error`)에 `BizException` 핸들러를 추가해 `ApiResponse.fail(e.code())` + `e.code().status()`로 응답하도록 확장(기존 `NotFoundException` 등 3종 핸들러는 유지하거나 `BizException` 기반으로 통합 — 기존 테스트가 깨지지 않는 선에서 implementer가 판단).
- 컨트롤러 반환 타입을 `ApiResponse<T>`로 감싼다. **이번 범위는 `course`·`enrollment` 패키지만**(교재 권고 범위와 동일). `enrollment`(FR-09 알림), `auth`(로그인 자체)는 범위 밖(로그인 API는 교재도 공통 응답 예외로 취급하지 않는 경우가 많고, 범위를 좁게 유지하기 위해 제외 — 필요하면 후속 작업).
- 프론트엔드 API 클라이언트(`frontend/packages/api-client`)는 응답 스펙이 바뀌므로 **재생성이 필요하다**(`backend/CLAUDE.md`의 "프론트 클라이언트 재생성" 절차) — 이번 작업의 완료 조건에 포함.

## 7. 작업 분리 (CLAUDE.md 5번 규칙 — 여러 계층)

이 작업은 새 Gradle 모듈 + 2개 도메인 리팩터링 + 스킬 + ArchUnit 테스트 + 프론트 클라이언트 재생성까지 걸쳐 있어 두 단계로 나눈다:

| 구분 | 브랜치 | 내용 |
|---|---|---|
| A | `feature/corp-common-module` | `libs/corp-common` 모듈 생성·Gradle 연결·모듈 자체 테스트. 기존 코드는 아직 안 건드림(낮은 위험) |
| B | `feature/corp-common-adopt` | 스킬·참조 코드·`CorpRulesTest`·course/enrollment 전환·프론트 클라이언트 재생성(위험 영역 — critical-reviewer 필수) |

## 8. 완료 조건

- A: `cd backend && ./gradlew :corp-common:test` 통과, `./gradlew dependencies --configuration runtimeClasspath | grep corp-common`에 `project :corp-common` 대체 확인, 기존 `./gradlew check` 그대로 통과(기존 코드 변경 없음이므로 당연히 통과해야 함)
- B: `./gradlew check` 통과(`CorpRulesTest` 포함), 전환 전 `CorpRulesTest`를 임시로 돌려 위반 목록이 실제로 잡히는지 한 번 확인한 뒤 전환(교재 권장 — 테스트가 실제로 거르는지 증명), 전환 후 실제 서버 기동해 `course`·`enrollment` API 응답이 `{"success":true,"data":...}` 모양인지 1개씩 수동 확인, `npm run generate:api` 재생성 후 `frontend` 쪽 빌드·테스트 통과

## 9. 위험

| 위험 | 대응 |
|---|---|
| 교재가 Java 21/record 기준이라 그대로 베끼면 컴파일 안 됨 | 0절처럼 Lombok `@Value` 클래스로 치환(이미 `auth.CurrentUser`에서 쓰는 패턴과 동일) |
| ArchUnit이 Gradle 7.6.4/Java 8과 버전 호환 문제 | A단계 완료 명령에서 먼저 확인, 안 맞으면 호환 버전으로 조정하고 사유 보고 |
| 예외 클래스 전환 중 `GlobalExceptionHandler` 기존 테스트가 깨짐 | B단계는 critical-reviewer 필수로 지정, 기존 예외 처리 테스트 전체 재실행으로 회귀 확인 |
| 응답 포맷이 바뀌어 프론트가 깨짐 | B 완료 조건에 `npm run generate:api` 재생성 + 프론트 빌드·테스트 포함 |
| 범위가 과도하게 커질 위험(교재는 과정 전체를 예제로 쓰지만 EduHub는 실제 운영 중인 코드) | course·enrollment만, `auth`·`notification`은 범위 밖으로 명확히 제한(6절) |
