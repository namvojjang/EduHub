package com.example.eduhub;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class TestDatabaseGuardTest {

  @Test
  void sameDatabaseAsDevFails() {
    assertThatThrownBy(
            () -> TestDatabaseGuard.check("jdbc:postgresql://localhost:5432/testdb", "testdb"))
        .isInstanceOf(IllegalStateException.class)
        .hasMessageContaining("POSTGRES_TEST_DB");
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
  void databaseNameIgnoresQuery() {
    assertThat(TestDatabaseGuard.databaseName("jdbc:postgresql://h:5432/eduhub_test?ssl=true"))
        .isEqualTo("eduhub_test");
  }
}
