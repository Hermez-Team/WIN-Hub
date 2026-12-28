package com.winhub.api.auth.controller;

import com.winhub.api.auth.dto.UserProfileDto;
import com.winhub.api.auth.service.AuthService;
import com.winhub.api.security.Role;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Admin-only user directory and role management (RBAC protected).
 */
@RestController
@RequestMapping("/api/v1/admin/users")
@PreAuthorize("hasRole('ADMIN')")
public class AdminUserController {

    private final AuthService authService;

    public AdminUserController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping
    public ResponseEntity<List<UserProfileDto>> listUsers(
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(authService.listUsersForAdmin(search));
    }

    @PatchMapping("/{userId}/role")
    public ResponseEntity<UserProfileDto> updateUserRole(
            Authentication authentication,
            @PathVariable Integer userId,
            @Valid @RequestBody RoleUpdateRequest request) {
        return ResponseEntity.ok(authService.updateUserRole(authentication.getName(), userId, request.role()));
    }

    public record RoleUpdateRequest(@NotNull Role role) {
    }
}
