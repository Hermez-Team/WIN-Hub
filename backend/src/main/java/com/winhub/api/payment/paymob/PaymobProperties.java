package com.winhub.api.payment.paymob;

import java.util.Arrays;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.paymob")
public class PaymobProperties {

    private String baseUrl = "https://accept.paymob.com";
    private String checkoutBaseUrl = "https://accept.paymob.com/unifiedcheckout/";
    private String secretKey = "";
    private String publicKey = "";
    private String hmacSecret = "";
    private String integrationIds = "";
    private String notificationUrl = "";
    private String redirectionUrl = "";
    private String currency = "EGP";

    public boolean isConfigured() {
        return isNonBlank(secretKey)
                && isNonBlank(publicKey)
                && isNonBlank(hmacSecret)
                && !getParsedIntegrationIds().isEmpty();
    }

    public List<Integer> getParsedIntegrationIds() {
        if (!isNonBlank(integrationIds)) {
            return List.of();
        }
        return Arrays.stream(integrationIds.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .map(Integer::valueOf)
                .toList();
    }

    private boolean isNonBlank(String value) {
        return value != null && !value.trim().isEmpty();
    }

    public String getBaseUrl() {
        return baseUrl;
    }

    public void setBaseUrl(String baseUrl) {
        this.baseUrl = baseUrl;
    }

    public String getCheckoutBaseUrl() {
        return checkoutBaseUrl;
    }

    public void setCheckoutBaseUrl(String checkoutBaseUrl) {
        this.checkoutBaseUrl = checkoutBaseUrl;
    }

    public String getSecretKey() {
        return secretKey;
    }

    public void setSecretKey(String secretKey) {
        this.secretKey = secretKey;
    }

    public String getPublicKey() {
        return publicKey;
    }

    public void setPublicKey(String publicKey) {
        this.publicKey = publicKey;
    }

    public String getHmacSecret() {
        return hmacSecret;
    }

    public void setHmacSecret(String hmacSecret) {
        this.hmacSecret = hmacSecret;
    }

    public String getIntegrationIds() {
        return integrationIds;
    }

    public void setIntegrationIds(String integrationIds) {
        this.integrationIds = integrationIds;
    }

    public String getNotificationUrl() {
        return notificationUrl;
    }

    public void setNotificationUrl(String notificationUrl) {
        this.notificationUrl = notificationUrl;
    }

    public String getRedirectionUrl() {
        return redirectionUrl;
    }

    public void setRedirectionUrl(String redirectionUrl) {
        this.redirectionUrl = redirectionUrl;
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }
}
