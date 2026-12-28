package com.winhub.api.booking.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.winhub.api.space.entity.Space;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class PricingServiceTest {

    private final PricingService pricingService = new PricingService();

    @Test
    void sharedSeatBundlesMatchSrsRules() {
        Space shared = new Space();
        shared.setSpaceType("SHARED_SEAT");
        shared.setHourlyRate(new BigDecimal("15.00"));
        shared.setBundle3hrRate(new BigDecimal("40.00"));
        shared.setBundle6hrRate(new BigDecimal("65.00"));

        var oneHour = pricingService.calculate(shared, 1, false, 0);
        assertEquals(new BigDecimal("15.00"), oneHour.totalPrice());
        assertEquals(new BigDecimal("0.00"), oneHour.bundleSavings());

        var threeHours = pricingService.calculate(shared, 3, false, 0);
        assertEquals(new BigDecimal("40.00"), threeHours.totalPrice());
        assertEquals(new BigDecimal("5.00"), threeHours.bundleSavings());

        var sixHours = pricingService.calculate(shared, 6, false, 0);
        assertEquals(new BigDecimal("65.00"), sixHours.totalPrice());
        assertEquals(new BigDecimal("25.00"), sixHours.bundleSavings());

        var subCovered = pricingService.calculate(shared, 3, true, 10);
        assertEquals(new BigDecimal("0.00"), subCovered.totalPrice());
        assertEquals(3, subCovered.subscriptionHoursUsed());
    }

    @Test
    void privacyPodAndMeetingRoomRatesMatchSrs() {
        Space pod = new Space();
        pod.setSpaceType("PRIVACY_POD");
        pod.setHourlyRate(new BigDecimal("30.00"));

        var pod2h = pricingService.calculate(pod, 2, true, 25);
        assertEquals(new BigDecimal("60.00"), pod2h.totalPrice());
        assertEquals(0, pod2h.subscriptionHoursUsed());

        Space room = new Space();
        room.setSpaceType("MEETING_ROOM");
        room.setHourlyRate(new BigDecimal("90.00"));

        var room3h = pricingService.calculate(room, 3, false, 0);
        assertEquals(new BigDecimal("270.00"), room3h.totalPrice());
    }
}
