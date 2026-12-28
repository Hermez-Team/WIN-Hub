package com.winhub.api.exception;

import org.springframework.http.HttpStatus;

public class PaymentGatewayException extends RuntimeException {

    private final String messageKey;
    private final HttpStatus status;

    public PaymentGatewayException(String messageKey, HttpStatus status) {
        super(messageKey);
        this.messageKey = messageKey;
        this.status = status;
    }

    public PaymentGatewayException(String messageKey, HttpStatus status, Throwable cause) {
        super(messageKey, cause);
        this.messageKey = messageKey;
        this.status = status;
    }

    public String getMessageKey() {
        return messageKey;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
