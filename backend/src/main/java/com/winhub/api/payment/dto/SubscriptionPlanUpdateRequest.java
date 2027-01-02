package com.winhub.api.payment.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.math.BigDecimal;

public class SubscriptionPlanUpdateRequest {

    @DecimalMin(value = "0.00", message = "{common.bad_request}")
    @Digits(integer = 8, fraction = 2, message = "{common.bad_request}")
    private BigDecimal monthlyPrice;

    @Min(value = 0, message = "{common.bad_request}")
    @Max(value = 744, message = "{common.bad_request}")
    private Integer includedSeatHours;

    public SubscriptionPlanUpdateRequest() {
    }

    public SubscriptionPlanUpdateRequest(BigDecimal monthlyPrice, Integer includedSeatHours) {
        this.monthlyPrice = monthlyPrice;
        this.includedSeatHours = includedSeatHours;
    }

    public BigDecimal getMonthlyPrice() {
        return monthlyPrice;
    }

    public void setMonthlyPrice(BigDecimal monthlyPrice) {
        this.monthlyPrice = monthlyPrice;
    }

    public Integer getIncludedSeatHours() {
        return includedSeatHours;
    }

    public void setIncludedSeatHours(Integer includedSeatHours) {
        this.includedSeatHours = includedSeatHours;
    }
}
