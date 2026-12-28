package com.winhub.api.payment.controller;

import com.winhub.api.payment.dto.PaymentResponse;
import com.winhub.api.payment.dto.SubscriptionRequest;
import com.winhub.api.payment.paymob.PaymobCheckoutResponse;
import com.winhub.api.payment.paymob.PaymobConfigResponse;
import com.winhub.api.payment.paymob.PaymobService;
import com.winhub.api.payment.service.PaymentService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api/v1/payments")
public class PaymentController {

    private final PaymentService paymentService;
    private final PaymobService paymobService;

    public PaymentController(PaymentService paymentService, PaymobService paymobService) {
        this.paymentService = paymentService;
        this.paymobService = paymobService;
    }

    @GetMapping("/my")
    public ResponseEntity<List<PaymentResponse>> listMyReceipts(Authentication authentication) {
        return ResponseEntity.ok(paymentService.listMyReceipts(authentication.getName()));
    }

    @GetMapping("/{paymentId}")
    public ResponseEntity<PaymentResponse> getPayment(
            Authentication authentication,
            @PathVariable Integer paymentId) {
        return ResponseEntity.ok(paymentService.getPaymentById(authentication.getName(), paymentId));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    public ResponseEntity<List<PaymentResponse>> listAll() {
        return ResponseEntity.ok(paymentService.listAll());
    }

    @GetMapping("/paymob/config")
    public ResponseEntity<PaymobConfigResponse> getPaymobConfig() {
        return ResponseEntity.ok(paymobService.getPublicConfig());
    }

    @PostMapping("/paymob/bookings/{bookingId}")
    public ResponseEntity<PaymobCheckoutResponse> initiateBookingCheckout(
            Authentication authentication,
            @PathVariable Integer bookingId) {
        return ResponseEntity.ok(paymobService.initiateBookingCheckout(authentication.getName(), bookingId));
    }

    @PostMapping("/paymob/subscriptions")
    public ResponseEntity<PaymobCheckoutResponse> initiateSubscriptionCheckout(
            Authentication authentication,
            @Valid @RequestBody SubscriptionRequest request) {
        return ResponseEntity.ok(paymobService.initiateSubscriptionCheckout(authentication.getName(), request.getTier()));
    }

    @PostMapping("/paymob/webhook")
    public ResponseEntity<Map<String, Object>> handlePaymobWebhook(
            @RequestParam(name = "hmac", required = false) String hmac,
            @RequestBody JsonNode payload) {
        return ResponseEntity.ok(paymobService.handleWebhook(hmac, payload));
    }
}
