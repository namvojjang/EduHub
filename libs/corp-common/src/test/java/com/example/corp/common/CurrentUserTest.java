package com.example.corp.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;

class CurrentUserTest {

  private Jwt jwt(String subject, Map<String, Object> claims) {
    Map<String, Object> allClaims = new HashMap<>(claims);
    allClaims.put("sub", subject);
    return new Jwt(
        "token-value",
        Instant.now(),
        Instant.now().plusSeconds(3600),
        Collections.singletonMap("alg", "none"),
        allClaims);
  }

  @Test
  void from_jwt에서_사원정보를_꺼낸다() {
    Map<String, Object> claims = new HashMap<>();
    claims.put("employeeNo", "E1001");
    claims.put("name", "김사원");
    claims.put("role", "EMPLOYEE");

    CurrentUser user = CurrentUser.from(jwt("1", claims));

    assertThat(user.getEmployeeId()).isEqualTo(1L);
    assertThat(user.getEmployeeNo()).isEqualTo("E1001");
    assertThat(user.getName()).isEqualTo("김사원");
    assertThat(user.getRole()).isEqualTo("EMPLOYEE");
  }

  @Test
  void sub가_숫자가_아니면_InvalidBearerTokenException() {
    Map<String, Object> claims = new HashMap<>();
    claims.put("employeeNo", "E1001");
    claims.put("name", "김사원");
    claims.put("role", "EMPLOYEE");

    assertThatThrownBy(() -> CurrentUser.from(jwt("not-a-number", claims)))
        .isInstanceOf(InvalidBearerTokenException.class);
  }

  @Test
  void isAdmin_role이_ADMIN이면_true() {
    Map<String, Object> adminClaims = new HashMap<>();
    adminClaims.put("employeeNo", "A0001");
    adminClaims.put("name", "박관리");
    adminClaims.put("role", "ADMIN");

    CurrentUser admin = CurrentUser.from(jwt("2", adminClaims));

    assertThat(admin.isAdmin()).isTrue();
  }

  @Test
  void isAdmin_role이_EMPLOYEE이면_false() {
    Map<String, Object> claims = new HashMap<>();
    claims.put("employeeNo", "E1001");
    claims.put("name", "김사원");
    claims.put("role", "EMPLOYEE");

    CurrentUser employee = CurrentUser.from(jwt("1", claims));

    assertThat(employee.isAdmin()).isFalse();
  }
}
