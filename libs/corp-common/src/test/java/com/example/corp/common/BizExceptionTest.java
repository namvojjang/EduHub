package com.example.corp.common;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class BizExceptionTest {

  private enum TestErrorCode implements ErrorCode {
    SAMPLE_CONFLICT(HttpStatus.CONFLICT, "이미 존재합니다.");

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
  void code의_메시지를_예외_메시지로_쓴다() {
    BizException exception = new BizException(TestErrorCode.SAMPLE_CONFLICT);

    assertThat(exception.getMessage()).isEqualTo("이미 존재합니다.");
    assertThat(exception.code()).isEqualTo(TestErrorCode.SAMPLE_CONFLICT);
    assertThat(exception.code().status()).isEqualTo(HttpStatus.CONFLICT);
  }
}
