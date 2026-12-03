plugins {
    java
}

group = "com.example.corp"
version = "1.0.0"

java {
    sourceCompatibility = JavaVersion.VERSION_1_8
    targetCompatibility = JavaVersion.VERSION_1_8
}

repositories {
    mavenCentral()
}

dependencies {
    compileOnly("org.projectlombok:lombok:1.18.30")
    annotationProcessor("org.projectlombok:lombok:1.18.30")
    testCompileOnly("org.projectlombok:lombok:1.18.30")
    testAnnotationProcessor("org.projectlombok:lombok:1.18.30")

    // ErrorCode가 HttpStatus를 쓰므로 spring-web만 가볍게 가져온다(전체 spring-boot-starter는 끌어오지 않는다).
    implementation("org.springframework:spring-web:5.3.31")
    // CurrentUser.from(Jwt)가 쓰는 최소 의존성(backend와 같은 버전).
    implementation("org.springframework.security:spring-security-oauth2-jose:5.7.11")
    implementation("org.springframework.security:spring-security-oauth2-resource-server:5.7.11")

    testImplementation("org.junit.jupiter:junit-jupiter:5.9.3")
    testImplementation("org.assertj:assertj-core:3.24.2")
}

tasks.withType<JavaCompile> {
    options.encoding = "UTF-8"
}

tasks.test {
    useJUnitPlatform()
}
