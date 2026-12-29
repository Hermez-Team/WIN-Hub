package com.winhub.api.checkin.service;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class QrTokenServiceTest {

    @Test
    void generatedTokenVerifiesWithinSessionWindowAndRejectsOutsideWindow() {
        QrTokenService service = new QrTokenService();
        Instant sessionStart = Instant.now().plus(Duration.ofHours(2));
        Instant sessionEnd = sessionStart.plus(Duration.ofHours(3));
        String token = service.generateEntryToken(1, 2, sessionStart, sessionEnd);

        assertTrue(token.startsWith("WINQR.1.2."));
        // Too early (more than 15 minutes before start)
        assertFalse(service.verifyEntryToken(token, sessionStart.minus(Duration.ofMinutes(20))));
        // Valid inside 15-minute early arrival grace window
        assertTrue(service.verifyEntryToken(token, sessionStart.minus(Duration.ofMinutes(10))));
        // Valid during session
        assertTrue(service.verifyEntryToken(token, sessionStart.plus(Duration.ofHours(1))));
        // Expired after session end
        assertFalse(service.verifyEntryToken(token, sessionEnd.plus(Duration.ofSeconds(10))));
        // Tampered or pending placeholder rejected
        assertFalse(service.verifyEntryToken(token + "x", sessionStart));
        assertFalse(service.verifyEntryToken(service.generatePendingPlaceholder(), sessionStart));
        assertFalse(service.verifyEntryToken(""));
    }
}
