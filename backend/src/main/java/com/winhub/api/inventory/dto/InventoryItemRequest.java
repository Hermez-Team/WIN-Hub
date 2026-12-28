package com.winhub.api.inventory.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public class InventoryItemRequest {

    @NotNull(message = "{validation.required}")
    private Integer supplierId;

    @NotBlank(message = "{validation.required}")
    @Size(max = 150)
    private String itemName;

    @NotBlank(message = "{validation.required}")
    @Pattern(regexp = "^(BEVERAGES|FOOD|STATIONERY)$", message = "{common.bad_request}")
    private String category;

    @NotNull(message = "{validation.required}")
    @Min(0)
    private Integer currentQuantity;

    @NotNull(message = "{validation.required}")
    @Min(0)
    private Integer minThreshold;

    @NotNull(message = "{validation.required}")
    @DecimalMin("0.00")
    private BigDecimal unitPrice;

    public InventoryItemRequest() {
    }

    public Integer getSupplierId() {
        return supplierId;
    }

    public void setSupplierId(Integer supplierId) {
        this.supplierId = supplierId;
    }

    public String getItemName() {
        return itemName;
    }

    public void setItemName(String itemName) {
        this.itemName = itemName;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public Integer getCurrentQuantity() {
        return currentQuantity;
    }

    public void setCurrentQuantity(Integer currentQuantity) {
        this.currentQuantity = currentQuantity;
    }

    public Integer getMinThreshold() {
        return minThreshold;
    }

    public void setMinThreshold(Integer minThreshold) {
        this.minThreshold = minThreshold;
    }

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    public void setUnitPrice(BigDecimal unitPrice) {
        this.unitPrice = unitPrice;
    }
}
