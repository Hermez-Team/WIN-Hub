package com.winhub.api.event.service;

import com.winhub.api.auth.entity.User;
import com.winhub.api.auth.repository.UserRepository;
import com.winhub.api.event.dto.EventRequest;
import com.winhub.api.event.dto.EventResponse;
import com.winhub.api.event.entity.Event;
import com.winhub.api.event.entity.EventRegistration;
import com.winhub.api.event.repository.EventRegistrationRepository;
import com.winhub.api.event.repository.EventRepository;
import com.winhub.api.exception.BadRequestException;
import com.winhub.api.exception.ConflictException;
import com.winhub.api.exception.ResourceNotFoundException;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EventService {

    private static final ZoneId HUB_ZONE = ZoneId.of("Africa/Cairo");

    private final EventRepository eventRepository;
    private final EventRegistrationRepository registrationRepository;
    private final UserRepository userRepository;

    public EventService(EventRepository eventRepository,
                        EventRegistrationRepository registrationRepository,
                        UserRepository userRepository) {
        this.eventRepository = eventRepository;
        this.registrationRepository = registrationRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<EventResponse> listAll() {
        return eventRepository.findAllByOrderByEventDateAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public EventResponse toggleRegistration(String authenticatedIdentifier, Integer eventId) {
        User user = userRepository.findByEmailIgnoreCaseOrPhone(authenticatedIdentifier, authenticatedIdentifier)
                .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));

        Optional<EventRegistration> existingOpt = registrationRepository.findByEventIdAndUserId(eventId, user.getId());
        if (existingOpt.isPresent()) {
            EventRegistration existing = existingOpt.get();
            if ("registered".equalsIgnoreCase(existing.getStatus())) {
                existing.setStatus("cancelled");
                registrationRepository.save(existing);
            } else {
                long activeCount = registrationRepository.countByEventIdAndStatusIgnoreCase(eventId, "registered");
                if (activeCount >= event.getCapacity()) {
                    throw new ConflictException("event.full");
                }
                existing.setStatus("registered");
                existing.setRegisteredAt(Instant.now());
                registrationRepository.save(existing);
            }
        } else {
            long activeCount = registrationRepository.countByEventIdAndStatusIgnoreCase(eventId, "registered");
            if (activeCount >= event.getCapacity()) {
                throw new ConflictException("event.full");
            }
            EventRegistration reg = new EventRegistration();
            reg.setEvent(event);
            reg.setUser(user);
            reg.setStatus("registered");
            registrationRepository.save(reg);
        }

        return toResponse(event);
    }

    @Transactional
    public EventResponse create(EventRequest request) {
        String resolvedTitle = request.resolveTitle();
        if (resolvedTitle == null) {
            throw new BadRequestException("validation.required");
        }
        int capacity = request.getCapacity() != null ? request.getCapacity() : 30;
        if (capacity < 1) {
            throw new BadRequestException("common.bad_request");
        }

        Event event = new Event();
        event.setTitle(resolvedTitle);
        event.setEventDate(parseEventDate(request.getEventDate()));
        event.setCapacity(capacity);
        applyCmsFields(event, request);

        Event saved = eventRepository.save(event);
        return toResponse(saved);
    }

    @Transactional
    public EventResponse update(Integer eventId, EventRequest request) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));

        String resolvedTitle = request.resolveTitle();
        if (resolvedTitle != null) {
            event.setTitle(resolvedTitle);
        }
        if (request.getEventDate() != null && !request.getEventDate().isBlank()) {
            event.setEventDate(parseEventDate(request.getEventDate()));
        }
        if (request.getCapacity() != null) {
            if (request.getCapacity() < 1) {
                throw new BadRequestException("common.bad_request");
            }
            long registered = registrationRepository.countByEventIdAndStatusIgnoreCase(eventId, "registered");
            if (request.getCapacity() < registered) {
                throw new ConflictException("common.conflict");
            }
            event.setCapacity(request.getCapacity());
        }
        applyCmsFields(event, request);

        return toResponse(eventRepository.save(event));
    }

    private void applyCmsFields(Event event, EventRequest request) {
        if (request.getCategory() != null && !request.getCategory().isBlank()) {
            event.setCategory(request.getCategory().trim().toLowerCase(Locale.ROOT));
        }
        if (request.getDescriptionAr() != null) {
            event.setDescriptionAr(request.getDescriptionAr().trim());
        }
        if (request.getDescriptionEn() != null) {
            event.setDescriptionEn(request.getDescriptionEn().trim());
        }
        if (request.getImageUrl() != null) {
            String trimmed = request.getImageUrl().trim();
            event.setImageUrl(trimmed.isEmpty() ? null : trimmed);
        }
        if (request.getPriceEgp() != null) {
            event.setPriceEgp(BigDecimal.valueOf(Math.max(0.0, request.getPriceEgp())));
        }
    }

    @Transactional
    public void delete(Integer eventId) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));
        registrationRepository.deleteByEventId(event.getId());
        eventRepository.delete(event);
    }

    private Instant parseEventDate(String raw) {
        if (raw == null || raw.isBlank()) {
            return Instant.now().plusSeconds(7L * 24 * 3600);
        }
        String trimmed = raw.trim();
        try {
            return Instant.parse(trimmed);
        } catch (DateTimeParseException ignored) {
            // Try YYYY-MM-DD local date
        }
        try {
            return LocalDate.parse(trimmed).atTime(18, 0).atZone(HUB_ZONE).toInstant();
        } catch (DateTimeParseException ex) {
            throw new BadRequestException("common.bad_request");
        }
    }

    private EventResponse toResponse(Event event) {
        List<EventRegistration> activeRegs = registrationRepository.findByEventId(event.getId()).stream()
                .filter(r -> "registered".equalsIgnoreCase(r.getStatus()))
                .toList();
        List<String> userIds = activeRegs.stream()
                .map(r -> String.valueOf(r.getUser().getId()))
                .toList();

        String title = event.getTitle();
        String category = event.getCategory() != null && !event.getCategory().isBlank()
                ? event.getCategory()
                : inferCategory(title);
        String dateStr = event.getEventDate().atZone(HUB_ZONE).toLocalDate().toString();
        String descAr = event.getDescriptionAr() != null && !event.getDescriptionAr().isBlank()
                ? event.getDescriptionAr()
                : "فعالية مجتمعية في WIN Hub بمدينة السادات للتعلم والتواصل وبناء العلاقات.";
        String descEn = event.getDescriptionEn() != null && !event.getDescriptionEn().isBlank()
                ? event.getDescriptionEn()
                : "Community event hosted at WIN Hub Sadat City for learning and networking.";
        double price = event.getPriceEgp() != null ? event.getPriceEgp().doubleValue() : 0.0;
        String imageUrl = event.getImageUrl() != null && !event.getImageUrl().isBlank()
                ? event.getImageUrl()
                : "/assets/media/event-react.png";

        return new EventResponse(
                String.valueOf(event.getId()),
                title,
                title,
                category,
                descAr,
                descEn,
                "فريق مجتمع WIN Hub",
                "WIN Hub Community Team",
                "Community Host",
                null,
                dateStr,
                "06:00 م - 08:30 م",
                "06:00 PM - 08:30 PM",
                "قاعة WIN Hub الرئيسية — مدينة السادات",
                "WIN Hub Main Lounge — Sadat City",
                price,
                true,
                price == 0.0,
                event.getCapacity(),
                activeRegs.size(),
                userIds,
                imageUrl
        );
    }

    private String inferCategory(String title) {
        if (title == null) return "workshop";
        String lower = title.toLowerCase(Locale.ROOT);
        if (lower.contains("study") || lower.contains("marathon") || lower.contains("مذاكرة")) return "study";
        if (lower.contains("network") || lower.contains("founders") || lower.contains("تواصل")) return "networking";
        if (lower.contains("webinar") || lower.contains("talk")) return "webinar";
        return "workshop";
    }
}
