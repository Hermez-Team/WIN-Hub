package com.winhub.api.booking.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.when;

import com.winhub.api.auth.entity.User;
import com.winhub.api.auth.repository.UserRepository;
import com.winhub.api.booking.dto.BookingRequest;
import com.winhub.api.booking.dto.BookingResponse;
import com.winhub.api.booking.entity.Booking;
import com.winhub.api.booking.repository.BookingRepository;
import com.winhub.api.checkin.service.QrTokenService;
import com.winhub.api.exception.ConflictException;
import com.winhub.api.payment.entity.Payment;
import com.winhub.api.payment.repository.PaymentRepository;
import com.winhub.api.payment.repository.SubscriptionRepository;
import com.winhub.api.security.Role;
import com.winhub.api.space.entity.Space;
import com.winhub.api.space.repository.SpaceRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class BookingServiceConcurrencyTest {

    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private SpaceRepository spaceRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private PaymentRepository paymentRepository;
    @Mock
    private SubscriptionRepository subscriptionRepository;
    @Mock
    private QrTokenService qrTokenService;

    private BookingService bookingService;

    @BeforeEach
    void setUp() {
        bookingService = new BookingService(
                bookingRepository,
                spaceRepository,
                userRepository,
                paymentRepository,
                subscriptionRepository,
                new PricingService(),
                qrTokenService
        );
    }

    @Test
    void createBookingAcquiresPessimisticLockBeforeCheckingOverlap() {
        User user = buildUser();
        Space space = buildSpace(1, 2);

        when(userRepository.findByEmailIgnoreCaseOrPhone("member@winhub.test", "member@winhub.test"))
                .thenReturn(Optional.of(user));
        when(spaceRepository.findAllByOrderByIdAsc()).thenReturn(List.of(space));
        when(spaceRepository.findByIdForUpdate(1)).thenReturn(Optional.of(space));
        when(bookingRepository.countActiveOverlappingForSpace(eq(1), any(Instant.class), any(Instant.class)))
                .thenReturn(1L);
        when(subscriptionRepository.findFirstByUserIdAndStatusIgnoreCaseOrderByEndDateDesc(1, "active"))
                .thenReturn(Optional.empty());
        when(qrTokenService.generateEntryToken(eq(1), eq(1), any(Instant.class))).thenReturn("WINQR.1.1.999.abc.sig");
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> {
            Booking b = inv.getArgument(0);
            b.setId(100);
            return b;
        });
        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> {
            Payment p = inv.getArgument(0);
            p.setId(200);
            return p;
        });

        BookingResponse response = bookingService.createBooking("member@winhub.test", buildRequest());

        assertEquals("100", response.getBookingId());
        InOrder order = inOrder(spaceRepository, bookingRepository);
        order.verify(spaceRepository).findByIdForUpdate(1);
        order.verify(bookingRepository).countActiveOverlappingForSpace(eq(1), any(Instant.class), any(Instant.class));
        order.verify(bookingRepository).save(any(Booking.class));
    }

    @Test
    void createBookingThrowsConflictWhenLockedSpaceIsAtCapacity() {
        User user = buildUser();
        Space space = buildSpace(1, 2);

        when(userRepository.findByEmailIgnoreCaseOrPhone("member@winhub.test", "member@winhub.test"))
                .thenReturn(Optional.of(user));
        when(spaceRepository.findAllByOrderByIdAsc()).thenReturn(List.of(space));
        when(spaceRepository.findByIdForUpdate(1)).thenReturn(Optional.of(space));
        when(bookingRepository.countActiveOverlappingForSpace(eq(1), any(Instant.class), any(Instant.class)))
                .thenReturn(2L);

        assertThrows(ConflictException.class,
                () -> bookingService.createBooking("member@winhub.test", buildRequest()));
    }

    private User buildUser() {
        User user = new User();
        user.setId(1);
        user.setFullName("Test Member");
        user.setEmail("member@winhub.test");
        user.setPhone("01012345678");
        user.setRole(Role.MEMBER);
        return user;
    }

    private Space buildSpace(int id, int capacity) {
        Space space = new Space();
        space.setId(id);
        space.setSpaceName("Meeting Rooms");
        space.setSpaceType("MEETING_ROOM");
        space.setCapacity(capacity);
        space.setHourlyRate(new BigDecimal("90.00"));
        space.setStatus("available");
        return space;
    }

    private BookingRequest buildRequest() {
        BookingRequest req = new BookingRequest();
        req.setSpaceType("MEETING_ROOM");
        req.setBookingDate("2026-12-30");
        req.setStartHour(12);
        req.setDurationHours(2);
        req.setPaymentMethod("WALLET");
        return req;
    }
}
