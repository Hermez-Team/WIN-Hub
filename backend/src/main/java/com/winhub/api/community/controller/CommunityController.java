package com.winhub.api.community.controller;

import com.winhub.api.community.dto.CommunityLinkResponse;
import com.winhub.api.community.service.SiteSettingService;
import com.winhub.api.exception.BadRequestException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.net.URI;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/**
 * FR-502: Provides authenticated members with the official WIN Hub WhatsApp Community invite URL,
 * and allows Admin / permitted Staff to update it dynamically.
 */
@RestController
public class CommunityController {

    private final SiteSettingService siteSettingService;

    @Value("${app.community.whatsapp-url:}")
    private String defaultWhatsappUrl;

    public CommunityController(SiteSettingService siteSettingService) {
        this.siteSettingService = siteSettingService;
    }

    @GetMapping("/api/v1/community/whatsapp")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<CommunityLinkResponse> getWhatsappLink() {
        String resolved = siteSettingService.getSetting(SiteSettingService.KEY_WHATSAPP_URL, defaultWhatsappUrl);
        boolean available = resolved != null && !resolved.isBlank();
        return ResponseEntity.ok(new CommunityLinkResponse(available ? resolved.trim() : "", available));
    }

    @PutMapping("/api/v1/admin/community/whatsapp")
    @PreAuthorize("hasRole('ADMIN') or @permissionService.hasSection(authentication, 'landing')")
    public ResponseEntity<CommunityLinkResponse> updateWhatsappLink(@Valid @RequestBody WhatsappUpdateRequest request) {
        String url = request.url() != null ? request.url().trim() : "";
        if (!url.isBlank() && !isSafeHttpsUrl(url)) {
            throw new BadRequestException("validation.url.invalid");
        }
        siteSettingService.saveSetting(SiteSettingService.KEY_WHATSAPP_URL, url);
        boolean available = !url.isBlank();
        return ResponseEntity.ok(new CommunityLinkResponse(url, available));
    }

    private boolean isSafeHttpsUrl(String rawUrl) {
        try {
            URI uri = URI.create(rawUrl);
            return "https".equalsIgnoreCase(uri.getScheme())
                    && uri.getHost() != null
                    && !uri.getHost().isBlank();
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }

    public record WhatsappUpdateRequest(@Size(max = 500) String url) {
    }
}
