package com.winhub.api.checkin.dto;

public class QrTokenResponse {

    private String bookingId;
    private String bookingRef;
    private String qrToken;
    private String qrCodeBase64;
    private String status;

    public QrTokenResponse() {
    }

    public QrTokenResponse(String bookingId, String bookingRef, String qrToken,
                           String qrCodeBase64, String status) {
        this.bookingId = bookingId;
        this.bookingRef = bookingRef;
        this.qrToken = qrToken;
        this.qrCodeBase64 = qrCodeBase64;
        this.status = status;
    }

    public String getBookingId() {
        return bookingId;
    }

    public String getBookingRef() {
        return bookingRef;
    }

    public String getQrToken() {
        return qrToken;
    }

    public String getQrCodeBase64() {
        return qrCodeBase64;
    }

    public String getStatus() {
        return status;
    }
}
