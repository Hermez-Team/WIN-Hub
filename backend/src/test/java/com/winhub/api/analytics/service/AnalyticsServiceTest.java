package com.winhub.api.analytics.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

import com.winhub.api.analytics.dto.AnalyticsReportResponse;
import com.winhub.api.booking.entity.Booking;
import com.winhub.api.booking.repository.BookingRepository;
import com.winhub.api.event.repository.EventRegistrationRepository;
import com.winhub.api.event.repository.EventRepository;
import com.winhub.api.exception.BadRequestException;
import com.winhub.api.inventory.repository.InventoryItemRepository;
import com.winhub.api.payment.repository.PaymentRepository;
import com.winhub.api.space.entity.Space;
import com.winhub.api.space.repository.SpaceRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class AnalyticsServiceTest {

    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private PaymentRepository paymentRepository;
    @Mock
    private SpaceRepository spaceRepository;
    @Mock
    private EventRepository eventRepository;
    @Mock
    private EventRegistrationRepository eventRegistrationRepository;
    @Mock
    private InventoryItemRepository inventoryItemRepository;

    private AnalyticsService analyticsService;

    @BeforeEach
    void setUp() {
        analyticsService = new AnalyticsService(
                bookingRepository,
                paymentRepository,
                spaceRepository,
                eventRepository,
                eventRegistrationRepository,
                inventoryItemRepository
        );
    }

    @Test
    void filtersByDateRangeAndSpaceType() {
        Space pod = new Space();
        pod.setId(1);
        pod.setSpaceType("PRIVACY_POD");
        pod.setCapacity(6);

        Space room = new Space();
        room.setId(2);
        room.setSpaceType("MEETING_ROOM");
        room.setCapacity(2);

        Booking decPod = new Booking();
        decPod.setSpace(pod);
        decPod.setStartTime(Instant.parse("2026-12-10T10:00:00Z"));
        decPod.setEndTime(Instant.parse("2026-12-10T12:00:00Z"));
        decPod.setTotalPrice(new BigDecimal("60.00"));
        decPod.setStatus("confirmed");

        Booking novRoom = new Booking();
        novRoom.setSpace(room);
        novRoom.setStartTime(Instant.parse("2026-11-10T10:00:00Z"));
        novRoom.setEndTime(Instant.parse("2026-11-10T12:00:00Z"));
        novRoom.setTotalPrice(new BigDecimal("180.00"));
        novRoom.setStatus("confirmed");

        when(bookingRepository.findAllByOrderByStartTimeDesc()).thenReturn(List.of(decPod, novRoom));
        when(paymentRepository.findAllByOrderByPaidAtDesc()).thenReturn(List.of());
        when(spaceRepository.findAllByOrderByIdAsc()).thenReturn(List.of(pod, room));
        when(inventoryItemRepository.findAllByOrderByIdAsc()).thenReturn(List.of());
        when(eventRepository.findAllByOrderByEventDateAsc()).thenReturn(List.of());

        AnalyticsReportResponse filtered = analyticsService.getSnapshot("2026-12-01", "2026-12-31", "PRIVACY_POD");

        assertEquals(1, filtered.getTotalBookings());
        assertEquals(60.0, filtered.getTotalBookingRev());
        assertEquals(6, filtered.getTotalUnits());
    }

    @Test
    void rejectsInvertedDateRange() {
        assertThrows(BadRequestException.class,
                () -> analyticsService.getSnapshot("2026-12-31", "2026-12-01", null));
    }
}
