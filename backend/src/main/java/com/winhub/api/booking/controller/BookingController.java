package com.winhub.api.booking.controller;

import com.winhub.api.booking.dto.AvailabilityResponse;
import com.winhub.api.booking.dto.BookingRequest;
import com.winhub.api.booking.dto.BookingResponse;
import com.winhub.api.booking.service.BookingService;
import com.winhub.api.checkin.dto.CheckInRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Map;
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

@RestController
@RequestMapping("/api/v1/bookings")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @GetMapping("/availability")
    public ResponseEntity<AvailabilityResponse> getAvailability(
            @RequestParam String spaceType,
            @RequestParam String date) {
        return ResponseEntity.ok(bookingService.getAvailability(spaceType, date));
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN') or @permissionService.hasSection(authentication, 'bookings')")
    public ResponseEntity<List<BookingResponse>> listAll() {
        return ResponseEntity.ok(bookingService.listAll());
    }

    @PostMapping
    public ResponseEntity<Map<String, BookingResponse>> createBooking(
            Authentication authentication,
            @Valid @RequestBody BookingRequest request) {
        BookingResponse created = bookingService.createBooking(authentication.getName(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("booking", created));
    }

    @PatchMapping("/{bookingId}/status")
    public ResponseEntity<BookingResponse> updateStatus(
            Authentication authentication,
            @PathVariable Integer bookingId,
            @Valid @RequestBody StatusUpdateBody body) {
        return ResponseEntity.ok(bookingService.updateStatus(authentication.getName(), bookingId, body.status()));
    }

    @PostMapping("/{bookingId}/pay")
    public ResponseEntity<BookingResponse> completePayment(
            Authentication authentication,
            @PathVariable Integer bookingId) {
        return ResponseEntity.ok(bookingService.completePayment(authentication.getName(), bookingId));
    }

    @PostMapping("/check-in")
    @PreAuthorize("hasRole('ADMIN') or @permissionService.hasSection(authentication, 'checkin')")
    public ResponseEntity<BookingResponse> lookupAndCheckIn(@Valid @RequestBody CheckInRequest request) {
        return ResponseEntity.ok(bookingService.lookupAndCheckIn(request.getQuery()));
    }

    @PostMapping("/{bookingId}/rating")
    public ResponseEntity<BookingResponse> submitRating(
            Authentication authentication,
            @PathVariable Integer bookingId,
            @Valid @RequestBody RatingBody body) {
        return ResponseEntity.ok(bookingService.submitRating(
                authentication.getName(), bookingId, body.rating(), body.comment()));
    }

    public record StatusUpdateBody(@NotBlank String status) {
    }

    public record RatingBody(
            @NotNull @Min(1) @Max(5) Integer rating,
            @Size(max = 500) String comment) {
    }
}
