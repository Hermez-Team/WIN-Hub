package com.winhub.api.member.service;

import com.winhub.api.common.QrCodeUtil;
import com.winhub.api.member.dto.MemberProfileRequest;
import com.winhub.api.member.dto.MemberProfileResponse;
import com.winhub.api.member.dto.SpecialIdCardResponse;
import com.winhub.api.member.entity.MemberProfile;
import com.winhub.api.member.repository.MemberRepository;
import java.time.Instant;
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
        MemberProfile member = findActiveByEmail(email);
        return toProfileResponse(member);
    }

    @Transactional
    public MemberProfileResponse updateMyProfile(String email, MemberProfileRequest request) {
        MemberProfile member = findActiveByEmail(email);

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
        if (request.getHobbies() != null) {
            member.setHobbies(request.getHobbies().trim());
        }
        if (request.getProfilePhotoUrl() != null) {
            member.setProfilePhotoUrl(request.getProfilePhotoUrl().trim());
        }
        if (request.getSocialLink() != null) {
            member.setSocialLink(request.getSocialLink().trim());
        }
        if (request.getIsPublic() != null) {
            member.setPublic(request.getIsPublic());
        }
        if (request.getShowHobbies() != null) {
            member.setShowHobbies(request.getShowHobbies());
        }
        if (request.getShowPhoto() != null) {
            member.setShowPhoto(request.getShowPhoto());
        }
        if (request.getShowSocialLinks() != null) {
            member.setShowSocialLinks(request.getShowSocialLinks());
        }
        if (request.getLanguage() != null) {
            member.setLanguage(request.getLanguage());
        }
        member.setUpdatedAt(Instant.now());

        MemberProfile saved = memberRepository.save(member);
        return toProfileResponse(saved);
    }

    @Transactional
    public void deleteMyAccount(String email) {
        MemberProfile member = findActiveByEmail(email);
        Instant now = Instant.now();
        member.setDeletedAt(now);
        member.setActive(false);
        member.setPublic(false);
        member.setUpdatedAt(now);
        memberRepository.save(member);
    }

    @Transactional(readOnly = true)
    public SpecialIdCardResponse getMySpecialIdCard(String email) {
        MemberProfile member = findActiveByEmail(email);
        String qrPayload = buildQrPayload(member);
        String qrBase64 = QrCodeUtil.generateBase64Png(qrPayload);

        return new SpecialIdCardResponse(
                member.getSpecialId(),
                member.isPublic(),
                member.getFullName(),
                member.getUniversityOrJob(),
                member.getHobbies(),
                member.getProfilePhotoUrl(),
                member.getSocialLink(),
                member.isVerified(),
                qrBase64
        );
    }

    @Transactional(readOnly = true)
    public SpecialIdCardResponse getPublicCard(String specialId) {
        MemberProfile member = memberRepository.findBySpecialIdAndDeletedAtIsNull(specialId)
                .filter(MemberProfile::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "common.not_found"));

        if (!member.isPublic()) {
            return new SpecialIdCardResponse(
                    member.getSpecialId(),
                    false,
                    null,
                    null,
                    null,
                    null,
                    null,
                    member.isVerified(),
                    null
            );
        }

        return new SpecialIdCardResponse(
                member.getSpecialId(),
                true,
                member.getFullName(),
                member.getUniversityOrJob(),
                member.isShowHobbies() ? member.getHobbies() : null,
                member.isShowPhoto() ? member.getProfilePhotoUrl() : null,
                member.isShowSocialLinks() ? member.getSocialLink() : null,
                member.isVerified(),
                null
        );
    }

    private MemberProfile findActiveByEmail(String email) {
        return memberRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(email)
                .filter(MemberProfile::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "common.not_found"));
    }

    private String buildQrPayload(MemberProfile member) {
        StringBuilder sb = new StringBuilder();
        sb.append("{\"specialId\":\"").append(member.getSpecialId()).append("\"");
        sb.append(",\"token\":\"").append(member.getQrCodeToken()).append("\"");
        if (member.isPublic() && member.isShowSocialLinks() && member.getSocialLink() != null
                && !member.getSocialLink().isBlank()) {
            sb.append(",\"socialLink\":\"").append(member.getSocialLink()).append("\"");
        }
        sb.append("}");
        return sb.toString();
    }

    private MemberProfileResponse toProfileResponse(MemberProfile member) {
        return new MemberProfileResponse(
                member.getId(),
                member.getSpecialId(),
                member.getFullName(),
                member.getEmail(),
                member.getPhone(),
                member.getRole(),
                member.getUniversityOrJob(),
                member.getHobbies(),
                member.getProfilePhotoUrl(),
                member.getSocialLink(),
                member.isPublic(),
                member.isShowHobbies(),
                member.isShowPhoto(),
                member.isShowSocialLinks(),
                member.isVerified(),
                member.getLanguage()
        );
    }
}
