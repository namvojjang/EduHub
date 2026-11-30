package com.example.eduhub.common.web;

import java.nio.file.Paths;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * 한 주소 배포(NFR-06): jar 밖 화면 폴더(eduhub.web-root)를 경로별로 서비스한다. 운영의 웹 서버 자리를 실습에서는 Spring Boot가 대신한다.
 *
 * <ul>
 *   <li>/index.html, /*.js, /assets/** : shell
 *   <li>/mfe/course/**, /mfe/enrollment/** : 각 remote
 * </ul>
 *
 * 진입 파일(index.html, 루트 *.js, remoteEntry.js)은 이름이 고정이라 항상 다시 확인하게(no-cache) 하고, 해시가 붙은 assets는 1년
 * 캐시한다. eduhub.web-root가 비어 있으면 이 설정은 켜지지 않는다(API만 서비스).
 */
@Configuration
@ConditionalOnExpression("!'${eduhub.web-root:}'.trim().isEmpty()")
public class FrontendResourceConfig implements WebMvcConfigurer {

  private final String webRoot;

  public FrontendResourceConfig(@Value("${eduhub.web-root}") String webRoot) {
    this.webRoot = webRoot;
  }

  @Override
  public void addResourceHandlers(ResourceHandlerRegistry registry) {
    String root = Paths.get(webRoot.trim()).toAbsolutePath().normalize().toUri().toString();
    if (!root.endsWith("/")) {
      root = root + "/";
    }
    CacheControl noCache = CacheControl.noCache();
    CacheControl immutable = new ImmutableCacheControl();

    // 진입 파일은 Last-Modified를 쓰지 않는다. 롤백하면 되돌린 파일의 수정 시각이 더 오래돼서, 브라우저의
    // If-Modified-Since(문제 버전 시각)에 304를 돌려줘 문제 버전이 계속 쓰인다(2026-11-30 브라우저로 재현).
    // 진입 파일은 작으니 매번 내용을 받는다.
    registry
        .addResourceHandler("/index.html", "/*.js")
        .addResourceLocations(root + "shell/")
        .setCacheControl(noCache)
        .setUseLastModified(false);
    registry
        .addResourceHandler("/assets/**")
        .addResourceLocations(root + "shell/assets/")
        .setCacheControl(immutable);
    // remote는 앱 이름을 명시한다. /mfe/*/ 로 열면 배포 스크립트가 남기는 .prev/.broken/.new 폴더까지 서비스된다.
    for (String app : new String[] {"course", "enrollment"}) {
      registry
          .addResourceHandler("/mfe/" + app + "/remoteEntry.js")
          // 정확한 경로 패턴은 요청 경로 전체(mfe/<앱>/remoteEntry.js)를 화면 폴더 기준으로 찾는다
          .addResourceLocations(root)
          .setCacheControl(noCache)
          .setUseLastModified(false);
      registry
          .addResourceHandler("/mfe/" + app + "/assets/**")
          .addResourceLocations(root + "mfe/" + app + "/assets/")
          .setCacheControl(immutable);
    }
  }

  /**
   * 해시가 붙은 파일용 1년 캐시. Spring 5.3의 CacheControl에는 immutable이 없어 헤더 값만 직접 정한다(6.x에서는 immutable()을
   * 쓴다).
   */
  private static final class ImmutableCacheControl extends CacheControl {
    @Override
    public String getHeaderValue() {
      return "max-age=31536000, public, immutable";
    }
  }
}
