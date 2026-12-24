package com.winhub.api.security;

import com.winhub.api.auth.entity.User;
import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.Base64;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Stateless HS256 JWT service implemented with JDK crypto (no external JWT library required).
 * Reads signing secret from {@code app.security.jwt.secret} (env: {@code JWT_SECRET}).
 */
@Service
public class JwtService {

    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private static final int MIN_SECRET_BYTES = 32;
    private static final String HEADER_JSON = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";
    private static final Base64.Encoder URL_ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder URL_DECODER = Base64.getUrlDecoder();

    private static final Pattern STRING_CLAIM_PATTERN = Pattern.compile("\"%s\"\\s*:\\s*\"((?:\\\\.|[^\"\\\\])*)\"");
    private static final Pattern LONG_CLAIM_PATTERN = Pattern.compile("\"%s\"\\s*:\\s*(-?\\d+)");

    @Value("${app.security.jwt.secret:}")
    private String jwtSecret;

    @Value("${app.security.jwt.expiration-minutes:60}")
    private long expirationMinutes;

    public JwtService() {
    }

    public String generateToken(User user) {
        if (user == null || user.getEmail() == null || user.getEmail().isBlank()) {
            throw new IllegalArgumentException("User email is required to generate a JWT");
        }
        long nowSeconds = Instant.now().getEpochSecond();
        long expSeconds = nowSeconds + (expirationMinutes * 60L);

        String roleName = user.getRole() != null ? user.getRole().name() : Role.MEMBER.name();
        String payloadJson = "{"
                + "\"sub\":\"" + escapeJson(user.getEmail()) + "\","
                + "\"uid\":" + (user.getId() != null ? user.getId() : 0L) + ","
                + "\"role\":\"" + escapeJson(roleName) + "\","
                + "\"iat\":" + nowSeconds + ","
                + "\"exp\":" + expSeconds
                + "}";

        String encodedHeader = URL_ENCODER.encodeToString(HEADER_JSON.getBytes(StandardCharsets.UTF_8));
        String encodedPayload = URL_ENCODER.encodeToString(payloadJson.getBytes(StandardCharsets.UTF_8));
        String signingInput = encodedHeader + "." + encodedPayload;
        String signature = URL_ENCODER.encodeToString(hmacSha256(signingInput));
        return signingInput + "." + signature;
    }

    public String extractSubject(String token) {
        String payload = verifyAndDecodePayload(token);
        return extractStringClaim(payload, "sub");
    }

    public String extractRole(String token) {
        String payload = verifyAndDecodePayload(token);
        return extractStringClaim(payload, "role");
    }

    public boolean isTokenValid(String token, String expectedSubject) {
        if (token == null || token.isBlank() || expectedSubject == null || expectedSubject.isBlank()) {
            return false;
        }
        try {
            String payload = verifyAndDecodePayload(token);
            String subject = extractStringClaim(payload, "sub");
            Long exp = extractLongClaim(payload, "exp");
            long nowSeconds = Instant.now().getEpochSecond();
            return expectedSubject.equalsIgnoreCase(subject) && exp != null && exp > nowSeconds;
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }

    public long getExpirationMinutes() {
        return expirationMinutes;
    }

    private String verifyAndDecodePayload(String token) {
        if (token == null || token.isBlank()) {
            throw new IllegalArgumentException("JWT token is blank");
        }
        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            throw new IllegalArgumentException("Malformed JWT token");
        }

        String signingInput = parts[0] + "." + parts[1];
        byte[] expectedSig = hmacSha256(signingInput);
        byte[] actualSig;
        try {
            actualSig = URL_DECODER.decode(parts[2]);
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Invalid JWT signature encoding", ex);
        }

        if (!MessageDigest.isEqual(expectedSig, actualSig)) {
            throw new IllegalArgumentException("Invalid JWT signature");
        }

        String header = new String(URL_DECODER.decode(parts[0]), StandardCharsets.UTF_8);
        String alg = extractStringClaim(header, "alg");
        if (!"HS256".equals(alg)) {
            throw new IllegalArgumentException("Unsupported JWT algorithm");
        }

        return new String(URL_DECODER.decode(parts[1]), StandardCharsets.UTF_8);
    }

    private byte[] hmacSha256(String input) {
        byte[] secretBytes = resolveSecretBytes();
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(secretBytes, HMAC_ALGORITHM));
            return mac.doFinal(input.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException | InvalidKeyException ex) {
            throw new IllegalStateException("Failed to compute HMAC-SHA256 signature", ex);
        }
    }

    private byte[] resolveSecretBytes() {
        if (jwtSecret == null || jwtSecret.isBlank()) {
            throw new IllegalStateException("JWT_SECRET environment variable must be configured");
        }
        byte[] keyBytes = jwtSecret.getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < MIN_SECRET_BYTES) {
            throw new IllegalStateException("JWT_SECRET must be at least 32 bytes for HS256");
        }
        return keyBytes;
    }

    private String extractStringClaim(String json, String claim) {
        Pattern pattern = Pattern.compile(STRING_CLAIM_PATTERN.pattern().formatted(Pattern.quote(claim)));
        Matcher matcher = pattern.matcher(json);
        return matcher.find() ? unescapeJson(matcher.group(1)) : null;
    }

    private Long extractLongClaim(String json, String claim) {
        Pattern pattern = Pattern.compile(LONG_CLAIM_PATTERN.pattern().formatted(Pattern.quote(claim)));
        Matcher matcher = pattern.matcher(json);
        return matcher.find() ? Long.parseLong(matcher.group(1)) : null;
    }

    private String escapeJson(String value) {
        return value
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t");
    }

    private String unescapeJson(String value) {
        return value
                .replace("\\\"", "\"")
                .replace("\\\\", "\\")
                .replace("\\n", "\n")
                .replace("\\r", "\r")
                .replace("\\t", "\t");
    }
}
