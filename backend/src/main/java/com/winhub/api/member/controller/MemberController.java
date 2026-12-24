package com.winhub.api.member.controller;

import com.winhub.api.member.dto.MemberProfileRequest;
import com.winhub.api.member.dto.MemberProfileResponse;
import com.winhub.api.member.dto.SpecialIdCardResponse;
import com.winhub.api.member.service.MemberService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/members")
public class MemberController {

    private final MemberService memberService;

    public MemberController(MemberService memberService) {
        this.memberService = memberService;
    }

    @GetMapping("/me")
    public ResponseEntity<MemberProfileResponse> getMyProfile(Authentication authentication) {
        return ResponseEntity.ok(memberService.getMyProfile(authentication.getName()));
    }

    @PutMapping("/me")
    public ResponseEntity<MemberProfileResponse> updateMyProfile(
            Authentication authentication,
            @Valid @RequestBody MemberProfileRequest request) {
        return ResponseEntity.ok(memberService.updateMyProfile(authentication.getName(), request));
    }

    @DeleteMapping("/me")
    public ResponseEntity<Void> deleteMyAccount(Authentication authentication) {
        memberService.deleteMyAccount(authentication.getName());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me/special-id")
    public ResponseEntity<SpecialIdCardResponse> getMySpecialIdCard(Authentication authentication) {
        return ResponseEntity.ok(memberService.getMySpecialIdCard(authentication.getName()));
    }

    @GetMapping("/card/{specialId}")
    public ResponseEntity<SpecialIdCardResponse> getPublicCard(@PathVariable String specialId) {
        return ResponseEntity.ok(memberService.getPublicCard(specialId));
    }
}
