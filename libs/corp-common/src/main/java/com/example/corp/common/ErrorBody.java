package com.example.corp.common;

import lombok.Value;

/** 실패 응답의 오류 본문. */
@Value
public class ErrorBody {
  String code;
  String message;
}
