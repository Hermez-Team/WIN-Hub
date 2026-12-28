package com.winhub.api.checkin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class CheckInRequest {

    @NotBlank(message = "{validation.required}")
    @Size(max = 255)
    private String query;

    public CheckInRequest() {
    }

    public CheckInRequest(String query) {
        this.query = query;
    }

    public String getQuery() {
        return query;
    }

    public void setQuery(String query) {
        this.query = query;
    }
}
