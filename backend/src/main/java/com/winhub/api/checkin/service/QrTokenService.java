package com.winhub.api.checkin.service;

import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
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

    @Value("${app.security.qr.signing-secret:}")
    private String qrSigningSecret;

    @Value("${app.security.jwt.secret:}")
    private String jwtSecretFallback;

    @Value("${app.security.qr.token-ttl-minutes:120}")
    private long tokenTtlMinutes;

    private volatile byte[] ephemeralFallbackSecret;

    public QrTokenService() {
    }

    public String generateEntryToken(Integer userId, Integer spaceId, Instant sessionEnd) {
        long expEpoch = (sessionEnd != null ? sessionEnd : Instant.now().plusSeconds(tokenTtlMinutes * 60L))
                .plusSeconds(tokenTtlMinutes * 60L)
                .getEpochSecond();
        byte[] nonceBytes = new byte[6];
        SECURE_RANDOM.nextBytes(nonceBytes);
        String nonce = HexFormat.of().formatHex(nonceBytes);

        String payload = "WINQR." + userId + "." + spaceId + "." + expEpoch + "." + nonce;
        String sig = computeShortSignature(payload);
        return payload + "." + sig;
    }

    public boolean verifyEntryToken(String token) {
        if (token == null || token.isBlank()) {
            return false;
        }
        String[] parts = token.trim().split("\\.");
        if (parts.length != 6 || !"WINQR".equals(parts[0])) {
            return false;
        }
        long expEpoch;
        try {
            expEpoch = Long.parseLong(parts[3]);
        } catch (NumberFormatException ex) {
            return false;
        }
        if (Instant.now().getEpochSecond() > expEpoch) {
            return false;
        }
        String payload = parts[0] + "." + parts[1] + "." + parts[2] + "." + parts[3] + "." + parts[4];
        String expected = computeShortSignature(payload);
        return MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                parts[5].getBytes(StandardCharsets.UTF_8)
        );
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
