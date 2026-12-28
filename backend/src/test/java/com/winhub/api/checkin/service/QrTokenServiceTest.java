package com.winhub.api.checkin.service;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;
import org.junit.jupiter.api.Test;

class QrTokenServiceTest {

    @Test
    void generatedTokenVerifiesAndTamperedTokenIsRejected() {
        QrTokenService service = new QrTokenService();
        String token = service.generateEntryToken(1, 2, Instant.now().plusSeconds(3600));

        assertTrue(token.startsWith("WINQR.1.2."));
        assertTrue(service.verifyEntryToken(token));
        assertFalse(service.verifyEntryToken(token + "x"));
        assertFalse(service.verifyEntryToken("WINQR.1.2.1000.deadbeef.invalidsig"));
        assertFalse(service.verifyEntryToken(""));
    }
}
