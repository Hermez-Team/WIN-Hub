package com.winhub.api.auth.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class RegisterRequest {

    @NotBlank(message = "{validation.required}")
    @Size(max = 150)
    private String fullName;

    @NotBlank(message = "{validation.required}")
    @Email(message = "{validation.email.invalid}")
    @Size(max = 150)
    private String email;

    @NotBlank(message = "{validation.required}")
    @Pattern(regexp = "^[+]?[0-9]{10,15}$", message = "{validation.phone.invalid}")
    @Size(max = 30)
    private String phone;

    @NotBlank(message = "{validation.required}")
    @Size(min = 8, max = 128, message = "{validation.password.weak}")
    @Pattern(regexp = "^(?=.*\\d)(?=.*[^A-Za-z0-9\\s]).{8,128}$", message = "{validation.password.weak}")
    private String password;

    @Size(max = 150)
    private String affiliation;

    @Pattern(regexp = "^(ar|en)$")
    private String language = "ar";

    @AssertTrue(message = "{validation.required}")
    private Boolean pdplConsent = Boolean.TRUE;

    public RegisterRequest() {
    }

    public RegisterRequest(String fullName, String email, String phone,
                           String password, String language, Boolean pdplConsent) {
        this.fullName = fullName;
        this.email = email;
        this.phone = phone;
        this.password = password;
        this.language = language;
        this.pdplConsent = pdplConsent != null ? pdplConsent : Boolean.TRUE;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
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

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getAffiliation() {
        return affiliation;
    }

    public void setAffiliation(String affiliation) {
        this.affiliation = affiliation;
    }

    public String getLanguage() {
        return language;
    }

    public void setLanguage(String language) {
        this.language = language;
    }

    public Boolean getPdplConsent() {
        return pdplConsent;
    }

    public void setPdplConsent(Boolean pdplConsent) {
        this.pdplConsent = pdplConsent != null ? pdplConsent : Boolean.TRUE;
    }
}
