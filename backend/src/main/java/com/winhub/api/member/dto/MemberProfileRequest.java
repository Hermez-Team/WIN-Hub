package com.winhub.api.member.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class MemberProfileRequest {

    @Size(max = 150)
    private String fullName;

    @Pattern(regexp = "^[+]?[0-9]{10,15}$", message = "{validation.phone.invalid}")
    @Size(max = 20)
    private String phone;

    @Size(max = 150)
    private String universityOrJob;

    @Size(max = 500)
    private String hobbies;

    @Size(max = 500)
    private String profilePhotoUrl;

    @Size(max = 500)
    private String socialLink;

    private Boolean isPublic;
    private Boolean showHobbies;
    private Boolean showPhoto;
    private Boolean showSocialLinks;

    @Pattern(regexp = "^(ar|en)$")
    private String language;

    public MemberProfileRequest() {
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getUniversityOrJob() {
        return universityOrJob;
    }

    public void setUniversityOrJob(String universityOrJob) {
        this.universityOrJob = universityOrJob;
    }

    public String getHobbies() {
        return hobbies;
    }

    public void setHobbies(String hobbies) {
        this.hobbies = hobbies;
    }

    public String getProfilePhotoUrl() {
        return profilePhotoUrl;
    }

    public void setProfilePhotoUrl(String profilePhotoUrl) {
        this.profilePhotoUrl = profilePhotoUrl;
    }

    public String getSocialLink() {
        return socialLink;
    }

    public void setSocialLink(String socialLink) {
        this.socialLink = socialLink;
    }

    public Boolean getIsPublic() {
        return isPublic;
    }

    public void setIsPublic(Boolean isPublic) {
        this.isPublic = isPublic;
    }

    public Boolean getShowHobbies() {
        return showHobbies;
    }

    public void setShowHobbies(Boolean showHobbies) {
        this.showHobbies = showHobbies;
    }

    public Boolean getShowPhoto() {
        return showPhoto;
    }

    public void setShowPhoto(Boolean showPhoto) {
        this.showPhoto = showPhoto;
    }

    public Boolean getShowSocialLinks() {
        return showSocialLinks;
    }

    public void setShowSocialLinks(Boolean showSocialLinks) {
        this.showSocialLinks = showSocialLinks;
    }

    public String getLanguage() {
        return language;
    }

    public void setLanguage(String language) {
        this.language = language;
    }
}
