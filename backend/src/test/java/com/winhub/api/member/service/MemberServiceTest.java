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
    void deleteMyAccountAnonymizesMember() {
        MemberProfile member = buildMember();
        when(memberRepository.findByEmailIgnoreCase("kero@example.com"))
                .thenReturn(Optional.of(member));

        memberService.deleteMyAccount("kero@example.com");

        verify(memberRepository).save(member);
        assertEquals("Deleted Member", member.getFullName());
        assertFalse(member.isPublic());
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
