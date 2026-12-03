package com.example.corp.common;

import lombok.Value;

/** 공통 응답 포맷. 성공은 {@link #ok}, 실패는 {@link #fail}로 만든다. */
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
