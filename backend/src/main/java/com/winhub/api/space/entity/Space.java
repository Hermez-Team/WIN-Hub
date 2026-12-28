package com.winhub.api.space.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;

@Entity
@Table(name = "SPACES")
public class Space {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "space_id")
    private Integer id;

    @Column(name = "space_name", nullable = false, length = 120)
    private String spaceName;

    @Column(name = "space_type", nullable = false, length = 50)
    private String spaceType;

    @Column(name = "capacity", nullable = false)
    private Integer capacity;

    @Column(name = "hourly_rate", nullable = false, precision = 10, scale = 2)
    private BigDecimal hourlyRate;

    @Column(name = "bundle_3hr_rate", precision = 10, scale = 2)
    private BigDecimal bundle3hrRate;

    @Column(name = "bundle_6hr_rate", precision = 10, scale = 2)
    private BigDecimal bundle6hrRate;

    @Column(name = "status", nullable = false, length = 30)
    private String status = "available";

    public Space() {
    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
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
