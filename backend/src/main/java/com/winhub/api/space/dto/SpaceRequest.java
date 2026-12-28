package com.winhub.api.space.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public class SpaceRequest {

    @NotBlank(message = "{validation.required}")
    @Size(max = 120)
    private String spaceName;

    @NotBlank(message = "{validation.required}")
    @Pattern(regexp = "^(SHARED_SEAT|PRIVACY_POD|MEETING_ROOM)$", message = "{common.bad_request}")
    private String spaceType;

    @NotNull(message = "{validation.required}")
    @Min(1)
    private Integer capacity;

    @NotNull(message = "{validation.required}")
    @DecimalMin("0.00")
    private BigDecimal hourlyRate;

    @DecimalMin("0.00")
    private BigDecimal bundle3hrRate;

    @DecimalMin("0.00")
    private BigDecimal bundle6hrRate;

    @Pattern(regexp = "^(available|maintenance|inactive)$")
    private String status = "available";

    public SpaceRequest() {
    }

    public String getSpaceName() {
        return spaceName;
    }

    public void setSpaceName(String spaceName) {
        this.spaceName = spaceName;
    }

    public String getSpaceType() {
        return spaceType;
    }

    public void setSpaceType(String spaceType) {
        this.spaceType = spaceType;
    }

    public Integer getCapacity() {
        return capacity;
    }

    public void setCapacity(Integer capacity) {
        this.capacity = capacity;
    }

    public BigDecimal getHourlyRate() {
        return hourlyRate;
    }

    public void setHourlyRate(BigDecimal hourlyRate) {
        this.hourlyRate = hourlyRate;
    }

    public BigDecimal getBundle3hrRate() {
        return bundle3hrRate;
    }

    public void setBundle3hrRate(BigDecimal bundle3hrRate) {
        this.bundle3hrRate = bundle3hrRate;
    }

    public BigDecimal getBundle6hrRate() {
        return bundle6hrRate;
    }

    public void setBundle6hrRate(BigDecimal bundle6hrRate) {
        this.bundle6hrRate = bundle6hrRate;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
