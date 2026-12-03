plugins {
    java
    id("org.springframework.boot") version "2.7.18"
    id("io.spring.dependency-management") version "1.0.15.RELEASE"
    id("com.diffplug.spotless") version "5.17.1"
    jacoco
}

jacoco {
    toolVersion = "0.8.8" // Java 8 호환 마지막 계열
}

group = "com.example"
version = "0.0.1-SNAPSHOT"

java {
    sourceCompatibility = JavaVersion.VERSION_1_8
    targetCompatibility = JavaVersion.VERSION_1_8
}

repositories {
    mavenCentral()
}

// Boot 2.7 기본 Flyway(8.5)는 최신 PostgreSQL보다 오래됐다. 9.22.3은 Java 8에서 도는 마지막 계열이다.
extra["flyway.version"] = "9.22.3"

dependencies {
    compileOnly("org.projectlombok:lombok")
    annotationProcessor("org.projectlombok:lombok")

    implementation("org.springframework.boot:spring-boot-starter-web")
    implementation("org.springframework.boot:spring-boot-starter-validation")
    implementation("org.springframework.boot:spring-boot-starter-data-jpa")
    implementation("org.springframework.boot:spring-boot-starter-security")
    implementation("org.springframework.boot:spring-boot-starter-oauth2-resource-server")
    implementation("com.example.corp:corp-common:1.0.0")
    implementation("org.flywaydb:flyway-core")
    implementation("org.springdoc:springdoc-openapi-ui:1.8.0")
    runtimeOnly("org.postgresql:postgresql")

    testImplementation("org.springframework.boot:spring-boot-starter-test")
    testImplementation("org.springframework.security:spring-security-test")
}

tasks.withType<JavaCompile> {
    options.encoding = "UTF-8"
}

// W1: 기본 프로필이 없으므로 bootRun만 dev를 지정한다. 환경 변수 SPRING_PROFILES_ACTIVE가 있으면 그것을 따른다.
tasks.bootRun {
    systemProperty("spring.profiles.active", System.getenv("SPRING_PROFILES_ACTIVE") ?: "dev")
}

// NFR-06: 화면 파일은 jar에 넣지 않는다(독립 배포). 실수로 static/을 두어도 포함되지 않게 한다.
tasks.processResources {
    exclude("static/**", "public/**")
}

tasks.test {
    useJUnitPlatform()
}

// NFR-05: 포맷 검사. `./gradlew check`에 spotlessCheck가 포함된다.
spotless {
    java {
        googleJavaFormat("1.7")
    }
}

// NFR-05: 서비스 계층(`*Service`) 라인 커버리지 70% 이상
tasks.jacocoTestReport {
    dependsOn(tasks.test)
    reports {
        xml.required.set(true)
        html.required.set(true)
    }
}

tasks.jacocoTestCoverageVerification {
    dependsOn(tasks.jacocoTestReport)
    violationRules {
        rule {
            element = "CLASS"
            includes = listOf("com.example.eduhub.*.*Service")
            limit {
                counter = "LINE"
                minimum = "0.70".toBigDecimal()
            }
        }
    }
}

tasks.check {
    dependsOn(tasks.jacocoTestCoverageVerification)
}
