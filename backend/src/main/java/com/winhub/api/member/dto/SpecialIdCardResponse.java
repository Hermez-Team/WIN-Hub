package com.winhub.api.member.dto;

public class SpecialIdCardResponse {

    private String specialId;
    private boolean publicProfile;
    private String fullName;
    private String universityOrJob;
    private String hobbies;
    private String profilePhotoUrl;
    private String socialLink;
    private boolean verified;
    private String qrCodeBase64;

    public SpecialIdCardResponse() {
    }

    public SpecialIdCardResponse(String specialId, boolean publicProfile, String fullName,
                                 String universityOrJob, String hobbies, String profilePhotoUrl,
                                 String socialLink, boolean verified, String qrCodeBase64) {
        this.specialId = specialId;
        this.publicProfile = publicProfile;
        this.fullName = fullName;
        this.universityOrJob = universityOrJob;
        this.hobbies = hobbies;
        this.profilePhotoUrl = profilePhotoUrl;
        this.socialLink = socialLink;
        this.verified = verified;
        this.qrCodeBase64 = qrCodeBase64;
    }

    public String getSpecialId() {
        return specialId;
    }

    public boolean isPublicProfile() {
        return publicProfile;
    }

    public String getFullName() {
        return fullName;
    }

    public String getUniversityOrJob() {
        return universityOrJob;
    }

    public String getHobbies() {
        return hobbies;
    }

    public String getProfilePhotoUrl() {
        return profilePhotoUrl;
    }

    public String getSocialLink() {
        return socialLink;
    }

    public boolean isVerified() {
        return verified;
    }

    public String getQrCodeBase64() {
        return qrCodeBase64;
    }
}
