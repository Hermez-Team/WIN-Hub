package com.winhub.api.auth.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.winhub.api.auth.dto.AuthResponse;
import com.winhub.api.auth.entity.User;
import com.winhub.api.auth.service.AuthService;
import com.winhub.api.config.CorsConfig;
import com.winhub.api.config.LocalizationConfig;
import com.winhub.api.config.SecurityConfig;
import com.winhub.api.exception.GlobalExceptionHandler;
import com.winhub.api.security.CustomUserDetailsService;
import com.winhub.api.security.JwtAuthenticationFilter;
import com.winhub.api.security.JwtService;
import com.winhub.api.security.Role;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(AuthController.class)
@Import({
        SecurityConfig.class,
        CorsConfig.class,
        LocalizationConfig.class,
        GlobalExceptionHandler.class,
        JwtService.class,
        JwtAuthenticationFilter.class
})
@TestPropertySource(properties = {
        "app.security.jwt.secret=winhub-test-secret-key-at-least-32-bytes-1234",
        "app.security.jwt.expiration-minutes=60"
})
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private CustomUserDetailsService userDetailsService;

    @Test
    void registerReturns201() throws Exception {
        AuthResponse response = sampleAuthResponse("jwt-token");
        when(authService.register(any())).thenReturn(response);

        String body = """
                {
                  "fullName": "Kerollos Samer",
                  "email": "kero@example.com",
                  "phone": "+201001234567",
                  "password": "StrongPass123",
                  "language": "en",
                  "pdplConsent": true
                }
                """;

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en")
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").value("jwt-token"))
                .andExpect(jsonPath("$.data.specialId").value("WIN-ABC123"));
    }

    @Test
    void loginReturns200() throws Exception {
        when(authService.login(any())).thenReturn(sampleAuthResponse("jwt-token"));

        String body = """
                {
                  "identifier": "kero@example.com",
                  "password": "StrongPass123"
                }
                """;

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en")
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").value("jwt-token"));
    }

    @Test
    void loginInvalidCredentialsReturns401() throws Exception {
        when(authService.login(any())).thenThrow(new BadCredentialsException("Bad credentials"));

        String body = """
                {
                  "identifier": "kero@example.com",
                  "password": "wrong"
                }
                """;

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en")
                        .content(body))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void meWithoutTokenReturns401() throws Exception {
        mockMvc.perform(get("/api/v1/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void meWithValidJwtReturns200() throws Exception {
        User user = new User();
        user.setId(1L);
        user.setEmail("kero@example.com");
        user.setRole(Role.MEMBER);
        String token = jwtService.generateToken(user);

        when(userDetailsService.loadUserByUsername("kero@example.com"))
                .thenReturn(new org.springframework.security.core.userdetails.User(
                        "kero@example.com",
                        "$2a$10$hashed",
                        true,
                        true,
                        true,
                        true,
                        List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
                ));
        when(authService.getCurrentUser("kero@example.com")).thenReturn(sampleAuthResponse(null));

        mockMvc.perform(get("/api/v1/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.email").value("kero@example.com"));
    }

    private AuthResponse sampleAuthResponse(String token) {
        return new AuthResponse(
                token,
                token != null ? "Bearer" : null,
                token != null ? 3600L : 0L,
                1L,
                "WIN-ABC123",
                "Kerollos Samer",
                "kero@example.com",
                "+201001234567",
                Role.MEMBER,
                "en",
                false
        );
    }
}
