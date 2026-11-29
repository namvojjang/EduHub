package com.example.eduhub;

import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.ConfigurableEnvironment;

/**
 * 테스트가 개발 데이터에 붙지 못하게 막는다 (NFR-06).
 *
 * <p>테스트가 개발과 같은 DB의 같은 스키마(public)를 쓰면, 테스트가 만든 과정·신청이 개발 화면에 쌓인다(실제로 "동시성 테스트 과정"이 1,000개 넘게
 * 쌓였다). 그래서 모든 테스트 컨텍스트가 뜨기 전에 테스트 접속 위치를 확인한다.
 *
 * <ul>
 *   <li>DB 이름이 개발 DB(POSTGRES_DB)와 다르면 통과
 *   <li>DB가 같아도 스키마(JDBC URL의 currentSchema)가 public이 아니면 통과 — 관리자 권한 없이 분리하는 방법
 *   <li>DB가 같고 스키마가 없거나 public이면 실패
 * </ul>
 *
 * <p>{@code src/test/resources/META-INF/spring.factories}로
 * 등록해 @SpringBootTest·@DataJpaTest·@WebMvcTest 모두에 적용된다.
 */
public class TestDatabaseGuard
    implements ApplicationContextInitializer<ConfigurableApplicationContext> {

  @Override
  public void initialize(ConfigurableApplicationContext context) {
    ConfigurableEnvironment env = context.getEnvironment();
    check(env.getProperty("spring.datasource.url"), env.getProperty("POSTGRES_DB"));
  }

  /** 테스트 JDBC URL이 개발 DB의 public 스키마를 가리키면 예외. 비교할 값이 없으면(DB를 쓰지 않는 테스트) 통과. */
  static void check(String testUrl, String devDb) {
    String testDb = databaseName(testUrl);
    if (testDb == null || devDb == null || devDb.trim().isEmpty()) {
      return;
    }
    if (!testDb.equalsIgnoreCase(devDb.trim())) {
      return;
    }
    String schema = currentSchema(testUrl);
    if (schema == null || schema.isEmpty() || "public".equalsIgnoreCase(schema)) {
      throw new IllegalStateException(
          "테스트가 개발 DB("
              + testDb
              + ")의 public 스키마를 씁니다. 테스트 데이터가 개발 화면에 쌓이므로 멈춥니다. "
              + "POSTGRES_TEST_SCHEMA(기본 eduhub_test)를 public이 아닌 값으로 두거나 POSTGRES_TEST_DB를 다른 DB로 바꾸세요.");
    }
  }

  /** jdbc:postgresql://host:5432/name?x=y → name */
  static String databaseName(String jdbcUrl) {
    if (jdbcUrl == null) {
      return null;
    }
    String path = jdbcUrl;
    int query = path.indexOf('?');
    if (query >= 0) {
      path = path.substring(0, query);
    }
    int slash = path.lastIndexOf('/');
    if (slash < 0 || slash == path.length() - 1) {
      return null;
    }
    return path.substring(slash + 1);
  }

  /** jdbc:...?currentSchema=s&x=y → s, 없으면 null */
  static String currentSchema(String jdbcUrl) {
    if (jdbcUrl == null) {
      return null;
    }
    int query = jdbcUrl.indexOf('?');
    if (query < 0) {
      return null;
    }
    for (String param : jdbcUrl.substring(query + 1).split("&")) {
      int eq = param.indexOf('=');
      if (eq > 0 && "currentSchema".equalsIgnoreCase(param.substring(0, eq))) {
        return param.substring(eq + 1).trim();
      }
    }
    return null;
  }
}
