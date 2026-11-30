package com.example.eduhub.common.web;

import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * 화면 주소(shell의 라우트)로 직접 들어오거나 새로고침해도 shell의 index.html을 돌려준다(NFR-06). 경로 목록은 shell App.tsx의 라우트와
 * 맞춘다. /api 경로와 겹치지 않는다. eduhub.web-root가 비어 있으면 켜지지 않는다.
 */
@Controller
@ConditionalOnExpression("!'${eduhub.web-root:}'.trim().isEmpty()")
public class SpaForwardController {

  @GetMapping({"/", "/login", "/courses", "/courses/**", "/my/**", "/admin/**"})
  public String forwardToIndex() {
    return "forward:/index.html";
  }
}
