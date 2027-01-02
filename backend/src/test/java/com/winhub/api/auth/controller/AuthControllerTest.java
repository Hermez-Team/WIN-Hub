package com.winhub.api.auth.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.winhub.api.auth.dto.AuthResponse;
import com.winhub.api.auth.dto.SocialLinksDto;
import com.winhub.api.auth.dto.UserProfileDto;
import com.winhub.api.auth.entity.User;
import com.winhub.api.auth.service.AuthService;
import com.winhub.api.booking.service.BookingService;
import com.winhub.api.config.CorsConfig;
import com.winhub.api.config.LocalizationConfig;
import com.winhub.api.config.SecurityConfig;
import com.winhub.api.exception.GlobalExceptionHandler;
import com.winhub.api.payment.service.SubscriptionService;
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
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest({AuthController.class, UserController.class, AdminUserController.class})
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
    private BookingService bookingService;

    @MockitoBean
    private SubscriptionService subscriptionService;

    @MockitoBean
    private CustomUserDetailsService userDetailsService;

    @Test
    void registerFrontendPayloadWithoutPdplConsentReturns201() throws Exception {
        AuthResponse response = sampleAuthResponse("jwt-token");
        when(authService.register(any())).thenReturn(response);

        String body = """
                {
                  "fullName": "Kerollos Samer",
                  "email": "kero@example.com",
                  "phone": "01001234567",
                  "affiliation": "Sadat City University",
                  "password": "StrongPass123!"
                }
                """;

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en")
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").value("jwt-token"))
                .andExpect(jsonPath("$.user.userId").value("1"))
                .andExpect(jsonPath("$.user.memberCode").value("WIN-ABC123"))
                .andExpect(jsonPath("$.user.fullName").value("Kerollos Samer"))
                .andExpect(jsonPath("$.user.role").value("MEMBER"));
    }

    @Test
    void registerWithExplicitFalsePdplConsentReturns400() throws Exception {
        String body = """
                {
                  "fullName": "Kerollos Samer",
                  "email": "kero@example.com",
                  "phone": "01001234567",
                  "password": "StrongPass123!",
                  "pdplConsent": false
                }
                """;

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest());
    }

    @Test
    void registerRejectsPasswordWithoutSymbolOrNumberWith400() throws Exception {
        String missingSymbol = """
                {
                  "fullName": "Kerollos Samer",
                  "email": "kero@example.com",
                  "phone": "01001234567",
                  "password": "StrongPass123"
                }
                """;
        String missingNumber = """
                {
                  "fullName": "Kerollos Samer",
                  "email": "kero@example.com",
                  "phone": "01001234567",
                  "password": "StrongPass!!!"
                }
                """;

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(missingSymbol))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(missingNumber))
                .andExpect(status().isBadRequest());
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
                .andExpect(jsonPath("$.token").value("jwt-token"))
                .andExpect(jsonPath("$.user.email").value("kero@example.com"));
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
        String token = stubAuthenticatedMember();
        when(authService.getCurrentUser("kero@example.com")).thenReturn(sampleUserProfile());

        mockMvc.perform(get("/api/v1/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value("1"))
                .andExpect(jsonPath("$.memberCode").value("WIN-ABC123"))
                .andExpect(jsonPath("$.email").value("kero@example.com"));
    }

    @Test
    void logoutWithValidJwtReturns204() throws Exception {
        String token = stubAuthenticatedMember();

        mockMvc.perform(post("/api/v1/auth/logout")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isNoContent());
    }

    @Test
    void patchOwnUserProfileReturns200() throws Exception {
        String token = stubAuthenticatedMember();
        when(authService.updateUserProfile(eq("kero@example.com"), eq(1), any()))
                .thenReturn(sampleUserProfile());

        String body = """
                {
                  "fullName": "Kerollos Samer",
                  "fullNameEn": "Kerollos Samer",
                  "phone": "+201001234567",
                  "affiliation": "Sadat City University",
                  "hobbies": ["Coding", "UI/UX"],
                  "socialLinks": {
                    "linkedin": "https://linkedin.com/in/kero",
                    "github": "https://github.com/kero"
                  }
                }
                """;

        mockMvc.perform(patch("/api/v1/users/1")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value("1"))
                .andExpect(jsonPath("$.memberCode").value("WIN-ABC123"));
    }

    @Test
    void patchAnotherUsersProfileReturns403() throws Exception {
        String token = stubAuthenticatedMember();
        when(authService.updateUserProfile(eq("kero@example.com"), eq(2), any()))
                .thenThrow(new AccessDeniedException("Cannot modify another user's profile"));

        mockMvc.perform(patch("/api/v1/users/2")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Attacker\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void patchUserProfileRejectsJavascriptSocialUrlWith400() throws Exception {
        String token = stubAuthenticatedMember();

        String body = """
                {
                  "socialLinks": {
                    "linkedin": "javascript:alert(1)"
                  }
                }
                """;

        mockMvc.perform(patch("/api/v1/users/1")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest());
    }

    @Test
    void patchUserProfileWithoutTokenReturns401() throws Exception {
        mockMvc.perform(patch("/api/v1/users/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Anon\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void adminRoleUpdateForbiddenForMember() throws Exception {
        String memberToken = stubAuthenticatedMember();

        mockMvc.perform(patch("/api/v1/admin/users/2/role")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"ADMIN\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminRoleUpdateAllowedForAdmin() throws Exception {
        User admin = new User();
        admin.setId(99);
        admin.setEmail("admin@winhub.com");
        admin.setRole(Role.ADMIN);
        String adminToken = jwtService.generateToken(admin);

        when(userDetailsService.loadUserByUsername("admin@winhub.com"))
                .thenReturn(new org.springframework.security.core.userdetails.User(
                        "admin@winhub.com", "$2a$10$hashed",
                        true, true, true, true,
                        List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))
                ));
        when(authService.updateUserRole("admin@winhub.com", 1, Role.STAFF))
                .thenReturn(sampleUserProfile());

        mockMvc.perform(patch("/api/v1/admin/users/1/role")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"STAFF\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value("1"));
    }

    private String stubAuthenticatedMember() {
        User user = new User();
        user.setId(1);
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
        return token;
    }

    private AuthResponse sampleAuthResponse(String token) {
        return new AuthResponse(token, sampleUserProfile());
    }

    private UserProfileDto sampleUserProfile() {
        return new UserProfileDto(
                "1",
                "WIN-ABC123",
                "Kerollos Samer",
                "Kerollos Samer",
                "kero@example.com",
                "+201001234567",
                Role.MEMBER,
                "Sadat City University",
                "Sadat City University",
                "",
                "",
                null,
                List.of("Coding"),
                new SocialLinksDto("https://linkedin.com/in/kero", null, null),
                "BRONZE",
                0,
                0,
                ""
        );
    }
}
