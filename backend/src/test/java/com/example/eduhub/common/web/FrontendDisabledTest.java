package com.example.eduhub.common.web;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.example.eduhub.auth.SecurityConfig;
import com.example.eduhub.auth.SecurityErrorHandlers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/** eduhub.web-root가 비면 화면 서비스가 꺼져 /가 404이고, /api는 그대로 401이다(NFR-06). */
@WebMvcTest(controllers = SpaForwardController.class, properties = "eduhub.web-root=")
@Import({
  SecurityConfig.class,
  SecurityErrorHandlers.class,
  FrontendResourceConfig.class,
  SpaForwardController.class
})
@ActiveProfiles("test")
class FrontendDisabledTest {

  @Autowired private MockMvc mockMvc;

  @MockBean private JwtDecoder jwtDecoder;

  @Test
  void rootIsNotServedWhenWebRootIsEmpty() throws Exception {
    mockMvc.perform(get("/")).andExpect(status().isNotFound());
    mockMvc.perform(get("/index.html")).andExpect(status().isNotFound());
  }

  @Test
  void apiStillRequiresLogin() throws Exception {
    mockMvc.perform(get("/api/v1/courses")).andExpect(status().isUnauthorized());
  }
}
