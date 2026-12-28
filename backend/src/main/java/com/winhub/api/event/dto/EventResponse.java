package com.winhub.api.event.dto;

import java.util.List;

/**
 * Aligned with frontend {@code CommunityEvent} TypeScript interface.
 */
public class EventResponse {

    private String eventId;
    private String titleAr;
    private String titleEn;
    private String category;
    private String descriptionAr;
    private String descriptionEn;
    private String speakerNameAr;
    private String speakerNameEn;
    private String speakerRole;
    private String speakerAvatar;
    private String eventDate;
    private String timeRangeAr;
    private String timeRangeEn;
    private String locationAr;
    private String locationEn;
    private double priceEgp;
    private boolean freeForGold;
    private boolean freeForAllMembers;
    private int capacity;
    private int registeredCount;
    private List<String> registeredUserIds;
    private String imageUrl;

    public EventResponse() {
    }

    public EventResponse(String eventId, String titleAr, String titleEn, String category,
                         String descriptionAr, String descriptionEn, String speakerNameAr,
                         String speakerNameEn, String speakerRole, String speakerAvatar,
                         String eventDate, String timeRangeAr, String timeRangeEn,
                         String locationAr, String locationEn, double priceEgp,
                         boolean freeForGold, boolean freeForAllMembers, int capacity,
                         int registeredCount, List<String> registeredUserIds, String imageUrl) {
        this.eventId = eventId;
        this.titleAr = titleAr;
        this.titleEn = titleEn;
        this.category = category;
        this.descriptionAr = descriptionAr;
        this.descriptionEn = descriptionEn;
        this.speakerNameAr = speakerNameAr;
        this.speakerNameEn = speakerNameEn;
        this.speakerRole = speakerRole;
        this.speakerAvatar = speakerAvatar;
        this.eventDate = eventDate;
        this.timeRangeAr = timeRangeAr;
        this.timeRangeEn = timeRangeEn;
        this.locationAr = locationAr;
        this.locationEn = locationEn;
        this.priceEgp = priceEgp;
        this.freeForGold = freeForGold;
        this.freeForAllMembers = freeForAllMembers;
        this.capacity = capacity;
        this.registeredCount = registeredCount;
        this.registeredUserIds = registeredUserIds;
        this.imageUrl = imageUrl;
    }

    public String getEventId() {
        return eventId;
    }

    public String getTitleAr() {
        return titleAr;
    }

    public String getTitleEn() {
        return titleEn;
    }

    public String getCategory() {
        return category;
    }

    public String getDescriptionAr() {
        return descriptionAr;
    }

    public String getDescriptionEn() {
        return descriptionEn;
    }

    public String getSpeakerNameAr() {
        return speakerNameAr;
    }

    public String getSpeakerNameEn() {
        return speakerNameEn;
    }

    public String getSpeakerRole() {
        return speakerRole;
    }

    public String getSpeakerAvatar() {
        return speakerAvatar;
    }

    public String getEventDate() {
        return eventDate;
    }

    public String getTimeRangeAr() {
        return timeRangeAr;
    }

    public String getTimeRangeEn() {
        return timeRangeEn;
    }

    public String getLocationAr() {
        return locationAr;
    }

    public String getLocationEn() {
        return locationEn;
    }

    public double getPriceEgp() {
        return priceEgp;
    }

    public boolean isFreeForGold() {
        return freeForGold;
    }

    public boolean isFreeForAllMembers() {
        return freeForAllMembers;
    }

    public int getCapacity() {
        return capacity;
    }

    public int getRegisteredCount() {
        return registeredCount;
    }

    public List<String> getRegisteredUserIds() {
        return registeredUserIds;
    }

    public String getImageUrl() {
        return imageUrl;
    }
}
