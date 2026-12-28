package com.winhub.api.booking.dto;

import java.math.BigDecimal;

/**
 * Aligned with frontend {@code BookingRecord} TypeScript interface.
 */
public class BookingResponse {

    private String bookingId;
    private String bookingRef;
    private String userId;
    private String memberName;
    private String memberPhone;
    private String spaceType;
    private String unitLabel;
    private String bookingDate;
    private int startHour;
    private int durationHours;
    private String startTime;
    private String endTime;
    private BigDecimal totalPrice;
    private BigDecimal bundleSavings;
    private int subscriptionHoursUsed;
    private String paymentMethod;
    private String paymentStatus;
    private String paymentRef;
    private String bookingStatus;
    private String qrToken;
    private Integer rating;
    private String ratingComment;
    private String createdAt;

    public BookingResponse() {
    }

    public BookingResponse(String bookingId, String bookingRef, String userId, String memberName,
                           String memberPhone, String spaceType, String unitLabel, String bookingDate,
                           int startHour, int durationHours, String startTime, String endTime,
                           BigDecimal totalPrice, BigDecimal bundleSavings, int subscriptionHoursUsed,
                           String paymentMethod, String paymentStatus, String paymentRef,
                           String bookingStatus, String qrToken, Integer rating,
                           String ratingComment, String createdAt) {
        this.bookingId = bookingId;
        this.bookingRef = bookingRef;
        this.userId = userId;
        this.memberName = memberName;
        this.memberPhone = memberPhone;
        this.spaceType = spaceType;
        this.unitLabel = unitLabel;
        this.bookingDate = bookingDate;
        this.startHour = startHour;
        this.durationHours = durationHours;
        this.startTime = startTime;
        this.endTime = endTime;
        this.totalPrice = totalPrice;
        this.bundleSavings = bundleSavings;
        this.subscriptionHoursUsed = subscriptionHoursUsed;
        this.paymentMethod = paymentMethod;
        this.paymentStatus = paymentStatus;
        this.paymentRef = paymentRef;
        this.bookingStatus = bookingStatus;
        this.qrToken = qrToken;
        this.rating = rating;
        this.ratingComment = ratingComment;
        this.createdAt = createdAt;
    }

    public String getBookingId() {
        return bookingId;
    }

    public String getBookingRef() {
        return bookingRef;
    }

    public String getUserId() {
        return userId;
    }

    public String getMemberName() {
        return memberName;
    }

    public String getMemberPhone() {
        return memberPhone;
    }

    public String getSpaceType() {
        return spaceType;
    }

    public String getUnitLabel() {
        return unitLabel;
    }

    public String getBookingDate() {
        return bookingDate;
    }

    public int getStartHour() {
        return startHour;
    }

    public int getDurationHours() {
        return durationHours;
    }

    public String getStartTime() {
        return startTime;
    }

    public String getEndTime() {
        return endTime;
    }

    public BigDecimal getTotalPrice() {
        return totalPrice;
    }

    public BigDecimal getBundleSavings() {
        return bundleSavings;
    }

    public int getSubscriptionHoursUsed() {
        return subscriptionHoursUsed;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public String getPaymentStatus() {
        return paymentStatus;
    }

    public String getPaymentRef() {
        return paymentRef;
    }

    public String getBookingStatus() {
        return bookingStatus;
    }

    public String getQrToken() {
        return qrToken;
    }

    public Integer getRating() {
        return rating;
    }

    public String getRatingComment() {
        return ratingComment;
    }

    public String getCreatedAt() {
        return createdAt;
    }
}
