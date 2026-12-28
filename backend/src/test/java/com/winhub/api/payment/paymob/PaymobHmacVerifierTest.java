package com.winhub.api.payment.paymob;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

class PaymobHmacVerifierTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    private static final String SAMPLE_TX_JSON = """
            {
              "id": 98765432,
              "pending": false,
              "amount_cents": 6500,
              "success": true,
              "is_auth": false,
              "is_capture": false,
              "is_standalone_payment": true,
              "is_voided": false,
              "is_refunded": false,
              "is_3d_secure": true,
              "integration_id": 445566,
              "owner": 112233,
              "created_at": "2026-12-28T10:00:00.000000",
              "currency": "EGP",
              "error_occured": false,
              "has_parent_transaction": false,
              "order": {
                "id": 876543,
                "merchant_order_id": "WINHUB-PAY-42-1735380000"
              },
              "source_data": {
                "pan": "2345",
                "sub_type": "MasterCard",
                "type": "card"
              }
            }
            """;

    @Test
    void acceptsValidHmacSha512Signature() throws Exception {
        PaymobProperties props = new PaymobProperties();
        props.setHmacSecret("test-hmac-secret-for-unit-test");
        PaymobHmacVerifier verifier = new PaymobHmacVerifier(props);

        JsonNode obj = objectMapper.readTree(SAMPLE_TX_JSON);
        String concat = verifier.buildConcatenatedTransactionString(obj);
        String expectedHmac = verifier.computeHmacSha512Hex(concat, "test-hmac-secret-for-unit-test");

        assertTrue(verifier.verifyTransactionWebhook(obj, expectedHmac));
        assertTrue(verifier.verifyTransactionWebhook(obj, expectedHmac.toUpperCase()));
    }

    @Test
    void rejectsTamperedPayloadOrInvalidSignature() throws Exception {
        PaymobProperties props = new PaymobProperties();
        props.setHmacSecret("test-hmac-secret-for-unit-test");
        PaymobHmacVerifier verifier = new PaymobHmacVerifier(props);

        JsonNode obj = objectMapper.readTree(SAMPLE_TX_JSON);
        String validHmac = verifier.computeHmacSha512Hex(
                verifier.buildConcatenatedTransactionString(obj),
                "test-hmac-secret-for-unit-test");

        JsonNode tampered = objectMapper.readTree(SAMPLE_TX_JSON.replace("6500", "100"));
        assertFalse(verifier.verifyTransactionWebhook(tampered, validHmac));
        assertFalse(verifier.verifyTransactionWebhook(obj, "deadbeef"));
    }

    @Test
    void failsClosedWhenHmacSecretIsMissing() throws Exception {
        PaymobProperties props = new PaymobProperties();
        props.setHmacSecret("");
        PaymobHmacVerifier verifier = new PaymobHmacVerifier(props);

        JsonNode obj = objectMapper.readTree(SAMPLE_TX_JSON);
        assertFalse(verifier.verifyTransactionWebhook(obj, "any-hmac"));
    }
}
