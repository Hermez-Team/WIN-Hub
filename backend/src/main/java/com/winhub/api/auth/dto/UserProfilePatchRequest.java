package com.winhub.api.auth.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * Explicit allow-list DTO for {@code PATCH /api/v1/users/{userId}}.
 * Prevents mass assignment of privileged fields (role, passwordHash, verification status).
 */
public class UserProfilePatchRequest {

    @Size(max = 150)
    private String fullName;

    @Size(max = 150)
    private String fullNameEn;

    @Email(message = "{validation.email.invalid}")
    @Size(max = 150)
    private String email;

    @Pattern(regexp = "^$|^[+]?[0-9]{10,15}$", message = "{validation.phone.invalid}")
    @Size(max = 20)
    private String phone;

    @Size(max = 150)
    private String affiliation;

    @Size(max = 150)
    private String affiliationEn;

    @Size(max = 500)
    private String bio;

    @Size(max = 500)
    private String bioEn;

    private String avatarUrl;

    private String profilePhotoUrl;

    private Boolean isPublic;

    @Size(max = 128)
    private String currentPassword;

    @Size(min = 8, max = 128, message = "{validation.password.weak}")
    @Pattern(regexp = "^(?=.*\\d)(?=.*[^A-Za-z0-9\\s]).{8,128}$", message = "{validation.password.weak}")
    private String newPassword;

    @Size(max = 20)
    private List<@Size(max = 50) String> hobbies;

    @Valid
    private SocialLinksDto socialLinks;

    public UserProfilePatchRequest() {
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getFullNameEn() {
        return fullNameEn;
    }

    public void setFullNameEn(String fullNameEn) {
        this.fullNameEn = fullNameEn;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getAffiliation() {
        return affiliation;
    }

    public void setAffiliation(String affiliation) {
        this.affiliation = affiliation;
    }

    public String getAffiliationEn() {
        return affiliationEn;
    }

    public void setAffiliationEn(String affiliationEn) {
        this.affiliationEn = affiliationEn;
    }

    public String getBio() {
        return bio;
    }

    public void setBio(String bio) {
        this.bio = bio;
    }

    public String getBioEn() {
        return bioEn;
    }

    public void setBioEn(String bioEn) {
        this.bioEn = bioEn;
    }

    public List<String> getHobbies() {
        return hobbies;
    }

    public void setHobbies(List<String> hobbies) {
        this.hobbies = hobbies;
    }

    public SocialLinksDto getSocialLinks() {
        return socialLinks;
    }

    public void setSocialLinks(SocialLinksDto socialLinks) {
        this.socialLinks = socialLinks;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public void setAvatarUrl(String avatarUrl) {
        this.avatarUrl = avatarUrl;
    }

    public String getProfilePhotoUrl() {
        return profilePhotoUrl;
    }

    public void setProfilePhotoUrl(String profilePhotoUrl) {
        this.profilePhotoUrl = profilePhotoUrl;
    }

    public Boolean getIsPublic() {
        return isPublic;
    }

    public void setIsPublic(Boolean isPublic) {
        this.isPublic = isPublic;
    }

    public String getCurrentPassword() {
        return currentPassword;
    }

    public void setCurrentPassword(String currentPassword) {
        this.currentPassword = currentPassword;
    }

    public String getNewPassword() {
        return newPassword;
    }

    public void setNewPassword(String newPassword) {
        this.newPassword = newPassword;
    }
}
