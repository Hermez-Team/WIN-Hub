package com.winhub.api.auth.controller;

import com.winhub.api.auth.dto.UserProfileDto;
import com.winhub.api.auth.dto.UserProfilePatchRequest;
import com.winhub.api.auth.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final AuthService authService;

    public UserController(AuthService authService) {
        this.authService = authService;
    }

    @PatchMapping("/{userId}")
    public ResponseEntity<UserProfileDto> updateUserProfile(
            Authentication authentication,
            @PathVariable Integer userId,
            @Valid @RequestBody UserProfilePatchRequest request) {
        UserProfileDto updated = authService.updateUserProfile(authentication.getName(), userId, request);
        return ResponseEntity.ok(updated);
    }
}
