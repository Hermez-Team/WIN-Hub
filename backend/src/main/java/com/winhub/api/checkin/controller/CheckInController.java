package com.winhub.api.checkin.controller;

import com.winhub.api.booking.dto.BookingResponse;
import com.winhub.api.booking.service.BookingService;
import com.winhub.api.checkin.dto.CheckInRequest;
import com.winhub.api.checkin.dto.QrTokenResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/checkin")
public class CheckInController {

    private final BookingService bookingService;

    public CheckInController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @GetMapping("/booking/{bookingId}/qr")
    public ResponseEntity<QrTokenResponse> getBookingQr(
            Authentication authentication,
            @PathVariable Integer bookingId) {
        return ResponseEntity.ok(bookingService.getBookingQr(authentication.getName(), bookingId));
    }

    @PostMapping("/scan")
    @PreAuthorize("hasRole('ADMIN') or @permissionService.hasSection(authentication, 'checkin')")
    public ResponseEntity<BookingResponse> scan(@Valid @RequestBody CheckInRequest request) {
        return ResponseEntity.ok(bookingService.lookupAndCheckIn(request.getQuery()));
    }

    @PostMapping("/checkout/{bookingId}")
    @PreAuthorize("hasRole('ADMIN') or @permissionService.hasSection(authentication, 'checkin')")
    public ResponseEntity<BookingResponse> checkOut(@PathVariable Integer bookingId) {
        return ResponseEntity.ok(bookingService.checkOut(bookingId));
    }
}
