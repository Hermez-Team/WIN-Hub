package com.winhub.api.space.service;

import com.winhub.api.booking.repository.BookingRepository;
import com.winhub.api.exception.ConflictException;
import com.winhub.api.exception.ResourceNotFoundException;
import org.springframework.dao.DataIntegrityViolationException;
import com.winhub.api.space.dto.SpaceRequest;
import com.winhub.api.space.dto.SpaceResponse;
import com.winhub.api.space.entity.Space;
import com.winhub.api.space.repository.SpaceRepository;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SpaceService {

    private final SpaceRepository spaceRepository;
    private final BookingRepository bookingRepository;

    public SpaceService(SpaceRepository spaceRepository, BookingRepository bookingRepository) {
        this.spaceRepository = spaceRepository;
        this.bookingRepository = bookingRepository;
    }

    @Transactional(readOnly = true)
    public List<SpaceResponse> listAll() {
        Instant now = Instant.now();
        Instant nextHour = now.plus(1, ChronoUnit.HOURS);
        return spaceRepository.findAllByOrderByIdAsc().stream()
                .map(space -> toResponse(space, now, nextHour))
                .toList();
    }

    @Transactional(readOnly = true)
    public SpaceResponse getById(Integer spaceId) {
        Space space = spaceRepository.findById(spaceId)
                .orElseThrow(() -> new ResourceNotFoundException("space.not_found"));
        Instant now = Instant.now();
        return toResponse(space, now, now.plus(1, ChronoUnit.HOURS));
    }

    @Transactional
    public SpaceResponse create(SpaceRequest request) {
        Space space = new Space();
        space.setSpaceName(request.getSpaceName().trim());
        space.setSpaceType(normalizeSpaceType(request.getSpaceType()));
        space.setCapacity(request.getCapacity());
        space.setHourlyRate(request.getHourlyRate());
        space.setBundle3hrRate(request.getBundle3hrRate());
        space.setBundle6hrRate(request.getBundle6hrRate());
        space.setStatus(request.getStatus() != null ? request.getStatus().trim().toLowerCase(Locale.ROOT) : "available");
        Space saved = spaceRepository.save(space);
        Instant now = Instant.now();
        return toResponse(saved, now, now.plus(1, ChronoUnit.HOURS));
    }

    @Transactional
    public SpaceResponse update(Integer spaceId, SpaceRequest request) {
        Space space = spaceRepository.findById(spaceId)
                .orElseThrow(() -> new ResourceNotFoundException("space.not_found"));
        space.setSpaceName(request.getSpaceName().trim());
        space.setSpaceType(normalizeSpaceType(request.getSpaceType()));
        space.setCapacity(request.getCapacity());
        space.setHourlyRate(request.getHourlyRate());
        space.setBundle3hrRate(request.getBundle3hrRate());
        space.setBundle6hrRate(request.getBundle6hrRate());
        if (request.getStatus() != null) {
            space.setStatus(request.getStatus().trim().toLowerCase(Locale.ROOT));
        }
        Space saved = spaceRepository.save(space);
        Instant now = Instant.now();
        return toResponse(saved, now, now.plus(1, ChronoUnit.HOURS));
    }

    @Transactional
    public void delete(Integer spaceId) {
        Space space = spaceRepository.findById(spaceId)
                .orElseThrow(() -> new ResourceNotFoundException("space.not_found"));
        try {
            spaceRepository.delete(space);
            spaceRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("common.conflict");
        }
    }

    public static String normalizeSpaceType(String raw) {
        if (raw == null) {
            return "SHARED_SEAT";
        }
        String upper = raw.trim().toUpperCase(Locale.ROOT);
        if ("ROOM".equals(upper) || "PROJECT_ROOM".equals(upper)) {
            return "MEETING_ROOM";
        }
        return upper;
    }

    private SpaceResponse toResponse(Space space, Instant now, Instant nextHour) {
        String type = normalizeSpaceType(space.getSpaceType());
        boolean available = "available".equalsIgnoreCase(space.getStatus());
        int capacity = space.getCapacity() != null ? space.getCapacity() : 1;
        long activeBookings = available
                ? bookingRepository.countActiveOverlappingForSpace(space.getId(), now, nextHour)
                : capacity;
        int availableNow = available ? Math.max(0, capacity - (int) activeBookings) : 0;

        return switch (type) {
            case "PRIVACY_POD" -> new SpaceResponse(
                    String.valueOf(space.getId()),
                    type,
                    "كبسولات التركيز الفردية",
                    space.getSpaceName(),
                    "مقصورة عازلة للصوت مع شاشة ومكتب مريح للتركيز العميق والمكالمات.",
                    "Sound-insulated solo booth with desk, power, and high-speed Wi-Fi.",
                    capacity,
                    availableNow,
                    space.getHourlyRate(),
                    space.getBundle3hrRate(),
                    space.getBundle6hrRate(),
                    List.of("عزل صوتي كامل", "واي فاي فائق السرعة", "شاشة ومقبس كهرباء"),
                    List.of("Sound insulation", "High-speed Wi-Fi", "Dedicated power & display"),
                    "/src/assets/images/privacy-pod.jpg"
            );
            case "MEETING_ROOM" -> new SpaceResponse(
                    String.valueOf(space.getId()),
                    type,
                    "غرف الاجتماعات والمشاريع",
                    space.getSpaceName(),
                    "غرفة مجهزة لفرق المشاريع والاجتماعات حتى 8 أفراد بسبورة وشاشة عرض.",
                    "Equipped team room for up to 8 people with whiteboard and presentation screen.",
                    capacity,
                    availableNow,
                    space.getHourlyRate(),
                    space.getBundle3hrRate(),
                    space.getBundle6hrRate(),
                    List.of("تتسع حتى 8 أشخاص", "شاشة عرض وسبورة", "تكييف وإنترنت سريع"),
                    List.of("Fits up to 8 people", "Presentation screen & whiteboard", "AC & fast Wi-Fi"),
                    "/src/assets/images/meeting-room.jpg"
            );
            default -> new SpaceResponse(
                    String.valueOf(space.getId()),
                    "SHARED_SEAT",
                    "المقاعد المشتركة",
                    space.getSpaceName(),
                    "مساحة عمل هادئة ومريحة بباقات اقتصادية 3 و 6 ساعات للطلاب والمستقلين.",
                    "Quiet shared study desks with affordable 3-hour and 6-hour bundles.",
                    capacity,
                    availableNow,
                    space.getHourlyRate(),
                    space.getBundle3hrRate(),
                    space.getBundle6hrRate(),
                    List.of("باقة 3 ساعات بـ 40 ج.م", "باقة 6 ساعات بـ 65 ج.م", "واي فاي فائق السرعة ومقابس كهرباء"),
                    List.of("3h bundle for 40 EGP", "6h bundle for 65 EGP", "Fast Wi-Fi & power outlets"),
                    "/src/assets/images/shared-area.jpg"
            );
        };
    }
}
