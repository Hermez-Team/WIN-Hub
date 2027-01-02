package com.winhub.api.payment.service;

import com.winhub.api.auth.dto.UserProfileDto;
import com.winhub.api.auth.entity.User;
import com.winhub.api.auth.repository.UserRepository;
import com.winhub.api.auth.service.AuthService;
import com.winhub.api.exception.BadRequestException;
import com.winhub.api.exception.ConflictException;
import com.winhub.api.exception.ResourceNotFoundException;
import java.math.BigDecimal;
import org.springframework.dao.DataIntegrityViolationException;
import com.winhub.api.payment.dto.SubscriptionPlanResponse;
import com.winhub.api.payment.dto.SubscriptionPlanUpdateRequest;
import com.winhub.api.payment.entity.Payment;
import com.winhub.api.payment.entity.Subscription;
import com.winhub.api.payment.entity.SubscriptionPlan;
import com.winhub.api.payment.repository.PaymentRepository;
import com.winhub.api.payment.repository.SubscriptionPlanRepository;
import com.winhub.api.payment.repository.SubscriptionRepository;
import com.winhub.api.security.Role;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SubscriptionService {

    private static final Logger log = LoggerFactory.getLogger(SubscriptionService.class);
    private static final ZoneId HUB_ZONE = ZoneId.of("Africa/Cairo");

    private final SubscriptionPlanRepository planRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;
    private final AuthService authService;

    public SubscriptionService(SubscriptionPlanRepository planRepository,
                               SubscriptionRepository subscriptionRepository,
                               PaymentRepository paymentRepository,
                               UserRepository userRepository,
                               AuthService authService) {
        this.planRepository = planRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.paymentRepository = paymentRepository;
        this.userRepository = userRepository;
        this.authService = authService;
    }

    @Transactional(readOnly = true)
    public List<SubscriptionPlanResponse> listPlans() {
        return planRepository.findAllByOrderByMonthlyPriceAsc().stream()
                .map(this::toPlanResponse)
                .toList();
    }

    @Transactional
    public SubscriptionPlanResponse createPlan(String planName, BigDecimal monthlyPrice, Integer includedSeatHours) {
        String normalized = planName.trim().toUpperCase(Locale.ROOT);
        if (planRepository.findByPlanNameIgnoreCase(normalized).isPresent()) {
            throw new ConflictException("common.conflict");
        }
        SubscriptionPlan plan = new SubscriptionPlan();
        plan.setPlanName(normalized);
        plan.setMonthlyPrice(monthlyPrice);
        plan.setIncludedSeatHours(includedSeatHours);
        return toPlanResponse(planRepository.save(plan));
    }

    @Transactional
    public SubscriptionPlanResponse updatePlan(Integer planId, String planName, BigDecimal monthlyPrice, Integer includedSeatHours) {
        SubscriptionPlan plan = planRepository.findById(planId)
                .orElseThrow(() -> new ResourceNotFoundException("subscription.not_found"));
        String normalized = planName.trim().toUpperCase(Locale.ROOT);
        planRepository.findByPlanNameIgnoreCase(normalized)
                .filter(existing -> !Objects.equals(existing.getId(), planId))
                .ifPresent(existing -> {
                    throw new ConflictException("common.conflict");
                });
        plan.setPlanName(normalized);
        plan.setMonthlyPrice(monthlyPrice);
        plan.setIncludedSeatHours(includedSeatHours);
        return toPlanResponse(planRepository.save(plan));
    }

    @Transactional
    public SubscriptionPlanResponse updatePlan(String tierRaw, SubscriptionPlanUpdateRequest request) {
        if (tierRaw == null || tierRaw.isBlank() || request == null
                || (request.getMonthlyPrice() == null && request.getIncludedSeatHours() == null)) {
            throw new BadRequestException("common.bad_request");
        }
        String tier = tierRaw.trim().toUpperCase(Locale.ROOT);
        SubscriptionPlan plan = planRepository.findByPlanNameIgnoreCase(tier)
                .orElseThrow(() -> new ResourceNotFoundException("subscription.not_found"));

        if (request.getMonthlyPrice() != null) {
            plan.setMonthlyPrice(request.getMonthlyPrice());
        }
        if (request.getIncludedSeatHours() != null) {
            plan.setIncludedSeatHours(request.getIncludedSeatHours());
        }

        SubscriptionPlan saved = planRepository.save(plan);
        return toPlanResponse(saved);
    }

    @Transactional
    public void deletePlan(Integer planId) {
        SubscriptionPlan plan = planRepository.findById(planId)
                .orElseThrow(() -> new ResourceNotFoundException("subscription.not_found"));
        try {
            planRepository.delete(plan);
            planRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("common.conflict");
        }
    }

    @Transactional
    public UserProfileDto updateUserSubscription(String authenticatedIdentifier,
                                                 Integer targetUserId,
                                                 String tierRaw) {
        User actor = userRepository.findByEmailIgnoreCaseOrPhone(authenticatedIdentifier, authenticatedIdentifier)
                .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));

        boolean isSelf = Objects.equals(actor.getId(), targetUserId);
        if (!isSelf && actor.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Cannot modify another user's subscription");
        }

        User target = isSelf
                ? actor
                : userRepository.findById(targetUserId)
                        .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));

        String tier = tierRaw.trim().toUpperCase(Locale.ROOT);
        SubscriptionPlan plan = planRepository.findByPlanNameIgnoreCase(tier)
                .orElseThrow(() -> new ResourceNotFoundException("subscription.not_found"));

        // Cancel existing active subscriptions before activating the new monthly plan
        List<Subscription> activeSubs = subscriptionRepository.findByUserIdAndStatusIgnoreCase(target.getId(), "active");
        for (Subscription existing : activeSubs) {
            existing.setStatus("cancelled");
        }
        if (!activeSubs.isEmpty()) {
            subscriptionRepository.saveAll(activeSubs);
        }

        LocalDate today = LocalDate.now(HUB_ZONE);
        Subscription subscription = new Subscription();
        subscription.setUser(target);
        subscription.setPlan(plan);
        subscription.setStartDate(today);
        subscription.setEndDate(today.plusDays(30));
        subscription.setStatus("active");
        Subscription savedSub = subscriptionRepository.save(subscription);

        // Record sandbox subscription payment (FR-401, FR-404)
        Payment payment = new Payment();
        payment.setSubscription(savedSub);
        payment.setAmount(plan.getMonthlyPrice());
        payment.setMethod("WALLET");
        payment.setStatus("completed");
        payment.setPaidAt(Instant.now());
        paymentRepository.save(payment);

        return authService.getCurrentUser(target.getEmail());
    }

    /**
     * FR-403: Daily scheduled job checking subscription expirations with 3-day reminders
     * and 48-hour grace period before deactivation.
     */
    @Scheduled(cron = "0 0 3 * * *", zone = "Africa/Cairo")
    @Transactional
    public void processDailySubscriptionLifecycle() {
        LocalDate today = LocalDate.now(HUB_ZONE);
        LocalDate graceCutoff = today.minusDays(2); // 48-hour grace period

        List<Subscription> expired = subscriptionRepository.findByStatusIgnoreCaseAndEndDateBefore("active", graceCutoff);
        for (Subscription sub : expired) {
            sub.setStatus("expired");
        }
        if (!expired.isEmpty()) {
            subscriptionRepository.saveAll(expired);
            log.info("Expired {} subscriptions past the 48-hour grace period", expired.size());
        }

        List<Subscription> expiringSoon = subscriptionRepository.findByStatusIgnoreCaseAndEndDateBetween(
                "active", today, today.plusDays(3));
        if (!expiringSoon.isEmpty()) {
            log.info("Found {} active subscriptions expiring within 3 days", expiringSoon.size());
        }
    }

    private SubscriptionPlanResponse toPlanResponse(SubscriptionPlan plan) {
        String code = plan.getPlanName() != null ? plan.getPlanName().trim().toUpperCase(Locale.ROOT) : "BRONZE";
        int hours = plan.getIncludedSeatHours() != null ? plan.getIncludedSeatHours() : 25;

        return switch (code) {
            case "SILVER" -> new SubscriptionPlanResponse(
                    plan.getId(),
                    "SILVER",
                    "Silver",
                    "الأكثر طلباً لطلاب الجامعات والمستقلين",
                    "Most popular for university students and freelancers",
                    plan.getMonthlyPrice(),
                    hours,
                    5,
                    true,
                    List.of(hours + " ساعة مقاعد مشتركة شهرياً", "5 ساعات إضافية لكبسولات التركيز", "خصم 10% على الحجوزات الإضافية", "دخول مجتمع واتساب والفعاليات"),
                    List.of(hours + " shared seat hours / month", "5 bonus Privacy Pod hours", "10% off extra bookings", "WhatsApp community & events access")
            );
            case "GOLD" -> new SubscriptionPlanResponse(
                    plan.getId(),
                    "GOLD",
                    "Gold",
                    "تجربة غير محدودة للفرق والمحترفين",
                    "All-access tier for power users and project teams",
                    plan.getMonthlyPrice(),
                    hours,
                    12,
                    false,
                    List.of(hours + " ساعة مقاعد مشتركة شهرياً", "12 ساعة لكبسولات التركيز", "خصم 15% على غرف الاجتماعات", "دخول مجاني لجميع فعاليات المجتمع"),
                    List.of(hours + " shared seat hours / month", "12 bonus Privacy Pod hours", "15% off meeting rooms", "Free entry to all community events")
            );
            case "BRONZE" -> new SubscriptionPlanResponse(
                    plan.getId(),
                    "BRONZE",
                    "Bronze",
                    "بداية مثالية للمذاكرة الأسبوعية المنتظمة",
                    "Great starter plan for regular weekly study sessions",
                    plan.getMonthlyPrice(),
                    hours,
                    0,
                    false,
                    List.of(hours + " ساعة مقاعد مشتركة شهرياً", "بطاقة Special ID رقمية", "خصم 5% على الساعات الإضافية"),
                    List.of(hours + " shared seat hours / month", "Digital Special ID card", "5% off extra hours")
            );
            default -> new SubscriptionPlanResponse(
                    plan.getId(),
                    code,
                    plan.getPlanName(),
                    "باقة مرنة مصممة لاحتياجاتك الشهرية",
                    "Flexible monthly plan tailored to your study & work routine",
                    plan.getMonthlyPrice(),
                    hours,
                    0,
                    false,
                    List.of(hours + " ساعة مقاعد مشتركة شهرياً", "بطاقة Special ID رقمية", "دخول مجتمع WIN Hub"),
                    List.of(hours + " shared seat hours / month", "Digital Special ID card", "WIN Hub community access")
            );
        };
    }
}
