package com.winhub.api.member.repository;

import com.winhub.api.member.entity.MemberProfile;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface MemberRepository extends JpaRepository<MemberProfile, Long> {

    Optional<MemberProfile> findByEmailIgnoreCaseAndDeletedAtIsNull(String email);

    Optional<MemberProfile> findBySpecialIdAndDeletedAtIsNull(String specialId);

    boolean existsByPhoneAndIdNot(String phone, Long id);
}
