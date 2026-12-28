package com.winhub.api.community.dto;

public class CommunityLinkResponse {

    private String whatsappUrl;
    private boolean available;

    public CommunityLinkResponse() {
    }

    public CommunityLinkResponse(String whatsappUrl, boolean available) {
        this.whatsappUrl = whatsappUrl;
        this.available = available;
    }

    public String getWhatsappUrl() {
        return whatsappUrl;
    }

    public boolean isAvailable() {
        return available;
    }
}
