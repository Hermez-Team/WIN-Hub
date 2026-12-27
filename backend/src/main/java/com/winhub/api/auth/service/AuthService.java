package com.winhub.api.auth.service;

import com.winhub.api.auth.dto.AuthResponse;
import com.winhub.api.auth.dto.LoginRequest;
import com.winhub.api.auth.dto.RegisterRequest;
import com.winhub.api.auth.dto.SocialLinksDto;
import com.winhub.api.auth.dto.UserProfileDto;
import com.winhub.api.auth.dto.UserProfilePatchRequest;
import com.winhub.api.auth.entity.User;
import com.winhub.api.auth.repository.UserRepository;
import com.winhub.api.exception.BadRequestException;
import com.winhub.api.exception.ConflictException;
import com.winhub.api.exception.ResourceNotFoundException;
import com.winhub.api.security.JwtService;
import com.winhub.api.security.Role;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.UUID;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final String SPECIAL_ID_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int SPECIAL_ID_RANDOM_LENGTH = 6;
    private static final int MAX_HOBBIES_STORAGE_LENGTH = 500;
    private static final int MAX_SOCIAL_STORAGE_LENGTH = 500;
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
        if (request.getAffiliation() != null && !request.getAffiliation().isBlank()) {
            user.setJob(request.getAffiliation().trim());
        }
        user.setLanguage(resolveLanguage(request.getLanguage()));
        user.setConsentAt(Instant.now());
        user.setActive(true);
        user.setVerified(false);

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

        User user = findActiveUserByIdentifier(identifier);
        String token = jwtService.generateToken(user);
        return new AuthResponse(token, toUserProfile(user));
    }

    @Transactional(readOnly = true)
    public UserProfileDto getCurrentUser(String identifier) {
        User user = findActiveUserByIdentifier(identifier);
        return toUserProfile(user);
    }

    @Transactional
    public UserProfileDto updateUserProfile(String authenticatedIdentifier,
                                            Long targetUserId,
                                            UserProfilePatchRequest request) {
        User actor = findActiveUserByIdentifier(authenticatedIdentifier);

        // Enforce strict resource ownership (prevent IDOR); only self or ADMIN may update.
        boolean isSelf = Objects.equals(actor.getId(), targetUserId);
        if (!isSelf && actor.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Cannot modify another user's profile");
        }

        User target = isSelf
                ? actor
                : userRepository.findById(targetUserId)
                        .filter(u -> u.getDeletedAt() == null && u.isActive())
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
                target.getJob(), request.getAffiliation(), request.getAffiliationEn());
        if (resolvedAffiliation != null) {
            target.setJob(resolvedAffiliation.isBlank() ? null : resolvedAffiliation);
        }

        if (request.getHobbies() != null) {
            String joinedHobbies = request.getHobbies().stream()
                    .filter(Objects::nonNull)
                    .map(String::trim)
                    .filter(h -> !h.isEmpty())
                    .distinct()
                    .reduce((a, b) -> a + ", " + b)
                    .orElse(null);
            if (joinedHobbies != null && joinedHobbies.length() > MAX_HOBBIES_STORAGE_LENGTH) {
                throw new BadRequestException("common.bad_request");
            }
            target.setHobbies(joinedHobbies);
        }

        if (request.getSocialLinks() != null) {
            String serializedSocial = request.getSocialLinks().toStorageString();
            if (serializedSocial != null && serializedSocial.length() > MAX_SOCIAL_STORAGE_LENGTH) {
                throw new BadRequestException("common.bad_request");
            }
            target.setSocialLink(serializedSocial);
        }

        User saved = userRepository.save(target);
        return toUserProfile(saved);
    }

    private User findActiveUserByIdentifier(String identifier) {
        return userRepository.findByEmailIgnoreCaseOrPhone(identifier, identifier)
                .filter(u -> u.getDeletedAt() == null && u.isActive())
                .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));
    }

    private UserProfileDto toUserProfile(User user) {
        String fullName = user.getFullName() != null ? user.getFullName() : "";
        String affiliation = user.getJob() != null ? user.getJob() : "";
        List<String> hobbies = parseHobbies(user.getHobbies());
        SocialLinksDto socialLinks = SocialLinksDto.fromStorageString(user.getSocialLink());

        return new UserProfileDto(
                user.getId() != null ? String.valueOf(user.getId()) : "",
                user.getSpecialId(),
                fullName,
                fullName,
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                affiliation,
                affiliation,
                "",
                "",
                user.getPictureUrl(),
                hobbies,
                socialLinks,
                DEFAULT_SUBSCRIPTION_TIER,
                0,
                0,
                ""
        );
    }

    private List<String> parseHobbies(String rawHobbies) {
        if (rawHobbies == null || rawHobbies.isBlank()) {
            return List.of();
        }
        return Arrays.stream(rawHobbies.split(","))
                .map(String::trim)
                .filter(h -> !h.isEmpty())
                .toList();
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
