package com.winhub.api.payment.paymob;

import com.winhub.api.auth.entity.User;
import com.winhub.api.auth.repository.UserRepository;
import com.winhub.api.booking.entity.Booking;
import com.winhub.api.booking.repository.BookingRepository;
import com.winhub.api.booking.service.BookingService;
import com.winhub.api.checkin.service.QrTokenService;
import com.winhub.api.exception.BadRequestException;
import com.winhub.api.exception.ConflictException;
import com.winhub.api.exception.PaymentGatewayException;
import com.winhub.api.exception.ResourceNotFoundException;
import com.winhub.api.payment.entity.Payment;
import com.winhub.api.payment.entity.Subscription;
import com.winhub.api.payment.entity.SubscriptionPlan;
import com.winhub.api.payment.repository.PaymentRepository;
import com.winhub.api.payment.repository.SubscriptionPlanRepository;
import com.winhub.api.payment.repository.SubscriptionRepository;
import com.winhub.api.security.Role;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;

@Service
public class PaymobService {

    private static final Logger log = LoggerFactory.getLogger(PaymobService.class);
    private static final ZoneId HUB_ZONE = ZoneId.of("Africa/Cairo");
    private static final Pattern SPECIAL_REF_PATTERN = Pattern.compile("^WINHUB-PAY-(\\d+)(?:-[A-Za-z0-9]+)?$");

    private final PaymobProperties properties;
    private final PaymobClient paymobClient;
    private final PaymobHmacVerifier hmacVerifier;
    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;
    private final SubscriptionPlanRepository planRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final PaymentRepository paymentRepository;
    private final QrTokenService qrTokenService;

    public PaymobService(PaymobProperties properties,
                         PaymobClient paymobClient,
                         PaymobHmacVerifier hmacVerifier,
                         UserRepository userRepository,
                         BookingRepository bookingRepository,
                         SubscriptionPlanRepository planRepository,
                         SubscriptionRepository subscriptionRepository,
                         PaymentRepository paymentRepository,
                         QrTokenService qrTokenService) {
        this.properties = properties;
        this.paymobClient = paymobClient;
        this.hmacVerifier = hmacVerifier;
        this.userRepository = userRepository;
        this.bookingRepository = bookingRepository;
        this.planRepository = planRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.paymentRepository = paymentRepository;
        this.qrTokenService = qrTokenService;
    }

    public PaymobConfigResponse getPublicConfig() {
        return new PaymobConfigResponse(
                properties.isConfigured(),
                "PAYMOB",
                properties.getCurrency(),
                List.of("CARD", "MOBILE_WALLET")
        );
    }

    @Transactional
    public PaymobCheckoutResponse initiateBookingCheckout(String authenticatedIdentifier, Integer bookingId) {
        ensureConfigured();
        User actor = findUserByIdentifier(authenticatedIdentifier);
        Booking booking = bookingRepository.findWithDetailsById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));

        boolean isPrivileged = actor.getRole() == Role.ADMIN || actor.getRole() == Role.STAFF;
        if (!isPrivileged && !Objects.equals(actor.getId(), booking.getUser().getId())) {
            throw new AccessDeniedException("Cannot initiate payment for another user's booking");
        }

        String apiStatus = BookingService.toApiBookingStatus(booking.getStatus());
        if (!"PENDING_PAYMENT".equals(apiStatus)) {
            throw new ConflictException("payment.already_paid");
        }

        int amountCents = toCents(booking.getTotalPrice());
        if (amountCents <= 0) {
            throw new BadRequestException("payment.zero_amount");
        }

        Payment payment = paymentRepository.findFirstByBookingIdOrderByPaidAtDesc(booking.getId())
                .filter(p -> !"completed".equalsIgnoreCase(p.getStatus()))
                .orElseGet(() -> {
                    Payment p = new Payment();
                    p.setBooking(booking);
                    return p;
                });
        payment.setAmount(booking.getTotalPrice());
        payment.setMethod("PAYMOB");
        payment.setStatus("pending");
        payment.setPaidAt(Instant.now());
        Payment savedPayment = paymentRepository.save(payment);

        User payer = booking.getUser();
        String specialRef = buildSpecialReference(savedPayment.getId());
        String[] names = splitName(payer.getFullName());
        String spaceName = booking.getSpace() != null ? booking.getSpace().getSpaceName() : "WIN-Hub Space";

        PaymobClient.IntentionResult intention = paymobClient.createIntention(new PaymobClient.IntentionCommand(
                amountCents,
                specialRef,
                "WIN-Hub Booking #" + booking.getId(),
                spaceName + " session booking",
                names[0],
                names[1],
                payer.getEmail(),
                normalizePhoneForPaymob(payer.getPhone()),
                buildRedirectionUrl(savedPayment.getId(), "BOOKING", booking.getId())
        ));

        return new PaymobCheckoutResponse(
                String.valueOf(savedPayment.getId()),
                "BOOKING",
                String.valueOf(booking.getId()),
                savedPayment.getAmount(),
                properties.getCurrency(),
                "PENDING",
                intention.checkoutUrl(),
                intention.intentionId(),
                specialRef
        );
    }

    @Transactional
    public PaymobCheckoutResponse initiateSubscriptionCheckout(String authenticatedIdentifier, String tierRaw) {
        ensureConfigured();
        User actor = findUserByIdentifier(authenticatedIdentifier);

        String tier = tierRaw != null ? tierRaw.trim().toUpperCase(Locale.ROOT) : "";
        SubscriptionPlan plan = planRepository.findByPlanNameIgnoreCase(tier)
                .orElseThrow(() -> new ResourceNotFoundException("subscription.not_found"));

        int amountCents = toCents(plan.getMonthlyPrice());
        if (amountCents <= 0) {
            throw new BadRequestException("payment.zero_amount");
        }

        LocalDate today = LocalDate.now(HUB_ZONE);
        Subscription pendingSub = new Subscription();
        pendingSub.setUser(actor);
        pendingSub.setPlan(plan);
        pendingSub.setStartDate(today);
        pendingSub.setEndDate(today.plusDays(30));
        pendingSub.setStatus("pending");
        Subscription savedSub = subscriptionRepository.save(pendingSub);

        Payment payment = new Payment();
        payment.setSubscription(savedSub);
        payment.setAmount(plan.getMonthlyPrice());
        payment.setMethod("PAYMOB");
        payment.setStatus("pending");
        payment.setPaidAt(Instant.now());
        Payment savedPayment = paymentRepository.save(payment);

        String specialRef = buildSpecialReference(savedPayment.getId());
        String[] names = splitName(actor.getFullName());

        PaymobClient.IntentionResult intention = paymobClient.createIntention(new PaymobClient.IntentionCommand(
                amountCents,
                specialRef,
                "WIN-Hub " + plan.getPlanName() + " Plan",
                "Monthly coworking subscription (" + plan.getIncludedSeatHours() + " seat hours)",
                names[0],
                names[1],
                actor.getEmail(),
                normalizePhoneForPaymob(actor.getPhone()),
                buildRedirectionUrl(savedPayment.getId(), "SUBSCRIPTION", savedSub.getId())
        ));

        return new PaymobCheckoutResponse(
                String.valueOf(savedPayment.getId()),
                "SUBSCRIPTION",
                String.valueOf(savedSub.getId()),
                savedPayment.getAmount(),
                properties.getCurrency(),
                "PENDING",
                intention.checkoutUrl(),
                intention.intentionId(),
                specialRef
        );
    }

    /**
     * Handles Paymob Transaction Processed Callback (server-to-server webhook).
     * Strictly verifies HMAC-SHA512 before mutating any state, validates amount & currency,
     * and settles bookings/subscriptions idempotently.
     */
    @Transactional
    public Map<String, Object> handleWebhook(String hmacQueryParam, JsonNode payload) {
        if (payload == null || payload.isMissingNode()) {
            throw new BadRequestException("common.bad_request");
        }

        String hmac = (hmacQueryParam != null && !hmacQueryParam.isBlank())
                ? hmacQueryParam
                : payload.path("hmac").asString("");

        JsonNode obj = payload.path("obj");
        if (obj.isMissingNode() || obj.isNull()) {
            throw new BadRequestException("common.bad_request");
        }

        if (!hmacVerifier.verifyTransactionWebhook(obj, hmac)) {
            log.warn("Rejected Paymob webhook due to invalid or missing HMAC signature");
            throw new PaymentGatewayException("payment.invalid_signature", HttpStatus.UNAUTHORIZED);
        }

        String eventType = payload.path("type").asString("TRANSACTION");
        if (!eventType.isBlank() && !"TRANSACTION".equalsIgnoreCase(eventType)) {
            return Map.of("received", true, "ignoredEventType", eventType);
        }

        String specialRef = extractSpecialReference(obj);
        Integer paymentId = parsePaymentId(specialRef);
        if (paymentId == null) {
            log.warn("Paymob webhook contained unrecognized merchant_order_id/special_reference");
            return Map.of("received", true, "matched", false);
        }

        Payment payment = paymentRepository.findWithDetailsById(paymentId)
                .orElse(null);
        if (payment == null) {
            log.warn("Paymob webhook referenced unknown payment_id={}", paymentId);
            return Map.of("received", true, "matched", false);
        }

        int webhookAmountCents = obj.path("amount_cents").asInt(-1);
        String webhookCurrency = obj.path("currency").asString("");
        int expectedCents = toCents(payment.getAmount());
        if (webhookAmountCents != expectedCents
                || !properties.getCurrency().equalsIgnoreCase(webhookCurrency)) {
            log.error("Paymob webhook amount/currency mismatch for payment_id={}: expected {} {}, got {} {}",
                    paymentId, expectedCents, properties.getCurrency(), webhookAmountCents, webhookCurrency);
            throw new BadRequestException("payment.failed");
        }

        boolean success = obj.path("success").asBoolean(false);
        boolean pending = obj.path("pending").asBoolean(false);
        boolean isVoided = obj.path("is_voided").asBoolean(false);
        boolean isRefunded = obj.path("is_refunded").asBoolean(false);

        if (isRefunded) {
            payment.setStatus("refunded");
            paymentRepository.save(payment);
            return Map.of("received", true, "paymentId", paymentId, "status", "REFUNDED");
        }

        if (success && !pending && !isVoided) {
            if ("completed".equalsIgnoreCase(payment.getStatus())) {
                return Map.of("received", true, "paymentId", paymentId, "status", "COMPLETED", "idempotent", true);
            }
            settleSuccessfulPayment(payment);
            return Map.of("received", true, "paymentId", paymentId, "status", "COMPLETED");
        }

        if (!pending && (!success || isVoided)) {
            if (!"completed".equalsIgnoreCase(payment.getStatus())) {
                payment.setStatus("failed");
                paymentRepository.save(payment);
                if (payment.getSubscription() != null
                        && "pending".equalsIgnoreCase(payment.getSubscription().getStatus())) {
                    payment.getSubscription().setStatus("failed");
                    subscriptionRepository.save(payment.getSubscription());
                }
            }
            return Map.of("received", true, "paymentId", paymentId, "status", "FAILED");
        }

        return Map.of("received", true, "paymentId", paymentId, "status", "PENDING");
    }

    private void settleSuccessfulPayment(Payment payment) {
        payment.setStatus("completed");
        payment.setPaidAt(Instant.now());
        paymentRepository.save(payment);

        if (payment.getBooking() != null) {
            Booking booking = payment.getBooking();
            if ("pending".equalsIgnoreCase(booking.getStatus())
                    || "pending_payment".equalsIgnoreCase(booking.getStatus())) {
                booking.setStatus("confirmed");
                if (booking.getEntryQrToken() == null || !booking.getEntryQrToken().startsWith("WINQR.")) {
                    Integer spaceId = booking.getSpace() != null ? booking.getSpace().getId() : 0;
                    booking.setEntryQrToken(qrTokenService.generateEntryToken(
                            booking.getUser().getId(),
                            spaceId,
                            booking.getStartTime(),
                            booking.getEndTime()));
                }
                bookingRepository.save(booking);
            }
        } else if (payment.getSubscription() != null) {
            Subscription targetSub = payment.getSubscription();
            Integer userId = targetSub.getUser().getId();
            List<Subscription> existingActive = subscriptionRepository.findByUserIdAndStatusIgnoreCase(userId, "active");
            for (Subscription active : existingActive) {
                if (!Objects.equals(active.getId(), targetSub.getId())) {
                    active.setStatus("cancelled");
                }
            }
            if (!existingActive.isEmpty()) {
                subscriptionRepository.saveAll(existingActive);
            }
            LocalDate today = LocalDate.now(HUB_ZONE);
            targetSub.setStartDate(today);
            targetSub.setEndDate(today.plusDays(30));
            targetSub.setStatus("active");
            subscriptionRepository.save(targetSub);
        }
    }

    private String extractSpecialReference(JsonNode obj) {
        String fromOrder = obj.path("order").path("merchant_order_id").asString("");
        if (!fromOrder.isBlank()) {
            return fromOrder.trim();
        }
        String fromObj = obj.path("merchant_order_id").asString("");
        if (!fromObj.isBlank()) {
            return fromObj.trim();
        }
        String fromExtra = obj.path("payment_key_claims").path("extra").path("special_reference").asString("");
        return fromExtra.trim();
    }

    Integer parsePaymentId(String specialReference) {
        if (specialReference == null || specialReference.isBlank()) {
            return null;
        }
        Matcher matcher = SPECIAL_REF_PATTERN.matcher(specialReference.trim());
        if (!matcher.matches()) {
            return null;
        }
        try {
            return Integer.valueOf(matcher.group(1));
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private void ensureConfigured() {
        if (!properties.isConfigured()) {
            throw new PaymentGatewayException("payment.gateway_not_configured", HttpStatus.SERVICE_UNAVAILABLE);
        }
    }

    private User findUserByIdentifier(String identifier) {
        return userRepository.findByEmailIgnoreCaseOrPhone(identifier, identifier)
                .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));
    }

    private int toCents(BigDecimal amount) {
        if (amount == null) {
            return 0;
        }
        return amount.multiply(BigDecimal.valueOf(100))
                .setScale(0, RoundingMode.HALF_UP)
                .intValueExact();
    }

    private String buildSpecialReference(Integer paymentId) {
        return "WINHUB-PAY-" + paymentId + "-" + Instant.now().getEpochSecond();
    }

    private String buildRedirectionUrl(Integer paymentId, String targetType, Integer targetId) {
        String base = properties.getRedirectionUrl();
        if (base == null || base.isBlank()) {
            return "";
        }
        String sep = base.contains("?") ? "&" : "?";
        return base.trim()
                + sep
                + "paymentId=" + URLEncoder.encode(String.valueOf(paymentId), StandardCharsets.UTF_8)
                + "&targetType=" + URLEncoder.encode(targetType, StandardCharsets.UTF_8)
                + "&targetId=" + URLEncoder.encode(String.valueOf(targetId), StandardCharsets.UTF_8);
    }

    private String[] splitName(String fullName) {
        if (fullName == null || fullName.isBlank()) {
            return new String[]{"WIN-Hub", "Member"};
        }
        String[] parts = fullName.trim().split("\\s+", 2);
        String first = parts[0];
        String last = parts.length > 1 && !parts[1].isBlank() ? parts[1] : "Member";
        return new String[]{first, last};
    }

    private String normalizePhoneForPaymob(String rawPhone) {
        if (rawPhone == null || rawPhone.isBlank()) {
            return "+201000000000";
        }
        String digits = rawPhone.replaceAll("[^0-9+]", "");
        if (digits.startsWith("+20")) {
            return digits;
        }
        if (digits.startsWith("20") && digits.length() == 12) {
            return "+" + digits;
        }
        if (digits.startsWith("01") && digits.length() == 11) {
            return "+2" + digits;
        }
        return digits.startsWith("+") ? digits : "+20" + digits;
    }
}
