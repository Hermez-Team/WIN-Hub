package com.winhub.api.payment.controller;

import com.winhub.api.payment.dto.PaymentResponse;
import com.winhub.api.payment.service.PaymentService;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @GetMapping("/my")
    public ResponseEntity<List<PaymentResponse>> listMyReceipts(Authentication authentication) {
        return ResponseEntity.ok(paymentService.listMyReceipts(authentication.getName()));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    public ResponseEntity<List<PaymentResponse>> listAll() {
        return ResponseEntity.ok(paymentService.listAll());
    }
}
