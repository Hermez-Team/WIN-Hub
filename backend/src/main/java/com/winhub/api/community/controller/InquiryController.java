package com.winhub.api.community.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.Deque;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ConcurrentLinkedDeque;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/**
 * FR-503: Support & contact inquiry intake and admin review endpoint.
 */
@RestController
public class InquiryController {

    private static final Logger log = LoggerFactory.getLogger(InquiryController.class);
    private static final int MAX_STORED_INQUIRIES = 200;

    private final Deque<StoredInquiry> inquiries = new ConcurrentLinkedDeque<>();

    @PostMapping("/api/v1/inquiries")
    public ResponseEntity<StoredInquiry> submitInquiry(@Valid @RequestBody InquiryRequest request) {
        StoredInquiry saved = new StoredInquiry(
                UUID.randomUUID().toString(),
                request.name().trim(),
                request.phone().trim(),
                request.serviceType().trim(),
                request.message().trim(),
                Instant.now().toString()
        );
        inquiries.addFirst(saved);
        while (inquiries.size() > MAX_STORED_INQUIRIES) {
            inquiries.pollLast();
        }
        log.info("New support inquiry received: id={}, serviceType={}", saved.inquiryId(), saved.serviceType());
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping("/api/v1/admin/inquiries")
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    public ResponseEntity<List<StoredInquiry>> listInquiries() {
        return ResponseEntity.ok(List.copyOf(inquiries));
    }

    public record InquiryRequest(
            @NotBlank @Size(max = 150) String name,
            @NotBlank @Size(max = 30) String phone,
            @NotBlank @Size(max = 80) String serviceType,
            @NotBlank @Size(max = 1500) String message
    ) {
    }

    public record StoredInquiry(
            String inquiryId,
            String name,
            String phone,
            String serviceType,
            String message,
            String createdAt
    ) {
    }
}
