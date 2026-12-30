package com.winhub.api.config;

import com.winhub.api.security.JwtAuthenticationFilter;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.MessageSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

        private final JwtAuthenticationFilter jwtAuthenticationFilter;
        private final MessageSource messageSource;

        public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter,
                        MessageSource messageSource) {
                this.jwtAuthenticationFilter = jwtAuthenticationFilter;
                this.messageSource = messageSource;
        }

        @Bean
        public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
                return http
                                .csrf(AbstractHttpConfigurer::disable)
                                .cors(Customizer.withDefaults())
                                .sessionManagement(session -> session
                                                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                                .exceptionHandling(exceptions -> exceptions
                                                .authenticationEntryPoint((request, response, ex) -> writeErrorResponse(
                                                                response, HttpStatus.UNAUTHORIZED,
                                                                "common.unauthorized",
                                                                request.getRequestURI()))
                                                .accessDeniedHandler((request, response, ex) -> writeErrorResponse(
                                                                response, HttpStatus.FORBIDDEN, "common.forbidden",
                                                                request.getRequestURI())))
                                .authorizeHttpRequests(auth -> auth
                                                .requestMatchers(
                                                                "/api/v1/auth/register",
                                                                "/api/v1/auth/login",
                                                                "/actuator/health",
                                                                "/actuator/health/**",
                                                                // TODO(security): set SWAGGER_ENABLED=false in Azure
                                                                // App Service once MVP API testing is done.
                                                                "/swagger-ui.html",
                                                                "/swagger-ui/**",
                                                                "/v3/api-docs",
                                                                "/v3/api-docs/**")
                                                .permitAll()
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/v1/spaces",
                                                                "/api/v1/spaces/**",
                                                                "/api/v1/events",
                                                                "/api/v1/events/**",
                                                                "/api/v1/subscriptions/plans",
                                                                "/api/v1/bookings/availability",
                                                                "/api/v1/payments/paymob/config",
                                                                "/api/v1/landing/content")
                                                .permitAll()
                                                // Paymob server-to-server webhook is strictly authenticated via HMAC-SHA512
                                                .requestMatchers(HttpMethod.POST, "/api/v1/payments/paymob/webhook").permitAll()
                                                .requestMatchers(HttpMethod.POST, "/api/v1/inquiries").permitAll()
                                                .requestMatchers("/api/v1/admin/users/**")
                                                .hasRole("ADMIN")
                                                .requestMatchers("/api/v1/admin/**", "/api/v1/analytics/**")
                                                .hasAnyRole("STAFF", "ADMIN")
                                                .requestMatchers(HttpMethod.POST, "/api/v1/spaces", "/api/v1/events", "/api/v1/subscriptions/plans")
                                                .hasAnyRole("STAFF", "ADMIN")
                                                .requestMatchers(HttpMethod.PATCH, "/api/v1/spaces/**", "/api/v1/events/**", "/api/v1/subscriptions/plans/**")
                                                .hasAnyRole("STAFF", "ADMIN")
                                                .requestMatchers(HttpMethod.DELETE, "/api/v1/spaces/**", "/api/v1/events/**", "/api/v1/subscriptions/plans/**")
                                                .hasAnyRole("STAFF", "ADMIN")
                                                .requestMatchers("/api/v1/staff/**", "/api/v1/inventory/**")
                                                .hasAnyRole("STAFF", "ADMIN")
                                                .requestMatchers(HttpMethod.GET, "/api/v1/bookings")
                                                .hasAnyRole("STAFF", "ADMIN")
                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/v1/bookings/check-in",
                                                                "/api/v1/checkin/scan",
                                                                "/api/v1/checkin/checkout/**")
                                                .hasAnyRole("STAFF", "ADMIN")
                                                .requestMatchers("/api/v1/**").hasAnyRole("MEMBER", "STAFF", "ADMIN")
                                                .anyRequest().authenticated())
                                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
                                .build();
        }

        @Bean
        public FilterRegistrationBean<JwtAuthenticationFilter> jwtAuthenticationFilterRegistration(
                        JwtAuthenticationFilter filter) {
                FilterRegistrationBean<JwtAuthenticationFilter> registration = new FilterRegistrationBean<>(filter);
                registration.setEnabled(false);
                return registration;
        }

        @Bean
        public PasswordEncoder passwordEncoder() {
                return new BCryptPasswordEncoder();
        }

        @Bean
        public AuthenticationManager authenticationManager(AuthenticationConfiguration configuration)
                        throws Exception {
                return configuration.getAuthenticationManager();
        }

        private void writeErrorResponse(HttpServletResponse response,
                        HttpStatus status,
                        String messageKey,
                        String path) throws IOException {
                String message = messageSource.getMessage(
                                messageKey,
                                null,
                                messageKey,
                                LocaleContextHolder.getLocale());
                String json = "{"
                                + "\"status\":" + status.value() + ","
                                + "\"error\":\"" + escapeJson(status.getReasonPhrase()) + "\","
                                + "\"message\":\"" + escapeJson(message) + "\","
                                + "\"path\":\"" + escapeJson(path) + "\","
                                + "\"timestamp\":\"" + Instant.now() + "\""
                                + "}";
                response.setStatus(status.value());
                response.setCharacterEncoding(StandardCharsets.UTF_8.name());
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                response.getWriter().write(json);
        }

        private String escapeJson(String value) {
                if (value == null) {
                        return "";
                }
                return value.replace("\\", "\\\\").replace("\"", "\\\"");
        }
}
