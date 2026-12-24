package com.winhub.api.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfigurationSource;

@Configuration
public class CorsConfig {

    public CorsConfig() {
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        return null;
    }
}
