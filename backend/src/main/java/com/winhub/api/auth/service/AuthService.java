package com.winhub.api.auth.service;

import com.winhub.api.auth.dto.AuthResponse;
import com.winhub.api.auth.dto.LoginRequest;
import com.winhub.api.auth.dto.RegisterRequest;
import com.winhub.api.auth.dto.SocialLinksDto;
import com.winhub.api.auth.dto.UserProfileDto;
import com.winhub.api.auth.dto.UserProfilePatchRequest;
import com.winhub.api.auth.entity.User;
import com.winhub.api.auth.repository.UserRepository;
import com.winhub.api.exception.ConflictException;
import com.winhub.api.exception.ResourceNotFoundException;
import com.winhub.api.security.JwtService;
import com.winhub.api.security.Role;
import java.security.SecureRandom;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final String MEMBER_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int MEMBER_CODE_RANDOM_LENGTH = 6;
    private static final String DEFAULT_SUBSCRIPTION_TIER = "BRONZE";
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
        String normalizedPhone = request.getPhone() != null && !request.getPhone().isBlank()
                ? request.getPhone().trim()
                : null;

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new ConflictException("auth.email.exists");
        }
        if (normalizedPhone != null && userRepository.existsByPhone(normalizedPhone)) {
            throw new ConflictException("auth.phone.exists");
        }

        User user = new User();
        user.setFullName(request.getFullName().trim());
        user.setEmail(normalizedEmail);
        user.setPhone(normalizedPhone);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setRole(Role.MEMBER);
        user.setQrCodeToken(generateUniqueQrCodeToken());
        if (request.getAffiliation() != null && !request.getAffiliation().isBlank()) {
            user.setUniversityOrJob(request.getAffiliation().trim());
        }
        user.setLanguage(resolveLanguage(request.getLanguage()));
        user.setPublic(false);

        User saved = userRepository.save(user);
        String token = jwtService.generateToken(saved);
        return new AuthResponse(token, toUserProfile(saved));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String identifier = request.getIdentifier().trim();
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(identifier, request.getPassword())
        );

        User user = findUserByIdentifier(identifier);
        String token = jwtService.generateToken(user);
        return new AuthResponse(token, toUserProfile(user));
    }

    @Transactional(readOnly = true)
    public UserProfileDto getCurrentUser(String identifier) {
        User user = findUserByIdentifier(identifier);
        return toUserProfile(user);
    }

    @Transactional
    public UserProfileDto updateUserProfile(String authenticatedIdentifier,
                                            Integer targetUserId,
                                            UserProfilePatchRequest request) {
        User actor = findUserByIdentifier(authenticatedIdentifier);

        // Enforce strict resource ownership (prevent IDOR); only self or ADMIN may update.
        boolean isSelf = Objects.equals(actor.getId(), targetUserId);
        if (!isSelf && actor.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Cannot modify another user's profile");
        }

        User target = isSelf
                ? actor
                : userRepository.findById(targetUserId)
                        .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));

        String resolvedName = resolveUpdatedText(target.getFullName(), request.getFullName(), request.getFullNameEn());
        if (resolvedName != null && !resolvedName.isBlank()) {
            target.setFullName(resolvedName);
        }

        if (request.getPhone() != null && !request.getPhone().isBlank()) {
            String normalizedPhone = request.getPhone().trim();
            if (!normalizedPhone.equals(target.getPhone())
                    && userRepository.existsByPhoneAndIdNot(normalizedPhone, target.getId())) {
                throw new ConflictException("auth.phone.exists");
            }
            target.setPhone(normalizedPhone);
        }

        String resolvedAffiliation = resolveUpdatedText(
                target.getUniversityOrJob(), request.getAffiliation(), request.getAffiliationEn());
        if (resolvedAffiliation != null) {
            target.setUniversityOrJob(resolvedAffiliation.isBlank() ? null : resolvedAffiliation);
        }

        User saved = userRepository.save(target);
        return toUserProfile(saved);
    }

    private User findUserByIdentifier(String identifier) {
        return userRepository.findByEmailIgnoreCaseOrPhone(identifier, identifier)
                .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));
    }

    private UserProfileDto toUserProfile(User user) {
        String fullName = user.getFullName() != null ? user.getFullName() : "";
        String affiliation = user.getUniversityOrJob() != null ? user.getUniversityOrJob() : "";
        String phone = user.getPhone() != null ? user.getPhone() : "";

        return new UserProfileDto(
                user.getId() != null ? String.valueOf(user.getId()) : "",
                user.getQrCodeToken(),
                fullName,
                fullName,
                user.getEmail(),
                phone,
                user.getRole() != null ? user.getRole() : Role.MEMBER,
                affiliation,
                affiliation,
                "",
                "",
                user.getProfilePhotoUrl(),
                List.of(),
                new SocialLinksDto(),
                DEFAULT_SUBSCRIPTION_TIER,
                0,
                0,
                ""
        );
    }

    /**
     * Resolves a bilingual frontend patch pair ({@code primary}, {@code english}) against the single
     * stored column so edits made in either Arabic or English UI mode persist cleanly.
     */
    private String resolveUpdatedText(String currentValue, String primary, String english) {
        String current = currentValue != null ? currentValue.trim() : "";
        String primaryTrimmed = primary != null ? primary.trim() : null;
        String englishTrimmed = english != null ? english.trim() : null;

        if (primaryTrimmed != null && !primaryTrimmed.equals(current)) {
            return primaryTrimmed;
        }
        if (englishTrimmed != null && !englishTrimmed.equals(current)) {
            return englishTrimmed;
        }
        return primaryTrimmed != null ? primaryTrimmed : englishTrimmed;
    }

    private String generateUniqueQrCodeToken() {
        String candidate;
        do {
            StringBuilder sb = new StringBuilder("WIN-");
            for (int i = 0; i < MEMBER_CODE_RANDOM_LENGTH; i++) {
                sb.append(MEMBER_CODE_CHARS.charAt(SECURE_RANDOM.nextInt(MEMBER_CODE_CHARS.length())));
            }
            candidate = sb.toString();
        } while (userRepository.existsByQrCodeToken(candidate));
        return candidate;
    }

    private String resolveLanguage(String language) {
        if (language != null && language.equalsIgnoreCase("en")) {
            return "en";
        }
        return "ar";
    }
}
