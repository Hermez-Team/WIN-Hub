package com.winhub.api.inventory.service;

import com.winhub.api.exception.BadRequestException;
import com.winhub.api.exception.ResourceNotFoundException;
import com.winhub.api.inventory.dto.InventoryItemRequest;
import com.winhub.api.inventory.dto.InventoryItemResponse;
import com.winhub.api.inventory.entity.InventoryItem;
import com.winhub.api.inventory.entity.Supplier;
import com.winhub.api.inventory.repository.InventoryItemRepository;
import com.winhub.api.inventory.repository.SupplierRepository;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InventoryService {

    private static final Logger log = LoggerFactory.getLogger(InventoryService.class);

    private final InventoryItemRepository itemRepository;
    private final SupplierRepository supplierRepository;
    private final Map<Integer, AtomicInteger> itemAlertCounts = new ConcurrentHashMap<>();
    private final AtomicInteger totalSupplierOrders = new AtomicInteger(0);

    public InventoryService(InventoryItemRepository itemRepository, SupplierRepository supplierRepository) {
        this.itemRepository = itemRepository;
        this.supplierRepository = supplierRepository;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getInventory() {
        List<InventoryItemResponse> items = itemRepository.findAllByOrderByIdAsc().stream()
                .map(this::toResponse)
                .toList();
        return Map.of(
                "items", items,
                "supplierOrdersCount", totalSupplierOrders.get()
        );
    }

    @Transactional
    public InventoryItemResponse adjustStock(Integer itemId, int delta) {
        InventoryItem item = itemRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));

        int current = item.getCurrentQuantity() != null ? item.getCurrentQuantity() : 0;
        int updatedQty = current + delta;
        if (updatedQty < 0) {
            throw new BadRequestException("inventory.insufficient_stock");
        }
        item.setCurrentQuantity(updatedQty);
        InventoryItem saved = itemRepository.save(item);

        if (updatedQty <= (saved.getMinThreshold() != null ? saved.getMinThreshold() : 0)) {
            log.warn("LOW STOCK ALERT: itemId={}, item='{}', qty={}, threshold={}",
                    saved.getId(), saved.getItemName(), updatedQty, saved.getMinThreshold());
        }
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> notifySupplier(Integer itemId) {
        InventoryItem item = itemRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));
        Supplier supplier = item.getSupplier();

        int itemCount = itemAlertCounts
                .computeIfAbsent(item.getId(), k -> new AtomicInteger(0))
                .incrementAndGet();
        int totalOrders = totalSupplierOrders.incrementAndGet();

        log.info("SUPPLIER REORDER NOTIFICATION (FR-602): supplier='{}', email='{}', item='{}', currentQty={}, minThreshold={}, alertCount={}",
                supplier != null ? supplier.getSupplierName() : "N/A",
                supplier != null ? supplier.getEmail() : "N/A",
                item.getItemName(),
                item.getCurrentQuantity(),
                item.getMinThreshold(),
                itemCount);

        return Map.of(
                "item", toResponse(item),
                "supplierOrdersCount", totalOrders
        );
    }

    @Transactional(readOnly = true)
    public List<Supplier> listSuppliers() {
        return supplierRepository.findAllByOrderByIdAsc();
    }

    @Transactional
    public InventoryItemResponse createItem(InventoryItemRequest request) {
        Supplier supplier = supplierRepository.findById(request.getSupplierId())
                .orElseThrow(() -> new ResourceNotFoundException("common.not_found"));

        InventoryItem item = new InventoryItem();
        item.setSupplier(supplier);
        item.setItemName(request.getItemName().trim());
        item.setCategory(normalizeCategory(request.getCategory()));
        item.setCurrentQuantity(request.getCurrentQuantity());
        item.setMinThreshold(request.getMinThreshold());
        item.setUnitPrice(request.getUnitPrice());

        return toResponse(itemRepository.save(item));
    }

    private InventoryItemResponse toResponse(InventoryItem item) {
        String category = normalizeCategory(item.getCategory());
        int alerts = itemAlertCounts.getOrDefault(item.getId(), new AtomicInteger(0)).get();
        return new InventoryItemResponse(
                String.valueOf(item.getId()),
                item.getItemName(),
                item.getItemName(),
                category,
                item.getCurrentQuantity() != null ? item.getCurrentQuantity() : 0,
                item.getMinThreshold() != null ? item.getMinThreshold() : 0,
                "وحدة",
                "unit",
                alerts
        );
    }

    private String normalizeCategory(String raw) {
        if (raw == null) return "BEVERAGES";
        String upper = raw.trim().toUpperCase(Locale.ROOT);
        if ("BEVERAGE".equals(upper) || "DRINKS".equals(upper)) return "BEVERAGES";
        if ("FOOD".equals(upper) || "SNACKS".equals(upper)) return "FOOD";
        if ("STATIONERY".equals(upper)) return "STATIONERY";
        return "BEVERAGES";
    }
}
