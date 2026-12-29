package com.winhub.api.payment.paymob;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.winhub.api.auth.entity.User;
import com.winhub.api.auth.repository.UserRepository;
import com.winhub.api.booking.entity.Booking;
import com.winhub.api.booking.repository.BookingRepository;
import com.winhub.api.checkin.service.QrTokenService;
import com.winhub.api.exception.BadRequestException;
import com.winhub.api.exception.PaymentGatewayException;
import com.winhub.api.payment.entity.Payment;
import com.winhub.api.payment.entity.Subscription;
import com.winhub.api.payment.entity.SubscriptionPlan;
import com.winhub.api.payment.repository.PaymentRepository;
import com.winhub.api.payment.repository.SubscriptionPlanRepository;
import com.winhub.api.payment.repository.SubscriptionRepository;
import com.winhub.api.security.Role;
import com.winhub.api.space.entity.Space;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@ExtendWith(MockitoExtension.class)
class PaymobServiceTest {

    @Mock
    private PaymobClient paymobClient;
    @Mock
    private UserRepository userRepository;
    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private SubscriptionPlanRepository planRepository;
    @Mock
    private SubscriptionRepository subscriptionRepository;
    @Mock
    private PaymentRepository paymentRepository;

    private PaymobProperties properties;
    private PaymobHmacVerifier hmacVerifier;
    private PaymobService paymobService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        properties = new PaymobProperties();
        properties.setSecretKey("sk_test_dummy");
        properties.setPublicKey("pk_test_dummy");
        properties.setHmacSecret("test-hmac-secret");
        properties.setIntegrationIds("12345,67890");
        properties.setRedirectionUrl("https://win-hub-rust.vercel.app/payment/result");
        properties.setCurrency("EGP");

        hmacVerifier = new PaymobHmacVerifier(properties);
        paymobService = new PaymobService(
                properties,
                paymobClient,
                hmacVerifier,
                userRepository,
                bookingRepository,
                planRepository,
                subscriptionRepository,
                paymentRepository,
                new QrTokenService());
    }

    @Test
    void initiateBookingCheckoutThrows503WhenNotConfigured() {
        properties.setSecretKey("");
        PaymentGatewayException ex = assertThrows(
                PaymentGatewayException.class,
                () -> paymobService.initiateBookingCheckout("member@winhub.test", 1));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, ex.getStatus());
    }

    @Test
    void initiateBookingCheckoutRejectsOtherMemberBooking() {
        User actor = buildUser(1, "other@winhub.test", Role.MEMBER);
        User owner = buildUser(2, "owner@winhub.test", Role.MEMBER);
        Booking booking = buildBooking(10, owner, new BigDecimal("65.00"), "pending");

        when(userRepository.findByEmailIgnoreCaseOrPhone("other@winhub.test", "other@winhub.test"))
                .thenReturn(Optional.of(actor));
        when(bookingRepository.findWithDetailsById(10)).thenReturn(Optional.of(booking));

        assertThrows(AccessDeniedException.class,
                () -> paymobService.initiateBookingCheckout("other@winhub.test", 10));
    }

    @Test
    void initiateBookingCheckoutCreatesIntentionWithExactPiasters() {
        User owner = buildUser(2, "owner@winhub.test", Role.MEMBER);
        Booking booking = buildBooking(10, owner, new BigDecimal("65.00"), "pending");

        when(userRepository.findByEmailIgnoreCaseOrPhone("owner@winhub.test", "owner@winhub.test"))
                .thenReturn(Optional.of(owner));
        when(bookingRepository.findWithDetailsById(10)).thenReturn(Optional.of(booking));
        when(paymentRepository.findFirstByBookingIdOrderByPaidAtDesc(10)).thenReturn(Optional.empty());
        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> {
            Payment p = inv.getArgument(0);
            p.setId(42);
            return p;
        });
        when(paymobClient.createIntention(any())).thenReturn(
                new PaymobClient.IntentionResult(
                        "int_123",
                        "cs_test",
                        "999",
                        "https://accept.paymob.com/unifiedcheckout/?publicKey=pk_test_dummy&clientSecret=cs_test"));

        PaymobCheckoutResponse response = paymobService.initiateBookingCheckout("owner@winhub.test", 10);

        assertEquals("42", response.paymentId());
        assertEquals("BOOKING", response.targetType());
        assertEquals(new BigDecimal("65.00"), response.amountEgp());
        assertEquals("https://accept.paymob.com/unifiedcheckout/?publicKey=pk_test_dummy&clientSecret=cs_test",
                response.checkoutUrl());
    }

    @Test
    void webhookRejectsInvalidHmacSignature() throws Exception {
        JsonNode payload = objectMapper.readTree(buildWebhookJson(42, 6500, true, false));
        PaymentGatewayException ex = assertThrows(
                PaymentGatewayException.class,
                () -> paymobService.handleWebhook("invalid-hmac", payload));
        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatus());
    }

    @Test
    void webhookRejectsAmountMismatch() throws Exception {
        User owner = buildUser(2, "owner@winhub.test", Role.MEMBER);
        Booking booking = buildBooking(10, owner, new BigDecimal("65.00"), "pending");
        Payment payment = new Payment();
        payment.setId(42);
        payment.setBooking(booking);
        payment.setAmount(new BigDecimal("65.00"));
        payment.setMethod("PAYMOB");
        payment.setStatus("pending");

        when(paymentRepository.findWithDetailsById(42)).thenReturn(Optional.of(payment));

        JsonNode payload = objectMapper.readTree(buildWebhookJson(42, 100, true, false));
        String validHmac = hmacVerifier.computeHmacSha512Hex(
                hmacVerifier.buildConcatenatedTransactionString(payload.path("obj")),
                "test-hmac-secret");

        assertThrows(BadRequestException.class, () -> paymobService.handleWebhook(validHmac, payload));
    }

    @Test
    void webhookSettlesBookingAndIsIdempotent() throws Exception {
        User owner = buildUser(2, "owner@winhub.test", Role.MEMBER);
        Booking booking = buildBooking(10, owner, new BigDecimal("65.00"), "pending");
        Payment payment = new Payment();
        payment.setId(42);
        payment.setBooking(booking);
        payment.setAmount(new BigDecimal("65.00"));
        payment.setMethod("PAYMOB");
        payment.setStatus("pending");

        when(paymentRepository.findWithDetailsById(42)).thenReturn(Optional.of(payment));

        JsonNode payload = objectMapper.readTree(buildWebhookJson(42, 6500, true, false));
        String validHmac = hmacVerifier.computeHmacSha512Hex(
                hmacVerifier.buildConcatenatedTransactionString(payload.path("obj")),
                "test-hmac-secret");

        Map<String, Object> first = paymobService.handleWebhook(validHmac, payload);
        assertEquals("COMPLETED", first.get("status"));
        assertEquals("completed", payment.getStatus());
        assertEquals("confirmed", booking.getStatus());
        verify(bookingRepository).save(booking);

        Map<String, Object> second = paymobService.handleWebhook(validHmac, payload);
        assertEquals(true, second.get("idempotent"));
    }

    @Test
    void webhookSettlesSubscriptionAndCancelsPreviousActive() throws Exception {
        User owner = buildUser(2, "owner@winhub.test", Role.MEMBER);
        SubscriptionPlan silver = new SubscriptionPlan();
        silver.setId(2);
        silver.setPlanName("SILVER");
        silver.setMonthlyPrice(new BigDecimal("650.00"));
        silver.setIncludedSeatHours(50);

        Subscription previousActive = new Subscription();
        previousActive.setId(1);
        previousActive.setUser(owner);
        previousActive.setStatus("active");

        Subscription pendingNew = new Subscription();
        pendingNew.setId(2);
        pendingNew.setUser(owner);
        pendingNew.setPlan(silver);
        pendingNew.setStatus("pending");

        Payment payment = new Payment();
        payment.setId(55);
        payment.setSubscription(pendingNew);
        payment.setAmount(new BigDecimal("650.00"));
        payment.setMethod("PAYMOB");
        payment.setStatus("pending");

        when(paymentRepository.findWithDetailsById(55)).thenReturn(Optional.of(payment));
        when(subscriptionRepository.findByUserIdAndStatusIgnoreCase(2, "active"))
                .thenReturn(List.of(previousActive));

        JsonNode payload = objectMapper.readTree(buildWebhookJson(55, 65000, true, false));
        String validHmac = hmacVerifier.computeHmacSha512Hex(
                hmacVerifier.buildConcatenatedTransactionString(payload.path("obj")),
                "test-hmac-secret");

        Map<String, Object> result = paymobService.handleWebhook(validHmac, payload);
        assertEquals("COMPLETED", result.get("status"));
        assertEquals("cancelled", previousActive.getStatus());
        assertEquals("active", pendingNew.getStatus());
        assertEquals("completed", payment.getStatus());
    }

    private User buildUser(int id, String email, Role role) {
        User u = new User();
        u.setId(id);
        u.setFullName("Karim Ghazy");
        u.setEmail(email);
        u.setPhone("01012345678");
        u.setRole(role);
        return u;
    }

    private Booking buildBooking(int id, User owner, BigDecimal totalPrice, String status) {
        Space space = new Space();
        space.setId(1);
        space.setSpaceName("Shared Seating");
        space.setSpaceType("SHARED_SEAT");

        Booking booking = new Booking();
        booking.setId(id);
        booking.setUser(owner);
        booking.setSpace(space);
        booking.setTotalPrice(totalPrice);
        booking.setStatus(status);
        return booking;
    }

    private String buildWebhookJson(int paymentId, int amountCents, boolean success, boolean pending) {
        return """
                {
                  "type": "TRANSACTION",
                  "obj": {
                    "id": 999111,
                    "pending": %s,
                    "amount_cents": %d,
                    "success": %s,
                    "is_auth": false,
                    "is_capture": false,
                    "is_standalone_payment": true,
                    "is_voided": false,
                    "is_refunded": false,
                    "is_3d_secure": true,
                    "integration_id": 12345,
                    "owner": 777,
                    "created_at": "2026-12-28T10:00:00.000000",
                    "currency": "EGP",
                    "error_occured": false,
                    "has_parent_transaction": false,
                    "order": {
                      "id": 555666,
                      "merchant_order_id": "WINHUB-PAY-%d-1735380000"
                    },
                    "source_data": {
                      "pan": "2345",
                      "sub_type": "Visa",
                      "type": "card"
                    }
                  }
                }
                """.formatted(pending, amountCents, success, paymentId);
    }
}
