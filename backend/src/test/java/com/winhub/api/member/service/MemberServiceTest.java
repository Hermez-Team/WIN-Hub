package com.winhub.api.member.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.winhub.api.auth.entity.User;
import com.winhub.api.auth.repository.UserRepository;
import com.winhub.api.booking.entity.Booking;
import com.winhub.api.booking.repository.BookingRepository;
import com.winhub.api.member.dto.MemberProfileRequest;
import com.winhub.api.member.dto.MemberProfileResponse;
import com.winhub.api.member.dto.SpecialIdCardResponse;
import com.winhub.api.member.entity.MemberProfile;
import com.winhub.api.member.repository.MemberRepository;
import com.winhub.api.payment.entity.Subscription;
import com.winhub.api.payment.repository.SubscriptionRepository;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class MemberServiceTest {

    @Mock
    private MemberRepository memberRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private SubscriptionRepository subscriptionRepository;

    private MemberService memberService;

    @BeforeEach
    void setUp() {
        memberService = new MemberService(
                memberRepository,
                userRepository,
                bookingRepository,
                subscriptionRepository
        );
    }

    @Test
    void updateMyProfileSuccess() {
        MemberProfile member = buildMember();
        MemberProfileRequest request = new MemberProfileRequest();
        request.setFullName("Kerollos Updated");
        request.setUniversityOrJob("Software Engineer");
        request.setProfilePhotoUrl("https://cdn.example.com/new.png");
        request.setIsPublic(true);

        when(memberRepository.findByEmailIgnoreCase("kero@example.com"))
                .thenReturn(Optional.of(member));
        when(memberRepository.save(any(MemberProfile.class))).thenAnswer(inv -> inv.getArgument(0));

        MemberProfileResponse response = memberService.updateMyProfile("kero@example.com", request);

        assertEquals("Kerollos Updated", response.getFullName());
        assertEquals("Software Engineer", response.getUniversityOrJob());
        assertEquals("https://cdn.example.com/new.png", response.getProfilePhotoUrl());
        assertTrue(response.isPublic());
    }

    @Test
    void updateMyProfileDuplicatePhoneThrowsConflict() {
        MemberProfile member = buildMember();
        MemberProfileRequest request = new MemberProfileRequest();
        request.setPhone("+201099999999");

        when(memberRepository.findByEmailIgnoreCase("kero@example.com"))
                .thenReturn(Optional.of(member));
        when(memberRepository.existsByPhoneAndIdNot("+201099999999", 1)).thenReturn(true);

        assertThrows(ResponseStatusException.class,
                () -> memberService.updateMyProfile("kero@example.com", request));
    }

    @Test
    void deleteMyAccountAnonymizesPiiAndCancelsUpcomingBookingsAndSubscriptions() {
        User user = new User();
        user.setId(1);
        user.setFullName("Kerollos Samer");
        user.setEmail("kero@example.com");
        user.setPhone("+201001234567");
        user.setUniversityOrJob("Cairo University");
        user.setProfilePhotoUrl("https://cdn.example.com/p.png");
        user.setBio("CS Student");
        user.setHobbies("[\"Coding\"]");
        user.setSocialLinks("{\"github\":\"https://github.com/kero\"}");
        user.setQrCodeToken("WIN-ABC123");
        user.setPublic(true);
        user.setPasswordHash("$2a$10$hash");

        Booking futureBooking = new Booking();
        futureBooking.setId(10);
        futureBooking.setStartTime(Instant.now().plus(Duration.ofDays(1)));
        futureBooking.setStatus("confirmed");

        Subscription activeSub = new Subscription();
        activeSub.setId(5);
        activeSub.setStatus("active");

        when(userRepository.findByEmailIgnoreCaseOrPhone("kero@example.com", "kero@example.com"))
                .thenReturn(Optional.of(user));
        when(bookingRepository.findByUserIdOrderByStartTimeDesc(1))
                .thenReturn(List.of(futureBooking));
        when(subscriptionRepository.findByUserIdAndStatusIgnoreCase(1, "active"))
                .thenReturn(List.of(activeSub));

        memberService.deleteMyAccount("kero@example.com");

        assertEquals("Deleted Member", user.getFullName());
        assertTrue(user.getEmail().endsWith("@anonymized.winhub.local"));
        assertNull(user.getPhone());
        assertNull(user.getUniversityOrJob());
        assertNull(user.getProfilePhotoUrl());
        assertNull(user.getBio());
        assertNull(user.getHobbies());
        assertNull(user.getSocialLinks());
        assertFalse(user.isPublic());
        assertTrue(user.getPasswordHash().startsWith("!DELETED!"));
        assertEquals("cancelled", futureBooking.getStatus());
        assertEquals("cancelled", activeSub.getStatus());
        verify(userRepository).save(user);
    }

    @Test
    void getMySpecialIdCardGeneratesValidBase64PngQr() {
        MemberProfile member = buildMember();
        when(memberRepository.findByEmailIgnoreCase("kero@example.com"))
                .thenReturn(Optional.of(member));

        SpecialIdCardResponse card = memberService.getMySpecialIdCard("kero@example.com");

        assertEquals("WIN-ABC123", card.getSpecialId());
        assertNotNull(card.getQrCodeBase64());
        byte[] decoded = Base64.getDecoder().decode(card.getQrCodeBase64());
        assertTrue(decoded.length > 0);
    }

    @Test
    void getPublicCardReturnsPublicFieldsWhenPublic() {
        MemberProfile member = buildMember();
        member.setPublic(true);

        when(memberRepository.findByQrCodeToken("WIN-ABC123"))
                .thenReturn(Optional.of(member));

        SpecialIdCardResponse card = memberService.getPublicCard("WIN-ABC123");

        assertTrue(card.isPublicProfile());
        assertEquals("Kerollos Samer", card.getFullName());
        assertEquals("Cairo University", card.getUniversityOrJob());
        assertEquals("https://cdn.example.com/p.png", card.getProfilePhotoUrl());
    }

    @Test
    void getPublicCardWhenPrivateHidesPersonalFields() {
        MemberProfile member = buildMember();
        member.setPublic(false);

        when(memberRepository.findByQrCodeToken("WIN-ABC123"))
                .thenReturn(Optional.of(member));

        SpecialIdCardResponse card = memberService.getPublicCard("WIN-ABC123");

        assertFalse(card.isPublicProfile());
        assertNull(card.getFullName());
        assertNull(card.getUniversityOrJob());
        assertNull(card.getProfilePhotoUrl());
    }

    private MemberProfile buildMember() {
        MemberProfile member = new MemberProfile();
        member.setId(1);
        member.setQrCodeToken("WIN-ABC123");
        member.setFullName("Kerollos Samer");
        member.setEmail("kero@example.com");
        member.setPhone("+201001234567");
        member.setRole("member");
        member.setUniversityOrJob("Cairo University");
        member.setProfilePhotoUrl("https://cdn.example.com/p.png");
        member.setPublic(true);
        member.setLanguage("en");
        return member;
    }
}
