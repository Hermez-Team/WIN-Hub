package com.winhub.api.member.dto;

public class MemberProfileResponse {

    private Long id;
    private String specialId;
    private String fullName;
    private String email;
    private String phone;
    private String role;
    private String universityOrJob;
    private String hobbies;
    private String profilePhotoUrl;
    private String socialLink;
    private boolean isPublic;
    private boolean showHobbies;
    private boolean showPhoto;
    private boolean showSocialLinks;
    private boolean verified;
    private String language;

    public MemberProfileResponse() {
    }

    public MemberProfileResponse(Long id, String specialId, String fullName, String email, String phone,
                                 String role, String universityOrJob, String hobbies, String profilePhotoUrl,
                                 String socialLink, boolean isPublic, boolean showHobbies, boolean showPhoto,
                                 boolean showSocialLinks, boolean verified, String language) {
        this.id = id;
        this.specialId = specialId;
        this.fullName = fullName;
        this.email = email;
        this.phone = phone;
        this.role = role;
        this.universityOrJob = universityOrJob;
        this.hobbies = hobbies;
        this.profilePhotoUrl = profilePhotoUrl;
        this.socialLink = socialLink;
        this.isPublic = isPublic;
        this.showHobbies = showHobbies;
        this.showPhoto = showPhoto;
        this.showSocialLinks = showSocialLinks;
        this.verified = verified;
        this.language = language;
    }

    public Long getId() {
        return id;
    }

    public String getSpecialId() {
        return specialId;
    }

    public String getFullName() {
        return fullName;
    }

    public String getEmail() {
        return email;
    }

    public String getPhone() {
        return phone;
    }

    public String getRole() {
        return role;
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

    public boolean isPublic() {
        return isPublic;
    }

    public boolean isShowHobbies() {
        return showHobbies;
    }

    public boolean isShowPhoto() {
        return showPhoto;
    }

    public boolean isShowSocialLinks() {
        return showSocialLinks;
    }

    public boolean isVerified() {
        return verified;
    }

    public String getLanguage() {
        return language;
    }
}
