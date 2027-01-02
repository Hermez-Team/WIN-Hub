package com.winhub.api.auth.dto;

import com.winhub.api.security.Role;
import java.util.List;

/**
 * User profile DTO aligned with the Vercel React frontend {@code UserProfile} contract.
 */
public class UserProfileDto {

    private String userId;
    private String memberCode;
    private String fullName;
    private String fullNameEn;
    private String email;
    private String phone;
    private Role role;
    private String affiliation;
    private String affiliationEn;
    private String bio;
    private String bioEn;
    private String avatarUrl;
    private List<String> hobbies;
    private SocialLinksDto socialLinks;
    private String subscriptionTier;
    private int includedSeatHoursTotal;
    private int includedSeatHoursRemaining;
    private String subscriptionValidUntil;
    private boolean isPublic;
    private List<String> staffPermissions;

    public UserProfileDto() {
    }

    public UserProfileDto(String userId, String memberCode, String fullName, String fullNameEn,
                          String email, String phone, Role role, String affiliation,
                          String affiliationEn, String bio, String bioEn, String avatarUrl,
                          List<String> hobbies, SocialLinksDto socialLinks,
                          String subscriptionTier, int includedSeatHoursTotal,
                          int includedSeatHoursRemaining, String subscriptionValidUntil) {
        this.userId = userId;
        this.memberCode = memberCode;
        this.fullName = fullName;
        this.fullNameEn = fullNameEn;
        this.email = email;
        this.phone = phone;
        this.role = role;
        this.affiliation = affiliation;
        this.affiliationEn = affiliationEn;
        this.bio = bio;
        this.bioEn = bioEn;
        this.avatarUrl = avatarUrl;
        this.hobbies = hobbies;
        this.socialLinks = socialLinks;
        this.subscriptionTier = subscriptionTier;
        this.includedSeatHoursTotal = includedSeatHoursTotal;
        this.includedSeatHoursRemaining = includedSeatHoursRemaining;
        this.subscriptionValidUntil = subscriptionValidUntil;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public String getMemberCode() {
        return memberCode;
    }

    public void setMemberCode(String memberCode) {
        this.memberCode = memberCode;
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

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public Role getRole() {
        return role;
    }

    public void setRole(Role role) {
        this.role = role;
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

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public void setAvatarUrl(String avatarUrl) {
        this.avatarUrl = avatarUrl;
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

    public String getSubscriptionTier() {
        return subscriptionTier;
    }

    public void setSubscriptionTier(String subscriptionTier) {
        this.subscriptionTier = subscriptionTier;
    }

    public int getIncludedSeatHoursTotal() {
        return includedSeatHoursTotal;
    }

    public void setIncludedSeatHoursTotal(int includedSeatHoursTotal) {
        this.includedSeatHoursTotal = includedSeatHoursTotal;
    }

    public int getIncludedSeatHoursRemaining() {
        return includedSeatHoursRemaining;
    }

    public void setIncludedSeatHoursRemaining(int includedSeatHoursRemaining) {
        this.includedSeatHoursRemaining = includedSeatHoursRemaining;
    }

    public String getSubscriptionValidUntil() {
        return subscriptionValidUntil;
    }

    public void setSubscriptionValidUntil(String subscriptionValidUntil) {
        this.subscriptionValidUntil = subscriptionValidUntil;
    }

    public boolean isPublic() {
        return isPublic;
    }

    public void setPublic(boolean isPublic) {
        this.isPublic = isPublic;
    }

    public List<String> getStaffPermissions() {
        return staffPermissions;
    }

    public void setStaffPermissions(List<String> staffPermissions) {
        this.staffPermissions = staffPermissions;
    }
}
