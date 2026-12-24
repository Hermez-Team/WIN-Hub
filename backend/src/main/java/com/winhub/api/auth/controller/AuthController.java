package com.winhub.api.auth.controller;

import com.winhub.api.auth.dto.AuthResponse;
import com.winhub.api.auth.dto.LoginRequest;
import com.winhub.api.auth.dto.RegisterRequest;
import com.winhub.api.auth.service.AuthService;
import com.winhub.api.common.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.context.MessageSource;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;
    private final MessageSource messageSource;

    public AuthController(AuthService authService, MessageSource messageSource) {
        this.authService = authService;
        this.messageSource = messageSource;
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody RegisterRequest request) {
        AuthResponse response = authService.register(request);
        String message = messageSource.getMessage(
                "auth.register.success",
                null,
                "auth.register.success",
                LocaleContextHolder.getLocale()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(message, response));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        String message = messageSource.getMessage(
                "auth.login.success",
                null,
                "auth.login.success",
                LocaleContextHolder.getLocale()
        );
        return ResponseEntity.ok(ApiResponse.ok(message, response));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<AuthResponse>> me(Authentication authentication) {
        AuthResponse response = authService.getCurrentUser(authentication.getName());
        String message = messageSource.getMessage(
                "common.success",
                null,
                "common.success",
                LocaleContextHolder.getLocale()
        );
        return ResponseEntity.ok(ApiResponse.ok(message, response));
    }
}
