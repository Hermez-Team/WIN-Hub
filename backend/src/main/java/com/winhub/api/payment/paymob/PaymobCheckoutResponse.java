package com.winhub.api.payment.paymob;

import java.math.BigDecimal;

public record PaymobCheckoutResponse(
        String paymentId,
        String targetType,
        String targetId,
        BigDecimal amountEgp,
        String currency,
        String status,
        String checkoutUrl,
        String intentionId,
        String specialReference
) {
}
