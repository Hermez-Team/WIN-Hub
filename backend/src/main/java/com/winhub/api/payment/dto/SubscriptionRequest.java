package com.winhub.api.payment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public class SubscriptionRequest {

    @NotBlank(message = "{validation.required}")
    @Pattern(regexp = "^(BRONZE|SILVER|GOLD)$", message = "{common.bad_request}")
    private String tier;

    public SubscriptionRequest() {
    }

    public SubscriptionRequest(String tier) {
        this.tier = tier;
    }

    public String getTier() {
        return tier;
    }

    public void setTier(String tier) {
        this.tier = tier;
    }
}
