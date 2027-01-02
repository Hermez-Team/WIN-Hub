package com.winhub.api.payment.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.winhub.api.auth.repository.UserRepository;
import com.winhub.api.auth.service.AuthService;
import com.winhub.api.exception.BadRequestException;
import com.winhub.api.exception.ResourceNotFoundException;
import com.winhub.api.payment.dto.SubscriptionPlanResponse;
import com.winhub.api.payment.dto.SubscriptionPlanUpdateRequest;
import com.winhub.api.payment.entity.SubscriptionPlan;
import com.winhub.api.payment.repository.PaymentRepository;
import com.winhub.api.payment.repository.SubscriptionPlanRepository;
import com.winhub.api.payment.repository.SubscriptionRepository;
import java.math.BigDecimal;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class SubscriptionServiceTest {

    @Mock
    private SubscriptionPlanRepository planRepository;
    @Mock
    private SubscriptionRepository subscriptionRepository;
    @Mock
    private PaymentRepository paymentRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private AuthService authService;

    private SubscriptionService subscriptionService;

    @BeforeEach
    void setUp() {
        subscriptionService = new SubscriptionService(
                planRepository,
                subscriptionRepository,
                paymentRepository,
                userRepository,
                authService
        );
    }

    @Test
    void updatePlanUpdatesMonthlyPriceAndIncludedHours() {
        SubscriptionPlan silver = new SubscriptionPlan();
        silver.setId(2);
        silver.setPlanName("SILVER");
        silver.setMonthlyPrice(new BigDecimal("650.00"));
        silver.setIncludedSeatHours(50);

        when(planRepository.findByPlanNameIgnoreCase("SILVER")).thenReturn(Optional.of(silver));
        when(planRepository.save(any(SubscriptionPlan.class))).thenAnswer(inv -> inv.getArgument(0));

        SubscriptionPlanUpdateRequest req = new SubscriptionPlanUpdateRequest(new BigDecimal("700.00"), 60);
        SubscriptionPlanResponse updated = subscriptionService.updatePlan("silver", req);

        assertEquals("SILVER", updated.getPlanId());
        assertEquals(new BigDecimal("700.00"), updated.getMonthlyPrice());
        assertEquals(60, updated.getIncludedSeatHours());
    }

    @Test
    void updatePlanRejectsEmptyPayload() {
        assertThrows(BadRequestException.class,
                () -> subscriptionService.updatePlan("SILVER", new SubscriptionPlanUpdateRequest()));
    }

    @Test
    void updatePlanThrowsNotFoundForUnknownTier() {
        when(planRepository.findByPlanNameIgnoreCase("PLATINUM")).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> subscriptionService.updatePlan("PLATINUM", new SubscriptionPlanUpdateRequest(new BigDecimal("999.00"), null)));
    }
}
