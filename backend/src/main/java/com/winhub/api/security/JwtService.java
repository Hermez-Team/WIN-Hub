package com.winhub.api.security;

import com.winhub.api.auth.entity.User;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    @Value("${app.security.jwt.secret}")
    private String jwtSecret;

    @Value("${app.security.jwt.expiration-minutes:60}")
    private long expirationMinutes;

    public JwtService() {
    }

    public String generateToken(User user) {
        return null;
    }

    public String extractSubject(String token) {
        return null;
    }

    public String extractRole(String token) {
        return null;
    }

    public boolean isTokenValid(String token, String expectedSubject) {
        return false;
    }

    public long getExpirationMinutes() {
        return expirationMinutes;
    }
}
