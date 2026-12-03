package com.example.corp.common;

/** 도메인 예외의 공통 베이스. {@link ErrorCode}를 들고 있어 응답·상태 코드로 변환할 수 있다. */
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
