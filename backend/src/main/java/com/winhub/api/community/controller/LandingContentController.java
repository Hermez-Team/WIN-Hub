package com.winhub.api.community.controller;

import com.winhub.api.community.service.SiteSettingService;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/**
 * Public read + Admin/Staff CMS write for editable Landing Page sections.
 */
@RestController
public class LandingContentController {

    private final SiteSettingService siteSettingService;

    public LandingContentController(SiteSettingService siteSettingService) {
        this.siteSettingService = siteSettingService;
    }

    @GetMapping("/api/v1/landing/content")
    public ResponseEntity<Map<String, Object>> getLandingContent() {
        return ResponseEntity.ok(siteSettingService.getLandingContent());
    }

    @PutMapping("/api/v1/admin/landing/content")
    @PreAuthorize("hasRole('ADMIN') or @permissionService.hasSection(authentication, 'landing')")
    public ResponseEntity<Map<String, Object>> updateLandingContent(@RequestBody Map<String, Object> payload) {
        return ResponseEntity.ok(siteSettingService.saveLandingContent(payload));
    }
}
