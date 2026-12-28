package com.winhub.api.payment.repository;

import com.winhub.api.payment.entity.Subscription;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SubscriptionRepository extends JpaRepository<Subscription, Integer> {

    @EntityGraph(attributePaths = {"plan"})
    Optional<Subscription> findFirstByUserIdAndStatusIgnoreCaseOrderByEndDateDesc(Integer userId, String status);

    @EntityGraph(attributePaths = {"plan"})
    List<Subscription> findByUserIdAndStatusIgnoreCase(Integer userId, String status);

    @EntityGraph(attributePaths = {"user", "plan"})
    List<Subscription> findByStatusIgnoreCaseAndEndDateBefore(String status, LocalDate cutoffDate);

    @EntityGraph(attributePaths = {"user", "plan"})
    List<Subscription> findByStatusIgnoreCaseAndEndDateBetween(String status, LocalDate from, LocalDate to);
}
