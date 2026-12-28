package com.winhub.api.auth.controller;

import com.winhub.api.auth.dto.UserProfileDto;
import com.winhub.api.auth.dto.UserProfilePatchRequest;
import com.winhub.api.auth.service.AuthService;
import com.winhub.api.booking.dto.BookingResponse;
import com.winhub.api.booking.service.BookingService;
import com.winhub.api.payment.dto.SubscriptionRequest;
import com.winhub.api.payment.service.SubscriptionService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final AuthService authService;
    private final BookingService bookingService;
    private final SubscriptionService subscriptionService;

    public UserController(AuthService authService,
                          BookingService bookingService,
                          SubscriptionService subscriptionService) {
        this.authService = authService;
        this.bookingService = bookingService;
        this.subscriptionService = subscriptionService;
    }

    @PatchMapping("/{userId}")
    public ResponseEntity<UserProfileDto> updateUserProfile(
            Authentication authentication,
            @PathVariable Integer userId,
            @Valid @RequestBody UserProfilePatchRequest request) {
        UserProfileDto updated = authService.updateUserProfile(authentication.getName(), userId, request);
        return ResponseEntity.ok(updated);
    }

    @GetMapping("/{userId}/bookings")
    public ResponseEntity<List<BookingResponse>> listUserBookings(
            Authentication authentication,
            @PathVariable Integer userId) {
        return ResponseEntity.ok(bookingService.listByUser(authentication.getName(), userId));
    }

    @PutMapping("/{userId}/subscription")
    public ResponseEntity<UserProfileDto> updateUserSubscription(
            Authentication authentication,
            @PathVariable Integer userId,
            @Valid @RequestBody SubscriptionRequest request) {
        return ResponseEntity.ok(subscriptionService.updateUserSubscription(
                authentication.getName(), userId, request.getTier()));
    }
}
