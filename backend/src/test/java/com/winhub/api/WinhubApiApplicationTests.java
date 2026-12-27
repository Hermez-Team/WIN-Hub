package com.winhub.api;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

/**
 * Full Spring Boot context smoke test against the configured Azure SQL database.
 * Runs only when Azure SQL environment variables are provided, verifying Entra
 * authentication, Flyway migrations, and Hibernate schema validation without
 * mutating application data or falling back to localhost:1433.
 */
@SpringBootTest
@ActiveProfiles("prod")
@EnabledIfEnvironmentVariable(
        named = "DB_URL",
        matches = ".+",
        disabledReason = "Requires Azure SQL environment variables (DB_URL, DB_USERNAME, DB_PASSWORD)")
@EnabledIfEnvironmentVariable(
        named = "DB_USERNAME",
        matches = ".+",
        disabledReason = "Requires DB_USERNAME (Entra application Client ID)")
@EnabledIfEnvironmentVariable(
        named = "DB_PASSWORD",
        matches = ".+",
        disabledReason = "Requires DB_PASSWORD (Entra application Client Secret value)")
class WinhubApiApplicationTests {

    @Test
    void contextLoads() {
    }
}