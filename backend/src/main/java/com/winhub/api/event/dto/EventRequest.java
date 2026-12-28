package com.winhub.api.event.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

/**
 * Accepts both React frontend {@code CreateEventPayload} fields and direct OpenAPI fields.
 */
public class EventRequest {

    @Size(max = 150)
    private String title;

    @Size(max = 150)
    private String titleEn;

    @Size(max = 150)
    private String titleAr;

    @Size(max = 50)
    private String eventDate;

    @Min(1)
    private Integer capacity;

    @Size(max = 50)
    private String category;

    @Size(max = 1000)
    private String descriptionAr;

    @Size(max = 1000)
    private String descriptionEn;

    @Size(max = 120)
    private String speakerNameAr;

    @Size(max = 120)
    private String speakerNameEn;

    @Size(max = 120)
    private String speakerRole;

    @Size(max = 80)
    private String timeRangeAr;

    @Size(max = 80)
    private String timeRangeEn;

    @Size(max = 120)
    private String locationAr;

    @Size(max = 120)
    private String locationEn;

    private Double priceEgp;
    private Boolean freeForGold;
    private Boolean freeForAllMembers;

    @Size(max = 500)
    private String imageUrl;

    public EventRequest() {
    }

    public String resolveTitle() {
        if (title != null && !title.isBlank()) return title.trim();
        if (titleEn != null && !titleEn.isBlank()) return titleEn.trim();
        if (titleAr != null && !titleAr.isBlank()) return titleAr.trim();
        return null;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getTitleEn() {
        return titleEn;
    }

    public void setTitleEn(String titleEn) {
        this.titleEn = titleEn;
    }

    public String getTitleAr() {
        return titleAr;
    }

    public void setTitleAr(String titleAr) {
        this.titleAr = titleAr;
    }

    public String getEventDate() {
        return eventDate;
    }

    public void setEventDate(String eventDate) {
        this.eventDate = eventDate;
    }

    public Integer getCapacity() {
        return capacity;
    }

    public void setCapacity(Integer capacity) {
        this.capacity = capacity;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getDescriptionAr() {
        return descriptionAr;
    }

    public void setDescriptionAr(String descriptionAr) {
        this.descriptionAr = descriptionAr;
    }

    public String getDescriptionEn() {
        return descriptionEn;
    }

    public void setDescriptionEn(String descriptionEn) {
        this.descriptionEn = descriptionEn;
    }

    public String getSpeakerNameAr() {
        return speakerNameAr;
    }

    public void setSpeakerNameAr(String speakerNameAr) {
        this.speakerNameAr = speakerNameAr;
    }

    public String getSpeakerNameEn() {
        return speakerNameEn;
    }

    public void setSpeakerNameEn(String speakerNameEn) {
        this.speakerNameEn = speakerNameEn;
    }

    public String getSpeakerRole() {
        return speakerRole;
    }

    public void setSpeakerRole(String speakerRole) {
        this.speakerRole = speakerRole;
    }

    public String getTimeRangeAr() {
        return timeRangeAr;
    }

    public void setTimeRangeAr(String timeRangeAr) {
        this.timeRangeAr = timeRangeAr;
    }

    public String getTimeRangeEn() {
        return timeRangeEn;
    }

    public void setTimeRangeEn(String timeRangeEn) {
        this.timeRangeEn = timeRangeEn;
    }

    public String getLocationAr() {
        return locationAr;
    }

    public void setLocationAr(String locationAr) {
        this.locationAr = locationAr;
    }

    public String getLocationEn() {
        return locationEn;
    }

    public void setLocationEn(String locationEn) {
        this.locationEn = locationEn;
    }

    public Double getPriceEgp() {
        return priceEgp;
    }

    public void setPriceEgp(Double priceEgp) {
        this.priceEgp = priceEgp;
    }

    public Boolean getFreeForGold() {
        return freeForGold;
    }

    public void setFreeForGold(Boolean freeForGold) {
        this.freeForGold = freeForGold;
    }

    public Boolean getFreeForAllMembers() {
        return freeForAllMembers;
    }

    public void setFreeForAllMembers(Boolean freeForAllMembers) {
        this.freeForAllMembers = freeForAllMembers;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }
}
