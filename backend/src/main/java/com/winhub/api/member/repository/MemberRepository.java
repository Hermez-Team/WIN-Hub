package com.winhub.api.member.repository;

import com.winhub.api.member.entity.MemberProfile;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface MemberRepository extends JpaRepository<MemberProfile, Integer> {

    Optional<MemberProfile> findByEmailIgnoreCase(String email);

    Optional<MemberProfile> findByQrCodeToken(String qrCodeToken);

    boolean existsByPhoneAndIdNot(String phone, Integer id);
}
