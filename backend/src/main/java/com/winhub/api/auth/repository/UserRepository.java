package com.winhub.api.auth.repository;

import com.winhub.api.auth.entity.User;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    Optional<User> findByPhone(String phone);

    Optional<User> findByEmailIgnoreCaseOrPhone(String email, String phone);

    Optional<User> findBySpecialId(String specialId);

    boolean existsByEmail(String email);

    boolean existsByPhone(String phone);

    boolean existsBySpecialId(String specialId);
}
