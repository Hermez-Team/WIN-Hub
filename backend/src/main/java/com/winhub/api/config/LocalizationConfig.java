package com.winhub.api.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.MessageSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.LocaleResolver;

@Configuration
public class LocalizationConfig {

    @Value("${app.localization.default-language:ar}")
    private String defaultLanguage;

    public LocalizationConfig() {
    }

    @Bean
    public LocaleResolver localeResolver() {
        return null;
    }

    @Bean
    public MessageSource messageSource() {
        return null;
    }
}
