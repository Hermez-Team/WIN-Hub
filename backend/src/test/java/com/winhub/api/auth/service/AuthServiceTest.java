package com.winhub.api.auth.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.winhub.api.auth.dto.AuthResponse;
import com.winhub.api.auth.dto.LoginRequest;
import com.winhub.api.auth.dto.RegisterRequest;
import com.winhub.api.auth.dto.SocialLinksDto;
import com.winhub.api.auth.dto.UserProfileDto;
import com.winhub.api.auth.dto.UserProfilePatchRequest;
import com.winhub.api.auth.entity.User;
import com.winhub.api.auth.repository.UserRepository;
import com.winhub.api.exception.ConflictException;
import com.winhub.api.security.JwtService;
import com.winhub.api.security.Role;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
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
        request.setAffiliation("Sadat City University");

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

        AuthResponse response = authService.register(request);

        assertNotNull(response);
        assertEquals("jwt-token", response.getToken());
        assertNotNull(response.getUser());
        assertEquals("1", response.getUser().getUserId());
        assertTrue(response.getUser().getMemberCode().startsWith("WIN-"));
        assertEquals("Kerollos Samer", response.getUser().getFullName());
        assertEquals("Kerollos Samer", response.getUser().getFullNameEn());
        assertEquals("Sadat City University", response.getUser().getAffiliation());
        assertEquals(Role.MEMBER, response.getUser().getRole());
        assertNotNull(response.getUser().getHobbies());
        assertNotNull(response.getUser().getSocialLinks());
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

        AuthResponse response = authService.login(request);

        verify(authenticationManager).authenticate(any(UsernamePasswordAuthenticationToken.class));
        assertEquals("jwt-token", response.getToken());
        assertEquals("kero@example.com", response.getUser().getEmail());
        assertEquals("WIN-ABC123", response.getUser().getMemberCode());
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

        UserProfileDto profile = authService.getCurrentUser("kero@example.com");

        assertEquals("1", profile.getUserId());
        assertEquals("kero@example.com", profile.getEmail());
        assertEquals("WIN-ABC123", profile.getMemberCode());
        assertEquals("BRONZE", profile.getSubscriptionTier());
    }

    @Test
    void updateOwnProfileSuccess() {
        User user = buildActiveUser();
        UserProfilePatchRequest patch = new UserProfilePatchRequest();
        patch.setFullName("Kerollos Updated");
        patch.setPhone("+201099999999");
        patch.setAffiliation("Software Engineer");
        patch.setHobbies(List.of("Coding", "UI/UX"));
        patch.setSocialLinks(new SocialLinksDto("https://linkedin.com/in/kero", "https://github.com/kero", null));

        when(userRepository.findByEmailIgnoreCaseOrPhone("kero@example.com", "kero@example.com"))
                .thenReturn(Optional.of(user));
        when(userRepository.existsByPhoneAndIdNot("+201099999999", 1L)).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        UserProfileDto updated = authService.updateUserProfile("kero@example.com", 1L, patch);

        assertEquals("Kerollos Updated", updated.getFullName());
        assertEquals("+201099999999", updated.getPhone());
        assertEquals("Software Engineer", updated.getAffiliation());
        assertEquals(List.of("Coding", "UI/UX"), updated.getHobbies());
        assertEquals("https://linkedin.com/in/kero", updated.getSocialLinks().getLinkedin());
        assertEquals("https://github.com/kero", updated.getSocialLinks().getGithub());
    }

    @Test
    void updateAnotherUsersProfileThrowsAccessDenied() {
        User user = buildActiveUser();
        UserProfilePatchRequest patch = new UserProfilePatchRequest();
        patch.setFullName("Hijacked");

        when(userRepository.findByEmailIgnoreCaseOrPhone("kero@example.com", "kero@example.com"))
                .thenReturn(Optional.of(user));

        assertThrows(AccessDeniedException.class,
                () -> authService.updateUserProfile("kero@example.com", 999L, patch));
    }

    @Test
    void updateOwnProfileDuplicatePhoneThrowsConflict() {
        User user = buildActiveUser();
        UserProfilePatchRequest patch = new UserProfilePatchRequest();
        patch.setPhone("+201088888888");

        when(userRepository.findByEmailIgnoreCaseOrPhone("kero@example.com", "kero@example.com"))
                .thenReturn(Optional.of(user));
        when(userRepository.existsByPhoneAndIdNot("+201088888888", 1L)).thenReturn(true);

        ConflictException ex = assertThrows(ConflictException.class,
                () -> authService.updateUserProfile("kero@example.com", 1L, patch));
        assertEquals("auth.phone.exists", ex.getMessageKey());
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
