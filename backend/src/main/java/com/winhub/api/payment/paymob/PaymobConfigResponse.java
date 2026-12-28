package com.winhub.api.payment.paymob;

import java.util.List;

public record PaymobConfigResponse(
        boolean enabled,
        String provider,
        String currency,
        List<String> supportedChannels
) {
}
