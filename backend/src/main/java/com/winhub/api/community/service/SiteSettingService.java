package com.winhub.api.community.service;

import com.winhub.api.community.entity.SiteSetting;
import com.winhub.api.community.repository.SiteSettingRepository;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

@Service
public class SiteSettingService {

    public static final String KEY_WHATSAPP_URL = "community.whatsapp_url";
    public static final String KEY_LANDING_CONTENT = "landing.content";

    private static final ObjectMapper MAPPER = new ObjectMapper();
    private final SiteSettingRepository repository;

    public SiteSettingService(SiteSettingRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public String getSetting(String key, String fallback) {
        return repository.findById(key)
                .map(SiteSetting::getSettingValue)
                .filter(v -> v != null && !v.isBlank())
                .orElse(fallback);
    }

    @Transactional
    public void saveSetting(String key, String value) {
        SiteSetting setting = repository.findById(key)
                .orElseGet(() -> new SiteSetting(key, value != null ? value : ""));
        setting.setSettingValue(value != null ? value : "");
        repository.save(setting);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getLandingContent() {
        String raw = getSetting(KEY_LANDING_CONTENT, "");
        if (raw == null || raw.isBlank()) {
            return new LinkedHashMap<>();
        }
        try {
            Map<String, Object> parsed = MAPPER.readValue(raw, new TypeReference<Map<String, Object>>() {});
            return parsed != null ? parsed : new LinkedHashMap<>();
        } catch (Exception ex) {
            return new LinkedHashMap<>();
        }
    }

    @Transactional
    public Map<String, Object> saveLandingContent(Map<String, Object> content) {
        Map<String, Object> safe = content != null ? content : new LinkedHashMap<>();
        try {
            saveSetting(KEY_LANDING_CONTENT, MAPPER.writeValueAsString(safe));
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to serialize landing content", ex);
        }
        return safe;
    }
}
