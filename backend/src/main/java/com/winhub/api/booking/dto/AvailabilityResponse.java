package com.winhub.api.booking.dto;

import java.util.List;

/**
 * Aligned with frontend {@code BookingAvailabilityResponse}.
 */
public class AvailabilityResponse {

    private String spaceType;
    private String bookingDate;
    private List<Integer> bookedHours;

    public AvailabilityResponse() {
    }

    public AvailabilityResponse(String spaceType, String bookingDate, List<Integer> bookedHours) {
        this.spaceType = spaceType;
        this.bookingDate = bookingDate;
        this.bookedHours = bookedHours;
    }

    public String getSpaceType() {
        return spaceType;
    }

    public String getBookingDate() {
        return bookingDate;
    }

    public List<Integer> getBookedHours() {
        return bookedHours;
    }
}
