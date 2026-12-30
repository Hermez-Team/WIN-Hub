package com.winhub.api.analytics.controller;

import com.winhub.api.analytics.dto.AnalyticsReportResponse;
import com.winhub.api.analytics.service.AnalyticsService;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@PreAuthorize("hasRole('ADMIN') or @permissionService.hasSection(authentication, 'overview')")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping({"/api/v1/admin/analytics", "/api/v1/analytics/report"})
    public ResponseEntity<AnalyticsReportResponse> getAnalyticsSnapshot(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) String spaceType) {
        return ResponseEntity.ok(analyticsService.getSnapshot(from, to, spaceType));
    }
}
