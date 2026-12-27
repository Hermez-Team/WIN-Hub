package com.winhub.api.security;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import java.util.Locale;

/**
 * Maps {@link Role} to lowercase SQL values ({@code member}, {@code staff}, {@code admin})
 * matching the {@code dbo.USERS.role} default, while reading any casing safely.
 */
@Converter
public class RoleAttributeConverter implements AttributeConverter<Role, String> {

    @Override
    public String convertToDatabaseColumn(Role attribute) {
        if (attribute == null) {
            return Role.MEMBER.name().toLowerCase(Locale.ROOT);
        }
        return attribute.name().toLowerCase(Locale.ROOT);
    }

    @Override
    public Role convertToEntityAttribute(String dbData) {
        if (dbData == null || dbData.isBlank()) {
            return Role.MEMBER;
        }
        return Role.valueOf(dbData.trim().toUpperCase(Locale.ROOT));
    }
}
