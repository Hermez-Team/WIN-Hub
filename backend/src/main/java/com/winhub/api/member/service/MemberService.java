package com.winhub.api.member.service;

import com.winhub.api.common.QrCodeUtil;
import com.winhub.api.member.dto.MemberProfileRequest;
import com.winhub.api.member.dto.MemberProfileResponse;
import com.winhub.api.member.dto.SpecialIdCardResponse;
import com.winhub.api.member.entity.MemberProfile;
import com.winhub.api.member.repository.MemberRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MemberService {

    private final MemberRepository memberRepository;

    public MemberService(MemberRepository memberRepository) {
        this.memberRepository = memberRepository;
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

    @Transactional
    public void deleteMyAccount(String email) {
        MemberProfile member = findByEmail(email);
        long ts = System.currentTimeMillis();
        member.setFullName("Deleted Member");
        member.setEmail("deleted_" + member.getId() + "_" + ts + "@deleted.winhub.local");
        member.setPhone(null);
        member.setUniversityOrJob(null);
        member.setProfilePhotoUrl(null);
        member.setBio(null);
        member.setHobbies(null);
        member.setSocialLinks(null);
        member.setPublic(false);
        member.setQrCodeToken("DELETED-" + member.getId() + "-" + ts);
        memberRepository.save(member);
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
