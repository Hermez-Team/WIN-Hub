package com.winhub.api.checkin.service;

import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Generates and verifies HMAC-SHA256 signed, time-bound entry QR tokens (FR-301).
 */
@Service
public class QrTokenService {

    private static final Logger log = LoggerFactory.getLogger(QrTokenService.class);
    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final Duration EARLY_CHECKIN_GRACE = Duration.ofMinutes(15);

    @Value("${app.security.qr.signing-secret:}")
    private String qrSigningSecret;

    @Value("${app.security.jwt.secret:}")
    private String jwtSecretFallback;

    @Value("${app.security.qr.token-ttl-minutes:120}")
    private long tokenTtlMinutes;

    private volatile byte[] ephemeralFallbackSecret;

    public QrTokenService() {
    }

    /**
     * Generates a non-scannable unique placeholder stored while a booking is awaiting payment.
     */
    public String generatePendingPlaceholder() {
        return "PENDING-" + UUID.randomUUID();
    }

    /**
     * Generates an HMAC-SHA256 signed entry token valid strictly for the scheduled session window
     * (from 15 minutes before sessionStart until sessionEnd).
     */
    public String generateEntryToken(Integer userId, Integer spaceId, Instant sessionStart, Instant sessionEnd) {
        Instant now = Instant.now();
        Instant effectiveStart = sessionStart != null ? sessionStart.minus(EARLY_CHECKIN_GRACE) : now;
        Instant effectiveEnd = sessionEnd != null ? sessionEnd : now.plusSeconds(tokenTtlMinutes * 60L);

        long nbfEpoch = effectiveStart.getEpochSecond();
        long expEpoch = effectiveEnd.getEpochSecond();
        byte[] nonceBytes = new byte[6];
        SECURE_RANDOM.nextBytes(nonceBytes);
        String nonce = HexFormat.of().formatHex(nonceBytes);

        String payload = "WINQR." + userId + "." + spaceId + "." + nbfEpoch + "." + expEpoch + "." + nonce;
        String sig = computeShortSignature(payload);
        return payload + "." + sig;
    }

    /**
     * Convenience overload defaulting sessionStart to now.
     */
    public String generateEntryToken(Integer userId, Integer spaceId, Instant sessionEnd) {
        return generateEntryToken(userId, spaceId, Instant.now(), sessionEnd);
    }

    public boolean verifyEntryToken(String token) {
        return verifyEntryToken(token, Instant.now());
    }

    public boolean verifyEntryToken(String token, Instant evaluationTime) {
        if (token == null || token.isBlank()) {
            return false;
        }
        String[] parts = token.trim().split("\\.");
        if (!"WINQR".equals(parts[0])) {
            return false;
        }

        long nowEpoch = (evaluationTime != null ? evaluationTime : Instant.now()).getEpochSecond();

        if (parts.length == 7) {
            long nbfEpoch;
            long expEpoch;
            try {
                nbfEpoch = Long.parseLong(parts[3]);
                expEpoch = Long.parseLong(parts[4]);
            } catch (NumberFormatException ex) {
                return false;
            }
            if (nowEpoch < nbfEpoch || nowEpoch > expEpoch) {
                return false;
            }
            String payload = parts[0] + "." + parts[1] + "." + parts[2] + "." + parts[3] + "." + parts[4] + "." + parts[5];
            String expected = computeShortSignature(payload);
            return MessageDigest.isEqual(
                    expected.getBytes(StandardCharsets.UTF_8),
                    parts[6].getBytes(StandardCharsets.UTF_8));
        }

        // Backward-compatible verification for legacy 6-part tokens
        if (parts.length == 6) {
            long expEpoch;
            try {
                expEpoch = Long.parseLong(parts[3]);
            } catch (NumberFormatException ex) {
                return false;
            }
            if (nowEpoch > expEpoch) {
                return false;
            }
            String payload = parts[0] + "." + parts[1] + "." + parts[2] + "." + parts[3] + "." + parts[4];
            String expected = computeShortSignature(payload);
            return MessageDigest.isEqual(
                    expected.getBytes(StandardCharsets.UTF_8),
                    parts[5].getBytes(StandardCharsets.UTF_8));
        }

        return false;
    }

    private String computeShortSignature(String payload) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(resolveSecretBytes(), HMAC_ALGORITHM));
            byte[] full = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(full).substring(0, 22);
        } catch (NoSuchAlgorithmException | InvalidKeyException ex) {
            throw new IllegalStateException("Failed to sign QR token", ex);
        }
    }

    private byte[] resolveSecretBytes() {
        if (qrSigningSecret != null && !qrSigningSecret.isBlank()) {
            return qrSigningSecret.getBytes(StandardCharsets.UTF_8);
        }
        if (jwtSecretFallback != null && !jwtSecretFallback.isBlank()) {
            return jwtSecretFallback.getBytes(StandardCharsets.UTF_8);
        }
        if (ephemeralFallbackSecret == null) {
            synchronized (this) {
                if (ephemeralFallbackSecret == null) {
                    log.warn("QR_SIGNING_SECRET is not configured; generating ephemeral instance-isolated signing key");
                    byte[] random = new byte[32];
                    SECURE_RANDOM.nextBytes(random);
                    ephemeralFallbackSecret = random;
                }
            }
        }
        return ephemeralFallbackSecret;
    }
}
