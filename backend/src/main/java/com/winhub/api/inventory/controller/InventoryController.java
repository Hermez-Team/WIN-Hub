package com.winhub.api.inventory.controller;

import com.winhub.api.inventory.dto.InventoryItemRequest;
import com.winhub.api.inventory.dto.InventoryItemResponse;
import com.winhub.api.inventory.entity.Supplier;
import com.winhub.api.inventory.service.InventoryService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/inventory")
@PreAuthorize("hasRole('ADMIN') or @permissionService.hasSection(authentication, 'inventory')")
public class InventoryController {

    private final InventoryService inventoryService;

    public InventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getInventory() {
        return ResponseEntity.ok(inventoryService.getInventory());
    }

    @PatchMapping("/{itemId}/adjust")
    public ResponseEntity<InventoryItemResponse> adjustStock(
            @PathVariable Integer itemId,
            @Valid @RequestBody AdjustStockBody body) {
        return ResponseEntity.ok(inventoryService.adjustStock(itemId, body.delta()));
    }

    @PostMapping("/{itemId}/alert")
    public ResponseEntity<Map<String, Object>> notifySupplier(@PathVariable Integer itemId) {
        return ResponseEntity.ok(inventoryService.notifySupplier(itemId));
    }

    @GetMapping("/suppliers")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Supplier>> listSuppliers() {
        return ResponseEntity.ok(inventoryService.listSuppliers());
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<InventoryItemResponse> createItem(@Valid @RequestBody InventoryItemRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(inventoryService.createItem(request));
    }

    public record AdjustStockBody(@NotNull Integer delta) {
    }
}
