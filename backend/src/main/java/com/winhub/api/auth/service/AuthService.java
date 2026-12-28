package com.winhub.api.auth.service;

import com.winhub.api.auth.dto.AuthResponse;
import com.winhub.api.auth.dto.LoginRequest;
import com.winhub.api.auth.dto.RegisterRequest;
import com.winhub.api.auth.dto.SocialLinksDto;
import com.winhub.api.auth.dto.UserProfileDto;
import com.winhub.api.auth.dto.UserProfilePatchRequest;
import com.winhub.api.auth.entity.User;
import com.winhub.api.auth.repository.UserRepository;
import com.winhub.api.booking.repository.BookingRepository;
import com.winhub.api.exception.BadRequestException;
import com.winhub.api.exception.ConflictException;
import com.winhub.api.exception.ResourceNotFoundException;
import com.winhub.api.payment.entity.Subscription;
import com.winhub.api.payment.repository.SubscriptionRepository;
import com.winhub.api.security.JwtService;
import com.winhub.api.security.Role;
import com.winhub.api.space.service.SpaceService;
import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);
    private static final ZoneId HUB_ZONE = ZoneId.of("Africa/Cairo");
    private static final String MEMBER_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int MEMBER_CODE_RANDOM_LENGTH = 6;
    private static final String DEFAULT_SUBSCRIPTION_TIER = "BRONZE";
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final SubscriptionRepository subscriptionRepository;
    private final BookingRepository bookingRepository;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       AuthenticationManager authenticationManager) {
        this(userRepository, passwordEncoder, jwtService, authenticationManager, null, null);
    }

    @Autowired
    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       AuthenticationManager authenticationManager,
                       SubscriptionRepository subscriptionRepository,
                       BookingRepository bookingRepository) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
        this.subscriptionRepository = subscriptionRepository;
        this.bookingRepository = bookingRepository;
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

    @Transactional(readOnly = true)
    public List<UserProfileDto> listUsersForAdmin(String search) {
        List<User> users = (search != null && !search.isBlank())
                ? userRepository.searchUsers(search.trim())
                : userRepository.findAll();
        return users.stream().map(this::toUserProfile).toList();
    }

    @Transactional
    public UserProfileDto updateUserRole(String adminIdentifier, Integer targetUserId, Role newRole) {
        if (newRole == null) {
            throw new BadRequestException("validation.required");
        }
        User actor = findUserByIdentifier(adminIdentifier);
        if (actor.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Admin role required");
        }

        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));

        // Prevent accidental self-demotion and last-admin lockout
        if (Objects.equals(actor.getId(), target.getId()) && newRole != Role.ADMIN) {
            throw new BadRequestException("common.bad_request");
        }
        if (target.getRole() == Role.ADMIN && newRole != Role.ADMIN && userRepository.countByRole(Role.ADMIN) <= 1) {
            throw new ConflictException("common.conflict");
        }

        Role previousRole = target.getRole();
        target.setRole(newRole);
        User saved = userRepository.save(target);

        log.info("AUDIT role change: adminId={} changed userId={} role {} -> {}",
                actor.getId(), saved.getId(), previousRole, newRole);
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

        String tier = DEFAULT_SUBSCRIPTION_TIER;
        int totalHours = 0;
        int remainingHours = 0;
        String validUntil = "";

        if (subscriptionRepository != null && user.getId() != null) {
            Optional<Subscription> activeSubOpt = subscriptionRepository
                    .findFirstByUserIdAndStatusIgnoreCaseOrderByEndDateDesc(user.getId(), "active");
            if (activeSubOpt.isPresent()) {
                Subscription sub = activeSubOpt.get();
                if (sub.getEndDate() == null || !sub.getEndDate().isBefore(LocalDate.now(HUB_ZONE))) {
                    if (sub.getPlan() != null) {
                        tier = sub.getPlan().getPlanName() != null
                                ? sub.getPlan().getPlanName().trim().toUpperCase(Locale.ROOT)
                                : DEFAULT_SUBSCRIPTION_TIER;
                        totalHours = sub.getPlan().getIncludedSeatHours() != null
                                ? sub.getPlan().getIncludedSeatHours()
                                : 0;
                    }
                    validUntil = sub.getEndDate() != null ? sub.getEndDate().toString() : "";
                    remainingHours = computeRemainingSeatHours(user.getId(), sub, totalHours);
                }
            }
        }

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
                tier,
                totalHours,
                remainingHours,
                validUntil
        );
    }

    private int computeRemainingSeatHours(Integer userId, Subscription sub, int totalIncluded) {
        if (bookingRepository == null || totalIncluded <= 0 || sub.getStartDate() == null || sub.getEndDate() == null) {
            return totalIncluded;
        }
        Instant periodStart = sub.getStartDate().atStartOfDay(HUB_ZONE).toInstant();
        Instant periodEnd = sub.getEndDate().plusDays(1).atStartOfDay(HUB_ZONE).toInstant();

        int usedHours = bookingRepository.findByUserIdOrderByStartTimeDesc(userId).stream()
                .filter(b -> !"cancelled".equalsIgnoreCase(b.getStatus()))
                .filter(b -> b.getSpace() != null
                        && "SHARED_SEAT".equals(SpaceService.normalizeSpaceType(b.getSpace().getSpaceType())))
                .filter(b -> !b.getStartTime().isBefore(periodStart) && b.getStartTime().isBefore(periodEnd))
                .filter(b -> b.getTotalPrice() != null && b.getTotalPrice().compareTo(BigDecimal.ZERO) == 0)
                .mapToInt(b -> (int) Math.max(1, Duration.between(b.getStartTime(), b.getEndTime()).toHours()))
                .sum();
        return Math.max(0, totalIncluded - usedHours);
    }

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
