package com.winhub.api.auth.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.winhub.api.auth.dto.AuthResponse;
import com.winhub.api.auth.dto.LoginRequest;
import com.winhub.api.auth.dto.RegisterRequest;
import com.winhub.api.auth.entity.User;
import com.winhub.api.auth.repository.UserRepository;
import com.winhub.api.exception.ConflictException;
import com.winhub.api.security.JwtService;
import com.winhub.api.security.Role;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @Mock
    private AuthenticationManager authenticationManager;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(userRepository, passwordEncoder, jwtService, authenticationManager);
    }

    @Test
    void registerSuccess() {
        RegisterRequest request = new RegisterRequest(
                "Kerollos Samer",
                "kero@example.com",
                "+201001234567",
                "StrongPass123",
                "en",
                true
        );

        when(userRepository.existsByEmail("kero@example.com")).thenReturn(false);
        when(userRepository.existsByPhone("+201001234567")).thenReturn(false);
        when(userRepository.existsBySpecialId(anyString())).thenReturn(false);
        when(passwordEncoder.encode("StrongPass123")).thenReturn("$2a$10$hashed");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            saved.setId(1L);
            return saved;
        });
        when(jwtService.generateToken(any(User.class))).thenReturn("jwt-token");
        when(jwtService.getExpirationMinutes()).thenReturn(60L);

        AuthResponse response = authService.register(request);

        assertNotNull(response);
        assertEquals("jwt-token", response.getAccessToken());
        assertEquals("Bearer", response.getTokenType());
        assertEquals(3600L, response.getExpiresInSeconds());
        assertEquals(1L, response.getUserId());
        assertTrue(response.getSpecialId().startsWith("WIN-"));
        assertEquals(Role.MEMBER, response.getRole());
        assertEquals("en", response.getLanguage());
        verify(userRepository).save(any(User.class));
    }

    @Test
    void registerDuplicateEmailThrowsConflict() {
        RegisterRequest request = new RegisterRequest(
                "Kerollos Samer",
                "kero@example.com",
                "+201001234567",
                "StrongPass123",
                "ar",
                true
        );
        when(userRepository.existsByEmail("kero@example.com")).thenReturn(true);

        ConflictException ex = assertThrows(ConflictException.class, () -> authService.register(request));
        assertEquals("auth.email.exists", ex.getMessageKey());
    }

    @Test
    void registerDuplicatePhoneThrowsConflict() {
        RegisterRequest request = new RegisterRequest(
                "Kerollos Samer",
                "kero@example.com",
                "+201001234567",
                "StrongPass123",
                "ar",
                true
        );
        when(userRepository.existsByEmail("kero@example.com")).thenReturn(false);
        when(userRepository.existsByPhone("+201001234567")).thenReturn(true);

        ConflictException ex = assertThrows(ConflictException.class, () -> authService.register(request));
        assertEquals("auth.phone.exists", ex.getMessageKey());
    }

    @Test
    void loginWithEmailOrPhoneSuccess() {
        User user = buildActiveUser();
        LoginRequest request = new LoginRequest("+201001234567", "StrongPass123");

        when(userRepository.findByEmailIgnoreCaseOrPhone("+201001234567", "+201001234567"))
                .thenReturn(Optional.of(user));
        when(jwtService.generateToken(user)).thenReturn("jwt-token");
        when(jwtService.getExpirationMinutes()).thenReturn(60L);

        AuthResponse response = authService.login(request);

        verify(authenticationManager).authenticate(any(UsernamePasswordAuthenticationToken.class));
        assertEquals("jwt-token", response.getAccessToken());
        assertEquals("kero@example.com", response.getEmail());
    }

    @Test
    void loginInvalidCredentialsThrowsBadCredentials() {
        LoginRequest request = new LoginRequest("kero@example.com", "wrong");
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenThrow(new BadCredentialsException("Bad credentials"));

        assertThrows(BadCredentialsException.class, () -> authService.login(request));
    }

    @Test
    void getCurrentUserSuccess() {
        User user = buildActiveUser();
        when(userRepository.findByEmailIgnoreCaseOrPhone("kero@example.com", "kero@example.com"))
                .thenReturn(Optional.of(user));

        AuthResponse response = authService.getCurrentUser("kero@example.com");

        assertNull(response.getAccessToken());
        assertEquals("kero@example.com", response.getEmail());
        assertEquals("WIN-ABC123", response.getSpecialId());
    }

    private User buildActiveUser() {
        User user = new User();
        user.setId(1L);
        user.setSpecialId("WIN-ABC123");
        user.setQrCodeToken("qr-uuid");
        user.setFullName("Kerollos Samer");
        user.setEmail("kero@example.com");
        user.setPhone("+201001234567");
        user.setPasswordHash("$2a$10$hashed");
        user.setRole(Role.MEMBER);
        user.setLanguage("en");
        user.setActive(true);
        user.setVerified(false);
        return user;
    }
}
