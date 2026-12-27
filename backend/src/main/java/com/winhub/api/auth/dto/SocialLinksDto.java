package com.winhub.api.auth.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.regex.Matcher;

/**
 * Social profile links matching the frontend {@code SocialLinks} TypeScript interface.
 * Restricts values to http(s) URLs to prevent javascript:/data: XSS injection in rendered links.
 */
public class SocialLinksDto {

    private static final String SAFE_URL_REGEX = "^$|^(https?://).+";
    private static final java.util.regex.Pattern JSON_FIELD_TEMPLATE =
            java.util.regex.Pattern.compile("\"%s\"\\s*:\\s*\"((?:\\\\.|[^\"\\\\])*)\"");

    @Size(max = 150)
    @Pattern(regexp = SAFE_URL_REGEX, message = "{validation.url.invalid}")
    private String linkedin;

    @Size(max = 150)
    @Pattern(regexp = SAFE_URL_REGEX, message = "{validation.url.invalid}")
    private String github;

    @Size(max = 150)
    @Pattern(regexp = SAFE_URL_REGEX, message = "{validation.url.invalid}")
    private String instagram;

    public SocialLinksDto() {
    }

    public SocialLinksDto(String linkedin, String github, String instagram) {
        this.linkedin = normalize(linkedin);
        this.github = normalize(github);
        this.instagram = normalize(instagram);
    }

    public String getLinkedin() {
        return linkedin;
    }

    public void setLinkedin(String linkedin) {
        this.linkedin = normalize(linkedin);
    }

    public String getGithub() {
        return github;
    }

    public void setGithub(String github) {
        this.github = normalize(github);
    }

    public String getInstagram() {
        return instagram;
    }

    public void setInstagram(String instagram) {
        this.instagram = normalize(instagram);
    }

    public String toStorageString() {
        String li = normalize(linkedin);
        String gh = normalize(github);
        String ig = normalize(instagram);
        if (li == null && gh == null && ig == null) {
            return null;
        }
        StringBuilder sb = new StringBuilder("{");
        boolean first = true;
        if (li != null) {
            sb.append("\"linkedin\":\"").append(escapeJson(li)).append("\"");
            first = false;
        }
        if (gh != null) {
            if (!first) sb.append(",");
            sb.append("\"github\":\"").append(escapeJson(gh)).append("\"");
            first = false;
        }
        if (ig != null) {
            if (!first) sb.append(",");
            sb.append("\"instagram\":\"").append(escapeJson(ig)).append("\"");
        }
        sb.append("}");
        return sb.toString();
    }

    public static SocialLinksDto fromStorageString(String raw) {
        if (raw == null || raw.isBlank()) {
            return new SocialLinksDto();
        }
        String trimmed = raw.trim();
        if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
            return new SocialLinksDto(
                    extractField(trimmed, "linkedin"),
                    extractField(trimmed, "github"),
                    extractField(trimmed, "instagram")
            );
        }
        // Fallback for legacy single-URL social_link values
        String lower = trimmed.toLowerCase();
        if (lower.contains("github.com")) {
            return new SocialLinksDto(null, trimmed, null);
        }
        if (lower.contains("instagram.com")) {
            return new SocialLinksDto(null, null, trimmed);
        }
        return new SocialLinksDto(trimmed, null, null);
    }

    private static String normalize(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static String extractField(String json, String key) {
        java.util.regex.Pattern pattern = java.util.regex.Pattern.compile(
                JSON_FIELD_TEMPLATE.pattern().formatted(java.util.regex.Pattern.quote(key)));
        Matcher matcher = pattern.matcher(json);
        return matcher.find() ? unescapeJson(matcher.group(1)) : null;
    }

    private static String escapeJson(String value) {
        return value
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t");
    }

    private static String unescapeJson(String value) {
        return value
                .replace("\\\"", "\"")
                .replace("\\\\", "\\")
                .replace("\\n", "\n")
                .replace("\\r", "\r")
                .replace("\\t", "\t");
    }
}
