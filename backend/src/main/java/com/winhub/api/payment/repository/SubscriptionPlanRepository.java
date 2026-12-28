package com.winhub.api.payment.repository;

import com.winhub.api.payment.entity.SubscriptionPlan;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SubscriptionPlanRepository extends JpaRepository<SubscriptionPlan, Integer> {

    List<SubscriptionPlan> findAllByOrderByMonthlyPriceAsc();

    Optional<SubscriptionPlan> findByPlanNameIgnoreCase(String planName);
}
