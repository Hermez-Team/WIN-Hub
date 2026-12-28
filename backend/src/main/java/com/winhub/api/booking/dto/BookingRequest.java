package com.winhub.api.booking.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Aligned with frontend {@code CreateBookingPayload}.
 */
public class BookingRequest {

    @Size(max = 50)
    private String userId;

    @Size(max = 150)
    private String memberName;

    @Size(max = 30)
    private String memberPhone;

    @NotBlank(message = "{validation.required}")
    @Pattern(regexp = "^(SHARED_SEAT|PRIVACY_POD|MEETING_ROOM)$", message = "{common.bad_request}")
    private String spaceType;

    @NotBlank(message = "{validation.required}")
    @Pattern(regexp = "^\\d{4}-\\d{2}-\\d{2}$", message = "{common.bad_request}")
    private String bookingDate;

    @NotNull(message = "{validation.required}")
    @Min(9)
    @Max(23)
    private Integer startHour;

    @NotNull(message = "{validation.required}")
    @Min(1)
    @Max(15)
    private Integer durationHours;

    @NotBlank(message = "{validation.required}")
    @Pattern(regexp = "^(PAYMOB|CARD|WALLET|MOBILE_WALLET|INSTAPAY|FAWRY|CASH|SUBSCRIPTION)$", message = "{common.bad_request}")
    private String paymentMethod;

    private boolean useSubscriptionHours;

    public BookingRequest() {
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public String getMemberName() {
        return memberName;
    }

    public void setMemberName(String memberName) {
        this.memberName = memberName;
    }

    public String getMemberPhone() {
        return memberPhone;
    }

    public void setMemberPhone(String memberPhone) {
        this.memberPhone = memberPhone;
    }

    public String getSpaceType() {
        return spaceType;
    }

    public void setSpaceType(String spaceType) {
        this.spaceType = spaceType;
    }

    public String getBookingDate() {
        return bookingDate;
    }

    public void setBookingDate(String bookingDate) {
        this.bookingDate = bookingDate;
    }

    public Integer getStartHour() {
        return startHour;
    }

    public void setStartHour(Integer startHour) {
        this.startHour = startHour;
    }

    public Integer getDurationHours() {
        return durationHours;
    }

    public void setDurationHours(Integer durationHours) {
        this.durationHours = durationHours;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public boolean isUseSubscriptionHours() {
        return useSubscriptionHours;
    }

    public void setUseSubscriptionHours(boolean useSubscriptionHours) {
        this.useSubscriptionHours = useSubscriptionHours;
    }
}
