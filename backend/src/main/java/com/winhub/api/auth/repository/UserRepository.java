package com.winhub.api.auth.repository;

import com.winhub.api.auth.entity.User;
import com.winhub.api.security.Role;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface UserRepository extends JpaRepository<User, Integer> {

    Optional<User> findByEmail(String email);

    Optional<User> findByPhone(String phone);

    Optional<User> findByEmailIgnoreCaseOrPhone(String email, String phone);

    Optional<User> findByQrCodeToken(String qrCodeToken);

    boolean existsByEmail(String email);

    boolean existsByPhone(String phone);

    boolean existsByPhoneAndIdNot(String phone, Integer id);

    boolean existsByQrCodeToken(String qrCodeToken);

    long countByRole(Role role);

    @Query("SELECT u FROM User u WHERE LOWER(u.fullName) LIKE LOWER(CONCAT('%', :q, '%')) "
            + "OR LOWER(u.email) LIKE LOWER(CONCAT('%', :q, '%')) "
            + "OR LOWER(COALESCE(u.phone, '')) LIKE LOWER(CONCAT('%', :q, '%')) "
            + "OR LOWER(u.qrCodeToken) LIKE LOWER(CONCAT('%', :q, '%')) "
            + "ORDER BY u.id ASC")
    List<User> searchUsers(@Param("q") String query);
}
