package com.winhub.api.booking.service;

import com.winhub.api.space.entity.Space;
import com.winhub.api.space.service.SpaceService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import org.springframework.stereotype.Service;

/**
 * Server-side pricing engine implementing SRS FR-203 (hourly rates, 3h/6h bundles,
 * and monthly subscription included seat hours). Never trusts client-computed totals.
 */
@Service
public class PricingService {

    public record PriceCalculation(
            BigDecimal baseHourlyTotal,
            BigDecimal effectiveSubtotal,
            BigDecimal bundleSavings,
            int subscriptionHoursUsed,
            BigDecimal totalPrice
    ) {
    }

    public PriceCalculation calculate(Space space,
                                      int durationHours,
                                      boolean useSubscriptionHours,
                                      int availableSubscriptionHours) {
        int safeHours = Math.max(1, Math.min(15, durationHours));
        String spaceType = SpaceService.normalizeSpaceType(space.getSpaceType());
        BigDecimal hourlyRate = space.getHourlyRate() != null
                ? space.getHourlyRate()
                : defaultHourlyRate(spaceType);

        BigDecimal baseHourlyTotal = hourlyRate.multiply(BigDecimal.valueOf(safeHours))
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal effectiveSubtotal = baseHourlyTotal;

        if ("SHARED_SEAT".equals(spaceType)) {
            BigDecimal bundle6h = space.getBundle6hrRate();
            BigDecimal bundle3h = space.getBundle3hrRate();

            if (safeHours >= 6 && bundle6h != null) {
                int bundles = safeHours / 6;
                int remainder = safeHours % 6;
                BigDecimal remainderCost = (remainder == 3 && bundle3h != null)
                        ? bundle3h
                        : hourlyRate.multiply(BigDecimal.valueOf(remainder));
                effectiveSubtotal = bundle6h.multiply(BigDecimal.valueOf(bundles))
                        .add(remainderCost)
                        .setScale(2, RoundingMode.HALF_UP);
            } else if (safeHours >= 3 && bundle3h != null) {
                int bundles = safeHours / 3;
                int remainder = safeHours % 3;
                effectiveSubtotal = bundle3h.multiply(BigDecimal.valueOf(bundles))
                        .add(hourlyRate.multiply(BigDecimal.valueOf(remainder)))
                        .setScale(2, RoundingMode.HALF_UP);
            }
        }

        BigDecimal bundleSavings = baseHourlyTotal.subtract(effectiveSubtotal).max(BigDecimal.ZERO)
                .setScale(2, RoundingMode.HALF_UP);

        boolean canUseSubscription = "SHARED_SEAT".equals(spaceType) && availableSubscriptionHours >= safeHours;
        if (useSubscriptionHours && canUseSubscription) {
            return new PriceCalculation(
                    baseHourlyTotal,
                    effectiveSubtotal,
                    bundleSavings,
                    safeHours,
                    BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
            );
        }

        return new PriceCalculation(
                baseHourlyTotal,
                effectiveSubtotal,
                bundleSavings,
                0,
                effectiveSubtotal
        );
    }

    private BigDecimal defaultHourlyRate(String spaceType) {
        return switch (spaceType) {
            case "PRIVACY_POD" -> new BigDecimal("30.00");
            case "MEETING_ROOM" -> new BigDecimal("90.00");
            default -> new BigDecimal("15.00");
        };
    }
}
