package com.example.corp.common;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class ApiResponseTest {

  private enum TestErrorCode implements ErrorCode {
    SAMPLE_NOT_FOUND(HttpStatus.NOT_FOUND, "샘플을 찾을 수 없습니다.");

    private final HttpStatus status;
    private final String message;

    TestErrorCode(HttpStatus status, String message) {
      this.status = status;
      this.message = message;
    }

    @Override
    public HttpStatus status() {
      return status;
    }

    @Override
    public String message() {
      return message;
    }
  }

  @Test
  void ok_담은_데이터를_success_true로_반환한다() {
    ApiResponse<String> response = ApiResponse.ok("hello");

    assertThat(response.isSuccess()).isTrue();
    assertThat(response.getData()).isEqualTo("hello");
    assertThat(response.getError()).isNull();
  }

  @Test
  void fail_오류코드로_success_false_응답을_만든다() {
    ApiResponse<Void> response = ApiResponse.fail(TestErrorCode.SAMPLE_NOT_FOUND);

    assertThat(response.isSuccess()).isFalse();
    assertThat(response.getData()).isNull();
    assertThat(response.getError().getCode()).isEqualTo("SAMPLE_NOT_FOUND");
    assertThat(response.getError().getMessage()).isEqualTo("샘플을 찾을 수 없습니다.");
  }
}
