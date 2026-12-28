package com.winhub.api.payment.paymob;

import com.winhub.api.exception.PaymentGatewayException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tools.jackson.databind.JsonNode;

@Component
public class PaymobClient {

    private static final Logger log = LoggerFactory.getLogger(PaymobClient.class);

    private final PaymobProperties properties;
    private final RestClient restClient;

    public PaymobClient(PaymobProperties properties) {
        this.properties = properties;
        this.restClient = RestClient.builder().build();
    }

    public IntentionResult createIntention(IntentionCommand command) {
        if (!properties.isConfigured()) {
            throw new PaymentGatewayException("payment.gateway_not_configured", HttpStatus.SERVICE_UNAVAILABLE);
        }

        String endpoint = trimTrailingSlash(properties.getBaseUrl()) + "/v1/intention/";
        Map<String, Object> body = buildIntentionBody(command);

        try {
            JsonNode response = restClient.post()
                    .uri(endpoint)
                    .header(HttpHeaders.AUTHORIZATION, "Token " + properties.getSecretKey().trim())
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(JsonNode.class);

            if (response == null) {
                throw new PaymentGatewayException("payment.gateway_unavailable", HttpStatus.BAD_GATEWAY);
            }

            String clientSecret = response.path("client_secret").asString("");
            String intentionId = response.path("id").asString("");
            String intentionOrderId = response.path("intention_order_id").asString("");

            if (clientSecret.isBlank()) {
                log.error("Paymob Intention API response missing client_secret for reference {}", command.specialReference());
                throw new PaymentGatewayException("payment.gateway_unavailable", HttpStatus.BAD_GATEWAY);
            }

            String checkoutUrl = buildUnifiedCheckoutUrl(clientSecret);
            return new IntentionResult(intentionId, clientSecret, intentionOrderId, checkoutUrl);
        } catch (PaymentGatewayException ex) {
            throw ex;
        } catch (RestClientException ex) {
            log.error("Paymob Intention API call failed for reference {}", command.specialReference(), ex);
            throw new PaymentGatewayException("payment.gateway_unavailable", HttpStatus.BAD_GATEWAY, ex);
        }
    }

    private Map<String, Object> buildIntentionBody(IntentionCommand command) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("name", command.itemName());
        item.put("amount", command.amountCents());
        item.put("description", command.itemDescription());
        item.put("quantity", 1);

        Map<String, Object> billingData = new LinkedHashMap<>();
        billingData.put("first_name", command.firstName());
        billingData.put("last_name", command.lastName());
        billingData.put("phone_number", command.phoneNumber());
        billingData.put("email", command.email());
        billingData.put("apartment", "NA");
        billingData.put("floor", "NA");
        billingData.put("street", "Sadat City");
        billingData.put("building", "NA");
        billingData.put("shipping_method", "NA");
        billingData.put("postal_code", "32897");
        billingData.put("city", "Sadat City");
        billingData.put("country", "EG");
        billingData.put("state", "Monufia");

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("amount", command.amountCents());
        payload.put("currency", properties.getCurrency());
        payload.put("payment_methods", properties.getParsedIntegrationIds());
        payload.put("items", List.of(item));
        payload.put("billing_data", billingData);
        payload.put("special_reference", command.specialReference());

        if (properties.getNotificationUrl() != null && !properties.getNotificationUrl().isBlank()) {
            payload.put("notification_url", properties.getNotificationUrl().trim());
        }
        if (command.redirectionUrl() != null && !command.redirectionUrl().isBlank()) {
            payload.put("redirection_url", command.redirectionUrl().trim());
        }
        return payload;
    }

    private String buildUnifiedCheckoutUrl(String clientSecret) {
        String base = properties.getCheckoutBaseUrl();
        if (base == null || base.isBlank()) {
            base = "https://accept.paymob.com/unifiedcheckout/";
        }
        String separator = base.contains("?") ? "&" : "?";
        return base
                + separator
                + "publicKey=" + URLEncoder.encode(properties.getPublicKey().trim(), StandardCharsets.UTF_8)
                + "&clientSecret=" + URLEncoder.encode(clientSecret, StandardCharsets.UTF_8);
    }

    private String trimTrailingSlash(String url) {
        if (url == null || url.isBlank()) {
            return "https://accept.paymob.com";
        }
        return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
    }

    public record IntentionCommand(
            int amountCents,
            String specialReference,
            String itemName,
            String itemDescription,
            String firstName,
            String lastName,
            String email,
            String phoneNumber,
            String redirectionUrl
    ) {
    }

    public record IntentionResult(
            String intentionId,
            String clientSecret,
            String intentionOrderId,
            String checkoutUrl
    ) {
    }
}
