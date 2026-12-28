package com.winhub.api.space.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * Aligned with frontend {@code SpaceResource} TypeScript interface.
 */
public class SpaceResponse {

    private String resourceId;
    private String spaceType;
    private String nameAr;
    private String nameEn;
    private String shortDescAr;
    private String shortDescEn;
    private int capacity;
    private int availableNow;
    private BigDecimal hourlyRate;
    private BigDecimal bundle3h;
    private BigDecimal bundle6h;
    private List<String> perksAr;
    private List<String> perksEn;
    private String imageUrl;

    public SpaceResponse() {
    }

    public SpaceResponse(String resourceId, String spaceType, String nameAr, String nameEn,
                         String shortDescAr, String shortDescEn, int capacity, int availableNow,
                         BigDecimal hourlyRate, BigDecimal bundle3h, BigDecimal bundle6h,
                         List<String> perksAr, List<String> perksEn, String imageUrl) {
        this.resourceId = resourceId;
        this.spaceType = spaceType;
        this.nameAr = nameAr;
        this.nameEn = nameEn;
        this.shortDescAr = shortDescAr;
        this.shortDescEn = shortDescEn;
        this.capacity = capacity;
        this.availableNow = availableNow;
        this.hourlyRate = hourlyRate;
        this.bundle3h = bundle3h;
        this.bundle6h = bundle6h;
        this.perksAr = perksAr;
        this.perksEn = perksEn;
        this.imageUrl = imageUrl;
    }

    public String getResourceId() {
        return resourceId;
    }

    public String getSpaceType() {
        return spaceType;
    }

    public String getNameAr() {
        return nameAr;
    }

    public String getNameEn() {
        return nameEn;
    }

    public String getShortDescAr() {
        return shortDescAr;
    }

    public String getShortDescEn() {
        return shortDescEn;
    }

    public int getCapacity() {
        return capacity;
    }

    public int getAvailableNow() {
        return availableNow;
    }

    public BigDecimal getHourlyRate() {
        return hourlyRate;
    }

    public BigDecimal getBundle3h() {
        return bundle3h;
    }

    public BigDecimal getBundle6h() {
        return bundle6h;
    }

    public List<String> getPerksAr() {
        return perksAr;
    }

    public List<String> getPerksEn() {
        return perksEn;
    }

    public String getImageUrl() {
        return imageUrl;
    }
}
