package com.winhub.api.security;

import com.winhub.api.auth.entity.User;
import com.winhub.api.auth.repository.UserRepository;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

/**
 * Evaluates granular section permissions for STAFF users while granting ADMIN full access.
 */
@Service("permissionService")
public class PermissionService {

    public static final List<String> ALL_SECTIONS = List.of(
            "overview",
            "checkin",
            "bookings",
            "inventory",
            "events",
            "spaces",
            "subscriptions",
            "landing",
            "members"
    );

    public static final List<String> DEFAULT_STAFF_SECTIONS = List.of(
            "checkin",
            "bookings",
            "inventory"
    );

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private final UserRepository userRepository;

    public PermissionService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public boolean hasSection(Authentication authentication, String section) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return false;
        }
        String identifier = authentication.getName();
        User user = userRepository.findByEmailIgnoreCaseOrPhone(identifier, identifier).orElse(null);
        if (user == null) {
            return false;
        }
        if (user.getRole() == Role.ADMIN) {
            return true;
        }
        if (user.getRole() != Role.STAFF) {
            return false;
        }
        return resolvePermissions(user).contains(section);
    }

    public static List<String> resolvePermissions(User user) {
        if (user == null) {
            return List.of();
        }
        if (user.getRole() == Role.ADMIN) {
            return ALL_SECTIONS;
        }
        if (user.getRole() != Role.STAFF) {
            return List.of();
        }
        String raw = user.getStaffPermissions();
        if (raw == null || raw.isBlank()) {
            return DEFAULT_STAFF_SECTIONS;
        }
        try {
            List<String> parsed = MAPPER.readValue(raw, new TypeReference<List<String>>() {});
            return parsed != null ? parsed : DEFAULT_STAFF_SECTIONS;
        } catch (Exception ex) {
            return DEFAULT_STAFF_SECTIONS;
        }
    }

    public static String serializePermissions(List<String> permissions) {
        if (permissions == null) {
            return null;
        }
        List<String> sanitized = permissions.stream()
                .filter(p -> p != null && ALL_SECTIONS.contains(p.trim()))
                .map(String::trim)
                .distinct()
                .toList();
        try {
            return MAPPER.writeValueAsString(sanitized);
        } catch (Exception ex) {
            return "[]";
        }
    }
}
