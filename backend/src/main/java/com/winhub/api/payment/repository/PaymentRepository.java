package com.winhub.api.payment.repository;

import com.winhub.api.payment.entity.Payment;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Integer> {

    @EntityGraph(attributePaths = {"booking", "booking.user", "subscription", "subscription.user", "subscription.plan"})
    Optional<Payment> findWithDetailsById(Integer id);

    Optional<Payment> findFirstByBookingIdOrderByPaidAtDesc(Integer bookingId);

    @EntityGraph(attributePaths = {"booking", "subscription", "subscription.plan"})
    List<Payment> findAllByOrderByPaidAtDesc();

    @EntityGraph(attributePaths = {"booking", "subscription", "subscription.plan"})
    @Query("SELECT p FROM Payment p LEFT JOIN p.booking b LEFT JOIN p.subscription s "
            + "WHERE (b IS NOT NULL AND b.user.id = :userId) "
            + "OR (s IS NOT NULL AND s.user.id = :userId) "
            + "ORDER BY p.paidAt DESC")
    List<Payment> findByUserIdOrderByPaidAtDesc(@Param("userId") Integer userId);
}
