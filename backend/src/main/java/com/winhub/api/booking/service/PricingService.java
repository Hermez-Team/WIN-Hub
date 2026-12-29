package com.winhub.api.booking.service;

import com.winhub.api.space.entity.Space;
import com.winhub.api.space.service.SpaceService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Locale;
import org.springframework.stereotype.Service;

/**
 * Server-side pricing engine implementing SRS FR-203 (hourly rates, 3h/6h bundles)
 * and FR-402 (monthly subscription included seat hours, pod bonus hours, and tier discounts).
 * Never trusts client-computed totals.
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
        return calculate(space, durationHours, useSubscriptionHours, availableSubscriptionHours, null, 0);
    }

    public PriceCalculation calculate(Space space,
                                      int durationHours,
                                      boolean useSubscriptionHours,
                                      int availableSeatHours,
                                      String activeSubscriptionTier,
                                      int availablePodBonusHours) {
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

        // Apply FR-402 subscription included seat hours or bonus Privacy Pod hours
        boolean coveredBySeatHours = "SHARED_SEAT".equals(spaceType) && availableSeatHours >= safeHours;
        boolean coveredByPodBonus = "PRIVACY_POD".equals(spaceType) && availablePodBonusHours >= safeHours;
        if (useSubscriptionHours && (coveredBySeatHours || coveredByPodBonus)) {
            BigDecimal bundleSavings = baseHourlyTotal.subtract(effectiveSubtotal).max(BigDecimal.ZERO)
                    .setScale(2, RoundingMode.HALF_UP);
            return new PriceCalculation(
                    baseHourlyTotal,
                    effectiveSubtotal,
                    bundleSavings,
                    safeHours,
                    BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
            );
        }

        // Apply FR-402 subscription tier percentage discount on paid bookings
        BigDecimal discountPct = resolveTierDiscountPercent(activeSubscriptionTier, spaceType);
        BigDecimal discountedTotal = effectiveSubtotal;
        if (discountPct.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal multiplier = BigDecimal.ONE.subtract(
                    discountPct.divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP));
            discountedTotal = effectiveSubtotal.multiply(multiplier).setScale(2, RoundingMode.HALF_UP);
        }

        BigDecimal totalSavings = baseHourlyTotal.subtract(discountedTotal).max(BigDecimal.ZERO)
                .setScale(2, RoundingMode.HALF_UP);

        return new PriceCalculation(
                baseHourlyTotal,
                discountedTotal,
                totalSavings,
                0,
                discountedTotal
        );
    }

    public static int podBonusHoursForTier(String tier) {
        if (tier == null || tier.isBlank()) {
            return 0;
        }
        return switch (tier.trim().toUpperCase(Locale.ROOT)) {
            case "SILVER" -> 5;
            case "GOLD" -> 12;
            default -> 0;
        };
    }

    public static BigDecimal resolveTierDiscountPercent(String tier, String spaceType) {
        if (tier == null || tier.isBlank() || spaceType == null) {
            return BigDecimal.ZERO;
        }
        String normalizedTier = tier.trim().toUpperCase(Locale.ROOT);
        return switch (normalizedTier) {
            case "BRONZE" -> "SHARED_SEAT".equals(spaceType) ? new BigDecimal("5") : BigDecimal.ZERO;
            case "SILVER" -> ("SHARED_SEAT".equals(spaceType) || "PRIVACY_POD".equals(spaceType))
                    ? new BigDecimal("10")
                    : BigDecimal.ZERO;
            case "GOLD" -> new BigDecimal("15");
            default -> BigDecimal.ZERO;
        };
    }

    private BigDecimal defaultHourlyRate(String spaceType) {
        return switch (spaceType) {
            case "PRIVACY_POD" -> new BigDecimal("30.00");
            case "MEETING_ROOM" -> new BigDecimal("90.00");
            default -> new BigDecimal("15.00");
        };
    }
}
