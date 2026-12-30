package com.winhub.api.space.controller;

import com.winhub.api.space.dto.SpaceRequest;
import com.winhub.api.space.dto.SpaceResponse;
import com.winhub.api.space.service.SpaceService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/spaces")
public class SpaceController {

    private final SpaceService spaceService;

    public SpaceController(SpaceService spaceService) {
        this.spaceService = spaceService;
    }

    @GetMapping
    public ResponseEntity<List<SpaceResponse>> listAll() {
        return ResponseEntity.ok(spaceService.listAll());
    }

    @GetMapping("/{resourceId}")
    public ResponseEntity<SpaceResponse> getById(@PathVariable Integer resourceId) {
        return ResponseEntity.ok(spaceService.getById(resourceId));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN') or @permissionService.hasSection(authentication, 'spaces')")
    public ResponseEntity<SpaceResponse> create(@Valid @RequestBody SpaceRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(spaceService.create(request));
    }

    @PatchMapping("/{resourceId}")
    @PreAuthorize("hasRole('ADMIN') or @permissionService.hasSection(authentication, 'spaces')")
    public ResponseEntity<SpaceResponse> update(@PathVariable Integer resourceId,
                                                @Valid @RequestBody SpaceRequest request) {
        return ResponseEntity.ok(spaceService.update(resourceId, request));
    }

    @DeleteMapping("/{resourceId}")
    @PreAuthorize("hasRole('ADMIN') or @permissionService.hasSection(authentication, 'spaces')")
    public ResponseEntity<Void> delete(@PathVariable Integer resourceId) {
        spaceService.delete(resourceId);
        return ResponseEntity.noContent().build();
    }
}
