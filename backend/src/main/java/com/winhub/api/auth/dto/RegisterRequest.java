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
    @Size(max = 160)
    private String email;

    @NotBlank(message = "{validation.required}")
    @Pattern(regexp = "^[+]?[0-9]{10,15}$", message = "{validation.phone.invalid}")
    @Size(max = 20)
    private String phone;

    @NotBlank(message = "{validation.required}")
    @Size(min = 8, max = 100, message = "{validation.password.weak}")
    private String password;

    @Pattern(regexp = "^(ar|en)$")
    private String language = "ar";

    @AssertTrue(message = "{validation.required}")
    private boolean pdplConsent;

    public RegisterRequest() {
    }

    public RegisterRequest(String fullName, String email, String phone,
                           String password, String language, boolean pdplConsent) {
        this.fullName = fullName;
        this.email = email;
        this.phone = phone;
        this.password = password;
        this.language = language;
        this.pdplConsent = pdplConsent;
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

    public String getLanguage() {
        return language;
    }

    public void setLanguage(String language) {
        this.language = language;
    }

    public boolean isPdplConsent() {
        return pdplConsent;
    }

    public void setPdplConsent(boolean pdplConsent) {
        this.pdplConsent = pdplConsent;
    }
}
