package com.example.eduhub.common.web;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.example.eduhub.auth.SecurityConfig;
import com.example.eduhub.auth.SecurityErrorHandlers;
import java.io.IOException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** 한 주소 배포(NFR-06): 임시 폴더를 화면 폴더로 지정해 캐시 헤더·SPA forward·/api 보호를 확인한다. */
@WebMvcTest(SpaForwardController.class)
@Import({
  SecurityConfig.class,
  SecurityErrorHandlers.class,
  FrontendResourceConfig.class,
  SpaForwardController.class,
  FrontendServingTest.FakeApiController.class
})
@ActiveProfiles("test")
class FrontendServingTest {

  private static Path webRoot;

  @DynamicPropertySource
  static void webRootProperty(DynamicPropertyRegistry registry) throws IOException {
    webRoot = Files.createTempDirectory("eduhub-web");
    write("shell/index.html", "<html>shell index</html>");
    write("shell/assets/app-abc123.js", "console.log('shell');");
    write("shell/remoteEntry-abc.js", "// shell federation");
    write("mfe/course/remoteEntry.js", "// course remote");
    write("mfe/course/assets/x.js", "// course asset");
    registry.add("eduhub.web-root", () -> webRoot.toString());
  }

  private static void write(String relative, String text) throws IOException {
    Path file = webRoot.resolve(relative);
    Files.createDirectories(file.getParent());
    Files.write(file, text.getBytes(StandardCharsets.UTF_8));
  }

  /** 보호돼야 할 API를 흉내 내는 컨트롤러. 우회되면 200이 나온다. */
  @RestController
  static class FakeApiController {
    @GetMapping({"/api/v1/courses", "/api/v1/me/enrollments"})
    String secret() {
      return "secret";
    }
  }

  @Autowired private MockMvc mockMvc;

  @MockBean private JwtDecoder jwtDecoder;

  @Test
  void remoteEntryIsNotCached() throws Exception {
    mockMvc
        .perform(get("/mfe/course/remoteEntry.js"))
        .andExpect(status().isOk())
        .andExpect(header().string("Cache-Control", "no-cache"))
        .andExpect(content().string("// course remote"));
  }

  // 롤백 재현: 되돌린 파일은 수정 시각이 더 오래됐다. 브라우저가 문제 버전의 시각으로 If-Modified-Since를 보내도
  // 304가 아니라 지금 파일 내용을 받아야 한다. Last-Modified를 쓰면 304가 되어 롤백이 화면에 반영되지 않는다.
  @Test
  void entryFilesIgnoreIfModifiedSinceSoRollbackIsSeen() throws Exception {
    String later = "Wed, 01 Jan 2099 00:00:00 GMT";
    mockMvc
        .perform(get("/mfe/course/remoteEntry.js").header("If-Modified-Since", later))
        .andExpect(status().isOk())
        .andExpect(header().doesNotExist("Last-Modified"))
        .andExpect(content().string("// course remote"));
    mockMvc
        .perform(get("/index.html").header("If-Modified-Since", later))
        .andExpect(status().isOk())
        .andExpect(content().string("<html>shell index</html>"));
  }

  @Test
  void remoteAssetsAreCachedForOneYear() throws Exception {
    mockMvc
        .perform(get("/mfe/course/assets/x.js"))
        .andExpect(status().isOk())
        .andExpect(header().string("Cache-Control", "max-age=31536000, public, immutable"));
  }

  @Test
  void shellIndexAndRootScriptAreNotCachedAndAssetsAre() throws Exception {
    mockMvc
        .perform(get("/index.html"))
        .andExpect(status().isOk())
        .andExpect(header().string("Cache-Control", "no-cache"))
        .andExpect(content().string("<html>shell index</html>"));
    mockMvc
        .perform(get("/remoteEntry-abc.js"))
        .andExpect(status().isOk())
        .andExpect(header().string("Cache-Control", "no-cache"));
    mockMvc
        .perform(get("/assets/app-abc123.js"))
        .andExpect(status().isOk())
        .andExpect(header().string("Cache-Control", "max-age=31536000, public, immutable"));
  }

  @Test
  void screenAddressesForwardToIndexWithoutLogin() throws Exception {
    for (String path :
        new String[] {
          "/", "/login", "/courses", "/courses/1", "/my/enrollments", "/admin/courses"
        }) {
      mockMvc.perform(get(path)).andExpect(status().isOk()).andExpect(forwardedUrl("/index.html"));
    }
  }

  @Test
  void apiStillRequiresLogin() throws Exception {
    mockMvc.perform(get("/api/v1/courses")).andExpect(status().isUnauthorized());
  }

  /** 퍼센트 인코딩한 /api 경로로 로그인 없이 API를 우회할 수 없다(D-06). */
  @Test
  void encodedApiPathDoesNotBypassLogin() throws Exception {
    for (String path : new String[] {"/%61pi/v1/courses", "/%61pi/v1/me/enrollments"}) {
      int status = mockMvc.perform(get(URI.create(path))).andReturn().getResponse().getStatus();
      assertTrue(status == 401, path + " -> " + status);
    }
  }

  @Test
  void fakeApiIsReachableWithoutEncodingOnlyWhenLoggedIn() throws Exception {
    // 가짜 컨트롤러가 실제로 등록돼 있음을 증명한다: 로그인하면 200, 아니면 401.
    // 그래서 위 인코딩 테스트의 401은 "컨트롤러가 없어서"가 아니라 "인증이 막아서"다.
    mockMvc
        .perform(get("/api/v1/courses").with(com.example.eduhub.TestAuth.as(1L, "EMPLOYEE")))
        .andExpect(status().isOk())
        .andExpect(content().string("secret"));
    mockMvc.perform(get("/api/v1/courses")).andExpect(status().isUnauthorized());
  }

  @Test
  void headIsAllowedOnScreenFiles() throws Exception {
    mockMvc
        .perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.head("/"))
        .andExpect(status().isOk());
  }

  /** 배포 스크립트가 남기는 .prev/.broken/.new 폴더는 서비스하지 않는다. */
  @Test
  void backupFoldersAreNotServed() throws Exception {
    write("mfe/course.broken/remoteEntry.js", "// broken");
    mockMvc.perform(get("/mfe/course.broken/remoteEntry.js")).andExpect(status().isNotFound());
  }
}
