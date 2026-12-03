package com.example.corp.common;

import org.springframework.http.HttpStatus;

/** 도메인 오류 코드가 구현하는 인터페이스. {@link BizException}과 함께 쓴다. */
public interface ErrorCode {
  String name();

  HttpStatus status();

  String message();
}
