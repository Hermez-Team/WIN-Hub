package com.winhub.api.inventory.dto;

/**
 * Aligned with frontend {@code InventoryItem} TypeScript interface.
 */
public class InventoryItemResponse {

    private String itemId;
    private String nameAr;
    private String nameEn;
    private String category;
    private int quantity;
    private int minThreshold;
    private String unitAr;
    private String unitEn;
    private int supplierAlertCount;

    public InventoryItemResponse() {
    }

    public InventoryItemResponse(String itemId, String nameAr, String nameEn, String category,
                                 int quantity, int minThreshold, String unitAr, String unitEn,
                                 int supplierAlertCount) {
        this.itemId = itemId;
        this.nameAr = nameAr;
        this.nameEn = nameEn;
        this.category = category;
        this.quantity = quantity;
        this.minThreshold = minThreshold;
        this.unitAr = unitAr;
        this.unitEn = unitEn;
        this.supplierAlertCount = supplierAlertCount;
    }

    public String getItemId() {
        return itemId;
    }

    public String getNameAr() {
        return nameAr;
    }

    public String getNameEn() {
        return nameEn;
    }

    public String getCategory() {
        return category;
    }

    public int getQuantity() {
        return quantity;
    }

    public int getMinThreshold() {
        return minThreshold;
    }

    public String getUnitAr() {
        return unitAr;
    }

    public String getUnitEn() {
        return unitEn;
    }

    public int getSupplierAlertCount() {
        return supplierAlertCount;
    }
}
