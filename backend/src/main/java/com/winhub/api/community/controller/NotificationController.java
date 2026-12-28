package com.winhub.api.community.controller;

import com.winhub.api.auth.entity.User;
import com.winhub.api.auth.repository.UserRepository;
import com.winhub.api.booking.entity.Booking;
import com.winhub.api.booking.repository.BookingRepository;
import com.winhub.api.exception.ResourceNotFoundException;
import com.winhub.api.inventory.entity.InventoryItem;
import com.winhub.api.inventory.repository.InventoryItemRepository;
import com.winhub.api.security.Role;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {

    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;
    private final InventoryItemRepository inventoryItemRepository;
    private final Map<Integer, Set<String>> readIdsByUser = new ConcurrentHashMap<>();

    public NotificationController(UserRepository userRepository,
                                  BookingRepository bookingRepository,
                                  InventoryItemRepository inventoryItemRepository) {
        this.userRepository = userRepository;
        this.bookingRepository = bookingRepository;
        this.inventoryItemRepository = inventoryItemRepository;
    }

    @GetMapping
    public ResponseEntity<List<NotificationDto>> list(Authentication authentication) {
        User user = findUser(authentication.getName());
        return ResponseEntity.ok(buildForUser(user));
    }

    @PatchMapping("/{notificationId}/read")
    public ResponseEntity<NotificationDto> markRead(
            Authentication authentication,
            @PathVariable String notificationId) {
        User user = findUser(authentication.getName());
        readIdsByUser.computeIfAbsent(user.getId(), k -> ConcurrentHashMap.newKeySet()).add(notificationId);
        return buildForUser(user).stream()
                .filter(n -> n.notificationId().equals(notificationId))
                .findFirst()
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.ok(new NotificationDto(
                        notificationId, "إشعار", "Notification", "", "", true, Instant.now().toString())));
    }

    @PostMapping("/read-all")
    public ResponseEntity<Void> markAllRead(Authentication authentication) {
        User user = findUser(authentication.getName());
        Set<String> readSet = readIdsByUser.computeIfAbsent(user.getId(), k -> ConcurrentHashMap.newKeySet());
        buildForUser(user).forEach(n -> readSet.add(n.notificationId()));
        return ResponseEntity.noContent().build();
    }

    private List<NotificationDto> buildForUser(User user) {
        Set<String> readSet = readIdsByUser.getOrDefault(user.getId(), Set.of());
        List<NotificationDto> list = new ArrayList<>();

        // Booking notifications for the user
        List<Booking> bookings = bookingRepository.findByUserIdOrderByStartTimeDesc(user.getId());
        for (Booking b : bookings.stream().limit(5).toList()) {
            String id = "bk-" + b.getId();
            list.add(new NotificationDto(
                    id,
                    "تحديث الحجز " + String.format("WIN-BK-%04d", b.getId()),
                    "Booking Update " + String.format("WIN-BK-%04d", b.getId()),
                    "حالة حجزك في " + b.getSpace().getSpaceName() + ": " + b.getStatus(),
                    "Your booking at " + b.getSpace().getSpaceName() + " is currently: " + b.getStatus(),
                    readSet.contains(id),
                    b.getStartTime().toString()
            ));
        }

        // Low-stock notifications for STAFF / ADMIN (FR-602)
        if (user.getRole() == Role.STAFF || user.getRole() == Role.ADMIN) {
            for (InventoryItem item : inventoryItemRepository.findAllByOrderByIdAsc()) {
                if (item.getCurrentQuantity() <= item.getMinThreshold()) {
                    String id = "inv-low-" + item.getId();
                    list.add(new NotificationDto(
                            id,
                            "تنبيه انخفاض المخزون",
                            "Low Stock Alert",
                            item.getItemName() + " وصل إلى " + item.getCurrentQuantity() + " (الحد الأدنى " + item.getMinThreshold() + ")",
                            item.getItemName() + " is down to " + item.getCurrentQuantity() + " (min threshold " + item.getMinThreshold() + ")",
                            readSet.contains(id),
                            Instant.now().toString()
                    ));
                }
            }
        }

        String welcomeId = "welcome-" + user.getId();
        list.add(new NotificationDto(
                welcomeId,
                "أهلاً بك في WIN Hub!",
                "Welcome to WIN Hub!",
                "بطاقة Special ID الخاصة بك جاهزة: " + user.getQrCodeToken(),
                "Your Special ID card is ready: " + user.getQrCodeToken(),
                readSet.contains(welcomeId),
                user.getCreatedAt() != null ? user.getCreatedAt().toString() : Instant.now().toString()
        ));

        return list;
    }

    private User findUser(String identifier) {
        return userRepository.findByEmailIgnoreCaseOrPhone(identifier, identifier)
                .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));
    }

    public record NotificationDto(
            String notificationId,
            String titleAr,
            String titleEn,
            String messageAr,
            String messageEn,
            boolean read,
            String createdAt
    ) {
    }
}
