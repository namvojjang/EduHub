package com.example.eduhub;

import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.ConfigurableEnvironment;

/**
 * 테스트가 개발 DB에 붙지 못하게 막는다 (NFR-06).
 *
 * <p>테스트 프로필의 DB 이름(POSTGRES_TEST_DB)이 개발 DB 이름(POSTGRES_DB)과 같으면, 테스트가 만든 과정·신청이 개발 화면에 쌓인다(실제로
 * "동시성 테스트 과정"이 1,000개 넘게 쌓였다). 그래서 모든 테스트 컨텍스트가 뜨기 전에 두 이름을 비교해 같으면 바로 실패한다. {@code
 * src/test/resources/META-INF/spring.factories}로 등록해 @SpringBootTest와 @DataJpaTest 모두에 적용된다.
 */
public class TestDatabaseGuard
    implements ApplicationContextInitializer<ConfigurableApplicationContext> {

  @Override
  public void initialize(ConfigurableApplicationContext context) {
    ConfigurableEnvironment env = context.getEnvironment();
    check(env.getProperty("spring.datasource.url"), env.getProperty("POSTGRES_DB"));
  }

  /** JDBC URL의 DB 이름이 개발 DB 이름과 같으면 예외. 비교할 값이 없으면(DB를 쓰지 않는 테스트) 통과. */
  static void check(String testUrl, String devDb) {
    String testDb = databaseName(testUrl);
    if (testDb == null || devDb == null || devDb.trim().isEmpty()) {
      return;
    }
    if (testDb.equalsIgnoreCase(devDb.trim())) {
      throw new IllegalStateException(
          "테스트 DB가 개발 DB와 같습니다("
              + testDb
              + "). .env의 POSTGRES_TEST_DB를 개발 DB와 다른 이름(예: eduhub_test)으로 바꾸고 그 DB를 만드세요.");
    }
  }

  /** jdbc:postgresql://host:5432/name?x=y → name */
  static String databaseName(String jdbcUrl) {
    if (jdbcUrl == null) {
      return null;
    }
    int slash = jdbcUrl.lastIndexOf('/');
    if (slash < 0 || slash == jdbcUrl.length() - 1) {
      return null;
    }
    String name = jdbcUrl.substring(slash + 1);
    int query = name.indexOf('?');
    return query >= 0 ? name.substring(0, query) : name;
  }
}
