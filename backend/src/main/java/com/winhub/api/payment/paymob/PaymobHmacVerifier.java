package com.winhub.api.payment.paymob;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Locale;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * Verifies Paymob Egypt Transaction Processed Callback HMAC-SHA512 signatures.
 * Concatenates the 20 Paymob transaction fields in strict sequential order and
 * performs a constant-time comparison against the incoming hex digest.
 */
@Component
public class PaymobHmacVerifier {

    private static final String HMAC_ALGORITHM = "HmacSHA512";

    private final PaymobProperties properties;

    public PaymobHmacVerifier(PaymobProperties properties) {
        this.properties = properties;
    }

    public boolean verifyTransactionWebhook(JsonNode transactionObj, String providedHmac) {
        String secret = properties.getHmacSecret();
        if (secret == null || secret.isBlank() || providedHmac == null || providedHmac.isBlank() || transactionObj == null) {
            return false;
        }

        String concatenated = buildConcatenatedTransactionString(transactionObj);
        String expectedHex = computeHmacSha512Hex(concatenated, secret);
        String normalizedProvided = providedHmac.trim().toLowerCase(Locale.ROOT);

        return MessageDigest.isEqual(
                expectedHex.getBytes(StandardCharsets.UTF_8),
                normalizedProvided.getBytes(StandardCharsets.UTF_8));
    }

    String buildConcatenatedTransactionString(JsonNode obj) {
        JsonNode order = obj.path("order");
        JsonNode sourceData = obj.path("source_data");

        StringBuilder sb = new StringBuilder(256);
        sb.append(valueAsString(obj.path("amount_cents")));
        sb.append(valueAsString(obj.path("created_at")));
        sb.append(valueAsString(obj.path("currency")));
        sb.append(valueAsString(obj.path("error_occured")));
        sb.append(valueAsString(obj.path("has_parent_transaction")));
        sb.append(valueAsString(obj.path("id")));
        sb.append(valueAsString(obj.path("integration_id")));
        sb.append(valueAsString(obj.path("is_3d_secure")));
        sb.append(valueAsString(obj.path("is_auth")));
        sb.append(valueAsString(obj.path("is_capture")));
        sb.append(valueAsString(obj.path("is_refunded")));
        sb.append(valueAsString(obj.path("is_standalone_payment")));
        sb.append(valueAsString(obj.path("is_voided")));
        sb.append(valueAsString(order.path("id")));
        sb.append(valueAsString(obj.path("owner")));
        sb.append(valueAsString(obj.path("pending")));
        sb.append(valueAsString(sourceData.path("pan")));
        sb.append(valueAsString(sourceData.path("sub_type")));
        sb.append(valueAsString(sourceData.path("type")));
        sb.append(valueAsString(obj.path("success")));
        return sb.toString();
    }

    String computeHmacSha512Hex(String payload, String secret) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            SecretKeySpec keySpec = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), HMAC_ALGORITHM);
            mac.init(keySpec);
            byte[] digest = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("Unable to compute Paymob HMAC-SHA512 signature", ex);
        }
    }

    private String valueAsString(JsonNode node) {
        if (node == null || node.isMissingNode() || node.isNull()) {
            return "";
        }
        if (node.isBoolean()) {
            return node.booleanValue() ? "true" : "false";
        }
        return node.asString();
    }
}
