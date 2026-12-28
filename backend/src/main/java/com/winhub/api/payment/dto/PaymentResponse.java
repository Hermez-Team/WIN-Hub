package com.winhub.api.payment.dto;

import java.math.BigDecimal;

/**
 * Digital payment receipt DTO (FR-404).
 */
public class PaymentResponse {

    private String paymentId;
    private String receiptRef;
    private String targetType;
    private String targetId;
    private BigDecimal amount;
    private String currency;
    private String method;
    private String status;
    private String paidAt;

    public PaymentResponse() {
    }

    public PaymentResponse(String paymentId, String receiptRef, String targetType, String targetId,
                           BigDecimal amount, String currency, String method, String status, String paidAt) {
        this.paymentId = paymentId;
        this.receiptRef = receiptRef;
        this.targetType = targetType;
        this.targetId = targetId;
        this.amount = amount;
        this.currency = currency;
        this.method = method;
        this.status = status;
        this.paidAt = paidAt;
    }

    public String getPaymentId() {
        return paymentId;
    }

    public String getReceiptRef() {
        return receiptRef;
    }

    public String getTargetType() {
        return targetType;
    }

    public String getTargetId() {
        return targetId;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public String getCurrency() {
        return currency;
    }

    public String getMethod() {
        return method;
    }

    public String getStatus() {
        return status;
    }

    public String getPaidAt() {
        return paidAt;
    }
}
