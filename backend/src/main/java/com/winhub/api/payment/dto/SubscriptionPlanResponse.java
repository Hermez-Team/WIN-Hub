package com.winhub.api.payment.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * Aligned with frontend {@code SubscriptionPlan} TypeScript interface.
 */
public class SubscriptionPlanResponse {

    private Integer id;
    private String planId;
    private String name;
    private String taglineAr;
    private String taglineEn;
    private BigDecimal monthlyPrice;
    private int includedSeatHours;
    private int podBonusHours;
    private boolean popular;
    private List<String> perksAr;
    private List<String> perksEn;

    public SubscriptionPlanResponse() {
    }

    public SubscriptionPlanResponse(String planId, String name, String taglineAr, String taglineEn,
                                    BigDecimal monthlyPrice, int includedSeatHours, int podBonusHours,
                                    boolean popular, List<String> perksAr, List<String> perksEn) {
        this(null, planId, name, taglineAr, taglineEn, monthlyPrice, includedSeatHours, podBonusHours, popular, perksAr, perksEn);
    }

    public SubscriptionPlanResponse(Integer id, String planId, String name, String taglineAr, String taglineEn,
                                    BigDecimal monthlyPrice, int includedSeatHours, int podBonusHours,
                                    boolean popular, List<String> perksAr, List<String> perksEn) {
        this.id = id;
        this.planId = planId;
        this.name = name;
        this.taglineAr = taglineAr;
        this.taglineEn = taglineEn;
        this.monthlyPrice = monthlyPrice;
        this.includedSeatHours = includedSeatHours;
        this.podBonusHours = podBonusHours;
        this.popular = popular;
        this.perksAr = perksAr;
        this.perksEn = perksEn;
    }

    public Integer getId() {
        return id;
    }

    public String getPlanId() {
        return planId;
    }

    public String getName() {
        return name;
    }

    public String getTaglineAr() {
        return taglineAr;
    }

    public String getTaglineEn() {
        return taglineEn;
    }

    public BigDecimal getMonthlyPrice() {
        return monthlyPrice;
    }

    public int getIncludedSeatHours() {
        return includedSeatHours;
    }

    public int getPodBonusHours() {
        return podBonusHours;
    }

    public boolean isPopular() {
        return popular;
    }

    public List<String> getPerksAr() {
        return perksAr;
    }

    public List<String> getPerksEn() {
        return perksEn;
    }
}
