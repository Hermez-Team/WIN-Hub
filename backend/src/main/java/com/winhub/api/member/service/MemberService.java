package com.winhub.api.member.service;

import com.winhub.api.auth.entity.User;
import com.winhub.api.auth.repository.UserRepository;
import com.winhub.api.booking.entity.Booking;
import com.winhub.api.booking.repository.BookingRepository;
import com.winhub.api.common.QrCodeUtil;
import com.winhub.api.member.dto.MemberProfileRequest;
import com.winhub.api.member.dto.MemberProfileResponse;
import com.winhub.api.member.dto.SpecialIdCardResponse;
import com.winhub.api.member.entity.MemberProfile;
import com.winhub.api.member.repository.MemberRepository;
import com.winhub.api.payment.entity.Subscription;
import com.winhub.api.payment.repository.SubscriptionRepository;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MemberService {

    private final MemberRepository memberRepository;
    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;
    private final SubscriptionRepository subscriptionRepository;

    public MemberService(MemberRepository memberRepository,
                         UserRepository userRepository,
                         BookingRepository bookingRepository,
                         SubscriptionRepository subscriptionRepository) {
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.bookingRepository = bookingRepository;
        this.subscriptionRepository = subscriptionRepository;
    }

    @Transactional(readOnly = true)
    public MemberProfileResponse getMyProfile(String email) {
        MemberProfile member = findByEmail(email);
        return toProfileResponse(member);
    }

    @Transactional
    public MemberProfileResponse updateMyProfile(String email, MemberProfileRequest request) {
        MemberProfile member = findByEmail(email);

        if (request.getFullName() != null && !request.getFullName().isBlank()) {
            member.setFullName(request.getFullName().trim());
        }
        if (request.getPhone() != null && !request.getPhone().isBlank()) {
            String normalizedPhone = request.getPhone().trim();
            if (memberRepository.existsByPhoneAndIdNot(normalizedPhone, member.getId())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "auth.phone.exists");
            }
            member.setPhone(normalizedPhone);
        }
        if (request.getUniversityOrJob() != null) {
            member.setUniversityOrJob(request.getUniversityOrJob().trim());
        }
        if (request.getProfilePhotoUrl() != null) {
            member.setProfilePhotoUrl(request.getProfilePhotoUrl().trim());
        }
        if (request.getIsPublic() != null) {
            member.setPublic(request.getIsPublic());
        }
        if (request.getLanguage() != null) {
            member.setLanguage(request.getLanguage());
        }

        MemberProfile saved = memberRepository.save(member);
        return toProfileResponse(saved);
    }

    /**
     * NFR-02 (PDPL Law 151/2020): Anonymizes all personal data, invalidates credentials
     * and existing JWTs, cancels upcoming bookings and active subscriptions, and preserves
     * referential integrity for historical financial/payment records.
     */
    @Transactional
    public void deleteMyAccount(String email) {
        User user = userRepository.findByEmailIgnoreCaseOrPhone(email, email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "common.not_found"));

        Instant now = Instant.now();
        List<Booking> upcomingBookings = bookingRepository.findByUserIdOrderByStartTimeDesc(user.getId()).stream()
                .filter(b -> b.getStartTime() != null && b.getStartTime().isAfter(now))
                .filter(b -> "pending".equalsIgnoreCase(b.getStatus())
                        || "pending_payment".equalsIgnoreCase(b.getStatus())
                        || "confirmed".equalsIgnoreCase(b.getStatus()))
                .toList();
        for (Booking booking : upcomingBookings) {
            booking.setStatus("cancelled");
        }
        if (!upcomingBookings.isEmpty()) {
            bookingRepository.saveAll(upcomingBookings);
        }

        List<Subscription> activeSubs = subscriptionRepository.findByUserIdAndStatusIgnoreCase(user.getId(), "active");
        for (Subscription sub : activeSubs) {
            sub.setStatus("cancelled");
        }
        if (!activeSubs.isEmpty()) {
            subscriptionRepository.saveAll(activeSubs);
        }

        String token = UUID.randomUUID().toString().replace("-", "");
        user.setFullName("Deleted Member");
        user.setEmail("deleted-" + user.getId() + "-" + token.substring(0, 8) + "@anonymized.winhub.local");
        user.setPhone(null);
        user.setUniversityOrJob(null);
        user.setProfilePhotoUrl(null);
        user.setBio(null);
        user.setHobbies(null);
        user.setSocialLinks(null);
        user.setPublic(false);
        user.setQrCodeToken("DEL-" + token.substring(0, 12));
        user.setPasswordHash("!DELETED!" + token);
        userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public SpecialIdCardResponse getMySpecialIdCard(String email) {
        MemberProfile member = findByEmail(email);
        String qrPayload = buildQrPayload(member);
        String qrBase64 = QrCodeUtil.generateBase64Png(qrPayload);

        return new SpecialIdCardResponse(
                member.getQrCodeToken(),
                member.isPublic(),
                member.getFullName(),
                member.getUniversityOrJob(),
                null,
                member.getProfilePhotoUrl(),
                null,
                false,
                qrBase64
        );
    }

    @Transactional(readOnly = true)
    public SpecialIdCardResponse getPublicCard(String specialId) {
        MemberProfile member = memberRepository.findByQrCodeToken(specialId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "common.not_found"));

        if (!member.isPublic()) {
            return new SpecialIdCardResponse(
                    member.getQrCodeToken(),
                    false,
                    null,
                    null,
                    null,
                    null,
                    null,
                    false,
                    null
            );
        }

        return new SpecialIdCardResponse(
                member.getQrCodeToken(),
                true,
                member.getFullName(),
                member.getUniversityOrJob(),
                null,
                member.getProfilePhotoUrl(),
                null,
                false,
                null
        );
    }

    private MemberProfile findByEmail(String email) {
        return memberRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "common.not_found"));
    }

    private String buildQrPayload(MemberProfile member) {
        return "{\"token\":\"" + member.getQrCodeToken() + "\"}";
    }

    private MemberProfileResponse toProfileResponse(MemberProfile member) {
        return new MemberProfileResponse(
                member.getId() != null ? member.getId().longValue() : null,
                member.getQrCodeToken(),
                member.getFullName(),
                member.getEmail(),
                member.getPhone(),
                member.getRole(),
                member.getUniversityOrJob(),
                null,
                member.getProfilePhotoUrl(),
                null,
                member.isPublic(),
                false,
                member.isPublic(),
                false,
                false,
                member.getLanguage()
        );
    }
}
