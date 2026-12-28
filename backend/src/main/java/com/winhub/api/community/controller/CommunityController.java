package com.winhub.api.community.controller;

import com.winhub.api.community.dto.CommunityLinkResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * FR-502: Provides authenticated members with the official WIN Hub WhatsApp Community invite URL.
 */
@RestController
@RequestMapping("/api/v1/community")
public class CommunityController {

    @Value("${app.community.whatsapp-url:}")
    private String whatsappUrl;

    @GetMapping("/whatsapp")
    public ResponseEntity<CommunityLinkResponse> getWhatsappLink() {
        boolean available = whatsappUrl != null && !whatsappUrl.isBlank();
        return ResponseEntity.ok(new CommunityLinkResponse(available ? whatsappUrl.trim() : "", available));
    }
}
