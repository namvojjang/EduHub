package com.example.eduhub;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class TestDatabaseGuardTest {

  @Test
  void sameDatabaseWithoutSchemaFails() {
    assertThatThrownBy(
            () -> TestDatabaseGuard.check("jdbc:postgresql://localhost:5432/testdb", "testdb"))
        .isInstanceOf(IllegalStateException.class)
        .hasMessageContaining("POSTGRES_TEST_SCHEMA");
  }

  @Test
  void sameDatabaseWithPublicSchemaFails() {
    assertThatThrownBy(
            () ->
                TestDatabaseGuard.check(
                    "jdbc:postgresql://localhost:5432/testdb?currentSchema=public", "testdb"))
        .isInstanceOf(IllegalStateException.class);
  }

  @Test
  void sameDatabaseWithSeparateSchemaPasses() {
    assertThatCode(
            () ->
                TestDatabaseGuard.check(
                    "jdbc:postgresql://localhost:5432/testdb?currentSchema=eduhub_test", "testdb"))
        .doesNotThrowAnyException();
  }

  @Test
  void differentDatabasePasses() {
    assertThatCode(
            () -> TestDatabaseGuard.check("jdbc:postgresql://localhost:5432/eduhub_test", "testdb"))
        .doesNotThrowAnyException();
  }

  @Test
  void missingValuesPass() {
    assertThatCode(() -> TestDatabaseGuard.check(null, "testdb")).doesNotThrowAnyException();
    assertThatCode(() -> TestDatabaseGuard.check("jdbc:postgresql://localhost/x", null))
        .doesNotThrowAnyException();
  }

  @Test
  void parsesDatabaseAndSchema() {
    String url = "jdbc:postgresql://h:5432/testdb?ssl=true&currentSchema=eduhub_test";
    assertThat(TestDatabaseGuard.databaseName(url)).isEqualTo("testdb");
    assertThat(TestDatabaseGuard.currentSchema(url)).isEqualTo("eduhub_test");
    assertThat(TestDatabaseGuard.currentSchema("jdbc:postgresql://h/testdb")).isNull();
  }
}
