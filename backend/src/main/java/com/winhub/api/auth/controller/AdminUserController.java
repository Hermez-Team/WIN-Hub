package com.winhub.api.auth.controller;

import com.winhub.api.auth.dto.UserProfileDto;
import com.winhub.api.auth.service.AuthService;
import com.winhub.api.security.Role;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Admin-only user directory, staff provisioning, role management, and granular permissions (RBAC protected).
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

    @PostMapping
    public ResponseEntity<UserProfileDto> createUser(
            Authentication authentication,
            @Valid @RequestBody CreateUserRequest request) {
        UserProfileDto created = authService.createUserByAdmin(
                authentication.getName(),
                request.fullName(),
                request.email(),
                request.phone(),
                request.password(),
                request.role(),
                request.staffPermissions()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PatchMapping("/{userId}/role")
    public ResponseEntity<UserProfileDto> updateUserRole(
            Authentication authentication,
            @PathVariable Integer userId,
            @Valid @RequestBody RoleUpdateRequest request) {
        return ResponseEntity.ok(authService.updateUserRole(authentication.getName(), userId, request.role()));
    }

    @PatchMapping("/{userId}/permissions")
    public ResponseEntity<UserProfileDto> updateUserPermissions(
            Authentication authentication,
            @PathVariable Integer userId,
            @Valid @RequestBody PermissionsUpdateRequest request) {
        return ResponseEntity.ok(authService.updateStaffPermissions(
                authentication.getName(), userId, request.staffPermissions()));
    }

    public record RoleUpdateRequest(@NotNull Role role) {
    }

    public record PermissionsUpdateRequest(@NotNull List<String> staffPermissions) {
    }

    public record CreateUserRequest(
            @NotBlank @Size(max = 150) String fullName,
            @NotBlank @Email @Size(max = 150) String email,
            @Size(max = 30) String phone,
            @NotBlank(message = "{validation.required}")
            @Size(min = 8, max = 128, message = "{validation.password.weak}")
            @Pattern(regexp = "^(?=.*\\d)(?=.*[^A-Za-z0-9\\s]).{8,128}$", message = "{validation.password.weak}")
            String password,
            @NotNull Role role,
            List<String> staffPermissions
    ) {
    }
}
