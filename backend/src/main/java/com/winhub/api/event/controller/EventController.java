package com.winhub.api.event.controller;

import com.winhub.api.event.dto.EventRequest;
import com.winhub.api.event.dto.EventResponse;
import com.winhub.api.event.service.EventService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/events")
public class EventController {

    private final EventService eventService;

    public EventController(EventService eventService) {
        this.eventService = eventService;
    }

    @GetMapping
    public ResponseEntity<List<EventResponse>> listAll() {
        return ResponseEntity.ok(eventService.listAll());
    }

    @PostMapping("/{eventId}/register")
    public ResponseEntity<EventResponse> toggleRegistration(
            Authentication authentication,
            @PathVariable Integer eventId) {
        return ResponseEntity.ok(eventService.toggleRegistration(authentication.getName(), eventId));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN') or @permissionService.hasSection(authentication, 'events')")
    public ResponseEntity<EventResponse> create(@Valid @RequestBody EventRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(eventService.create(request));
    }

    @PatchMapping("/{eventId}")
    @PreAuthorize("hasRole('ADMIN') or @permissionService.hasSection(authentication, 'events')")
    public ResponseEntity<EventResponse> update(
            @PathVariable Integer eventId,
            @Valid @RequestBody EventRequest request) {
        return ResponseEntity.ok(eventService.update(eventId, request));
    }

    @DeleteMapping("/{eventId}")
    @PreAuthorize("hasRole('ADMIN') or @permissionService.hasSection(authentication, 'events')")
    public ResponseEntity<Void> delete(@PathVariable Integer eventId) {
        eventService.delete(eventId);
        return ResponseEntity.noContent().build();
    }
}
