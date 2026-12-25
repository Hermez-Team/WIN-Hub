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

import com.winhub.api.member.dto.MemberProfileRequest;
import com.winhub.api.member.dto.MemberProfileResponse;
import com.winhub.api.member.dto.SpecialIdCardResponse;
import com.winhub.api.member.entity.MemberProfile;
import com.winhub.api.member.repository.MemberRepository;
import java.util.Base64;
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

    private MemberService memberService;

    @BeforeEach
    void setUp() {
        memberService = new MemberService(memberRepository);
    }

    @Test
    void updateMyProfileSuccess() {
        MemberProfile member = buildMember();
        MemberProfileRequest request = new MemberProfileRequest();
        request.setFullName("Kerollos Updated");
        request.setUniversityOrJob("Software Engineer");
        request.setHobbies("Reading, Chess");
        request.setIsPublic(true);
        request.setShowHobbies(true);
        request.setShowPhoto(false);
        request.setShowSocialLinks(false);

        when(memberRepository.findByEmailIgnoreCaseAndDeletedAtIsNull("kero@example.com"))
                .thenReturn(Optional.of(member));
        when(memberRepository.save(any(MemberProfile.class))).thenAnswer(inv -> inv.getArgument(0));

        MemberProfileResponse response = memberService.updateMyProfile("kero@example.com", request);

        assertEquals("Kerollos Updated", response.getFullName());
        assertEquals("Software Engineer", response.getUniversityOrJob());
        assertEquals("Reading, Chess", response.getHobbies());
        assertTrue(response.isPublic());
        assertTrue(response.isShowHobbies());
        assertFalse(response.isShowPhoto());
    }

    @Test
    void updateMyProfileDuplicatePhoneThrowsConflict() {
        MemberProfile member = buildMember();
        MemberProfileRequest request = new MemberProfileRequest();
        request.setPhone("+201099999999");

        when(memberRepository.findByEmailIgnoreCaseAndDeletedAtIsNull("kero@example.com"))
                .thenReturn(Optional.of(member));
        when(memberRepository.existsByPhoneAndIdNot("+201099999999", 1L)).thenReturn(true);

        assertThrows(ResponseStatusException.class,
                () -> memberService.updateMyProfile("kero@example.com", request));
    }

    @Test
    void deleteMyAccountSoftDeletesAndDeactivates() {
        MemberProfile member = buildMember();
        when(memberRepository.findByEmailIgnoreCaseAndDeletedAtIsNull("kero@example.com"))
                .thenReturn(Optional.of(member));

        memberService.deleteMyAccount("kero@example.com");

        assertNotNull(member.getDeletedAt());
        assertFalse(member.isActive());
        assertFalse(member.isPublic());
        verify(memberRepository).save(member);
    }

    @Test
    void getMySpecialIdCardGeneratesValidBase64PngQr() {
        MemberProfile member = buildMember();
        when(memberRepository.findByEmailIgnoreCaseAndDeletedAtIsNull("kero@example.com"))
                .thenReturn(Optional.of(member));

        SpecialIdCardResponse card = memberService.getMySpecialIdCard("kero@example.com");

        assertEquals("WIN-ABC123", card.getSpecialId());
        assertNotNull(card.getQrCodeBase64());
        byte[] decoded = Base64.getDecoder().decode(card.getQrCodeBase64());
        assertTrue(decoded.length > 0);
    }

    @Test
    void getPublicCardRespectsPdplPrivacyFlags() {
        MemberProfile member = buildMember();
        member.setPublic(true);
        member.setShowHobbies(false);
        member.setShowPhoto(false);
        member.setShowSocialLinks(true);

        when(memberRepository.findBySpecialIdAndDeletedAtIsNull("WIN-ABC123"))
                .thenReturn(Optional.of(member));

        SpecialIdCardResponse card = memberService.getPublicCard("WIN-ABC123");

        assertTrue(card.isPublicProfile());
        assertEquals("Kerollos Samer", card.getFullName());
        assertNull(card.getHobbies());
        assertNull(card.getProfilePhotoUrl());
        assertEquals("https://linkedin.com/in/kero", card.getSocialLink());
    }

    @Test
    void getPublicCardWhenPrivateHidesPersonalFields() {
        MemberProfile member = buildMember();
        member.setPublic(false);

        when(memberRepository.findBySpecialIdAndDeletedAtIsNull("WIN-ABC123"))
                .thenReturn(Optional.of(member));

        SpecialIdCardResponse card = memberService.getPublicCard("WIN-ABC123");

        assertFalse(card.isPublicProfile());
        assertNull(card.getFullName());
        assertNull(card.getHobbies());
        assertNull(card.getProfilePhotoUrl());
        assertNull(card.getSocialLink());
    }

    private MemberProfile buildMember() {
        MemberProfile member = new MemberProfile();
        member.setId(1L);
        member.setSpecialId("WIN-ABC123");
        member.setQrCodeToken("qr-uuid-123");
        member.setFullName("Kerollos Samer");
        member.setEmail("kero@example.com");
        member.setPhone("+201001234567");
        member.setRole("MEMBER");
        member.setUniversityOrJob("Cairo University");
        member.setHobbies("Coding");
        member.setProfilePhotoUrl("https://cdn.example.com/p.png");
        member.setSocialLink("https://linkedin.com/in/kero");
        member.setPublic(true);
        member.setShowHobbies(true);
        member.setShowPhoto(true);
        member.setShowSocialLinks(true);
        member.setVerified(true);
        member.setActive(true);
        member.setLanguage("en");
        return member;
    }
}
