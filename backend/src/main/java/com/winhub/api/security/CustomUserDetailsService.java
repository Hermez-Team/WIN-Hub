package com.winhub.api.security;

import com.winhub.api.auth.entity.User;
import com.winhub.api.auth.repository.UserRepository;
import java.util.List;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    public CustomUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String identifier) throws UsernameNotFoundException {
        if (identifier == null || identifier.isBlank()) {
            throw new UsernameNotFoundException("User identifier is blank");
        }
        String normalized = identifier.trim();

        User user = userRepository.findByEmailIgnoreCaseOrPhone(normalized, normalized)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));

        Role role = user.getRole() != null ? user.getRole() : Role.MEMBER;
        String roleAuthority = "ROLE_" + role.name();

        return new org.springframework.security.core.userdetails.User(
                user.getEmail(),
                user.getPasswordHash(),
                true,
                true,
                true,
                true,
                List.of(new SimpleGrantedAuthority(roleAuthority))
        );
    }
}
