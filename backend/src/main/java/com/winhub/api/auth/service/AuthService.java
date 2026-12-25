package com.winhub.api.auth.service;

import com.winhub.api.auth.dto.AuthResponse;
import com.winhub.api.auth.dto.LoginRequest;
import com.winhub.api.auth.dto.RegisterRequest;
import com.winhub.api.auth.entity.User;
import com.winhub.api.auth.repository.UserRepository;
import com.winhub.api.exception.ConflictException;
import com.winhub.api.exception.ResourceNotFoundException;
import com.winhub.api.security.JwtService;
import com.winhub.api.security.Role;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final String SPECIAL_ID_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int SPECIAL_ID_RANDOM_LENGTH = 6;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       AuthenticationManager authenticationManager) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase(Locale.ROOT);
        String normalizedPhone = request.getPhone().trim();

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new ConflictException("auth.email.exists");
        }
        if (userRepository.existsByPhone(normalizedPhone)) {
            throw new ConflictException("auth.phone.exists");
        }

        User user = new User();
        user.setFullName(request.getFullName().trim());
        user.setEmail(normalizedEmail);
        user.setPhone(normalizedPhone);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setRole(Role.MEMBER);
        user.setSpecialId(generateUniqueSpecialId());
        user.setQrCodeToken(UUID.randomUUID().toString());
        user.setLanguage(resolveLanguage(request.getLanguage()));
        user.setConsentAt(Instant.now());
        user.setActive(true);
        user.setVerified(false);

        User saved = userRepository.save(user);
        String token = jwtService.generateToken(saved);
        return toAuthResponse(saved, token);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String identifier = request.getIdentifier().trim();
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(identifier, request.getPassword())
        );

        User user = userRepository.findByEmailIgnoreCaseOrPhone(identifier, identifier)
                .filter(u -> u.getDeletedAt() == null && u.isActive())
                .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));

        String token = jwtService.generateToken(user);
        return toAuthResponse(user, token);
    }

    @Transactional(readOnly = true)
    public AuthResponse getCurrentUser(String identifier) {
        User user = userRepository.findByEmailIgnoreCaseOrPhone(identifier, identifier)
                .filter(u -> u.getDeletedAt() == null && u.isActive())
                .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));

        return toAuthResponse(user, null);
    }

    private AuthResponse toAuthResponse(User user, String token) {
        return new AuthResponse(
                token,
                token != null ? "Bearer" : null,
                token != null ? jwtService.getExpirationMinutes() * 60L : 0L,
                user.getId(),
                user.getSpecialId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                user.getLanguage(),
                user.isVerified()
        );
    }

    private String generateUniqueSpecialId() {
        String candidate;
        do {
            StringBuilder sb = new StringBuilder("WIN-");
            for (int i = 0; i < SPECIAL_ID_RANDOM_LENGTH; i++) {
                sb.append(SPECIAL_ID_CHARS.charAt(SECURE_RANDOM.nextInt(SPECIAL_ID_CHARS.length())));
            }
            candidate = sb.toString();
        } while (userRepository.existsBySpecialId(candidate));
        return candidate;
    }

    private String resolveLanguage(String language) {
        if (language != null && language.equalsIgnoreCase("en")) {
            return "en";
        }
        return "ar";
    }
}
