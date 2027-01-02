package com.winhub.api.payment.controller;

import com.winhub.api.payment.dto.SubscriptionPlanResponse;
import com.winhub.api.payment.dto.SubscriptionPlanUpdateRequest;
import com.winhub.api.payment.service.SubscriptionService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/subscriptions")
public class SubscriptionController {

    private final SubscriptionService subscriptionService;

    public SubscriptionController(SubscriptionService subscriptionService) {
        this.subscriptionService = subscriptionService;
    }

    @GetMapping("/plans")
    public ResponseEntity<List<SubscriptionPlanResponse>> listPlans() {
        return ResponseEntity.ok(subscriptionService.listPlans());
    }

    @PostMapping("/plans")
    @PreAuthorize("hasRole('ADMIN') or @permissionService.hasSection(authentication, 'subscriptions')")
    public ResponseEntity<SubscriptionPlanResponse> createPlan(@Valid @RequestBody PlanUpsertRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                subscriptionService.createPlan(request.planName(), request.monthlyPrice(), request.includedSeatHours()));
    }

    @PatchMapping("/plans/{planId:\\d+}")
    @PreAuthorize("hasRole('ADMIN') or @permissionService.hasSection(authentication, 'subscriptions')")
    public ResponseEntity<SubscriptionPlanResponse> updatePlan(
            @PathVariable Integer planId,
            @Valid @RequestBody PlanUpsertRequest request) {
        return ResponseEntity.ok(
                subscriptionService.updatePlan(planId, request.planName(), request.monthlyPrice(), request.includedSeatHours()));
    }

    @PatchMapping("/plans/{tier:[A-Za-z]+}")
    @PreAuthorize("hasRole('ADMIN') or @permissionService.hasSection(authentication, 'subscriptions')")
    public ResponseEntity<SubscriptionPlanResponse> updatePlanByTier(
            @PathVariable String tier,
            @Valid @RequestBody SubscriptionPlanUpdateRequest request) {
        return ResponseEntity.ok(subscriptionService.updatePlan(tier, request));
    }

    @DeleteMapping("/plans/{planId:\\d+}")
    @PreAuthorize("hasRole('ADMIN') or @permissionService.hasSection(authentication, 'subscriptions')")
    public ResponseEntity<Void> deletePlan(@PathVariable Integer planId) {
        subscriptionService.deletePlan(planId);
        return ResponseEntity.noContent().build();
    }

    public record PlanUpsertRequest(
            @NotBlank @Size(max = 100) String planName,
            @NotNull @DecimalMin("0.00") BigDecimal monthlyPrice,
            @NotNull @Min(0) Integer includedSeatHours
    ) {
    }
}
