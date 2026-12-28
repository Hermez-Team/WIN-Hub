package com.winhub.api.event.repository;

import com.winhub.api.event.entity.EventRegistration;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface EventRegistrationRepository extends JpaRepository<EventRegistration, Integer> {

    @EntityGraph(attributePaths = {"user", "event"})
    List<EventRegistration> findByEventId(Integer eventId);

    Optional<EventRegistration> findByEventIdAndUserId(Integer eventId, Integer userId);

    long countByEventIdAndStatusIgnoreCase(Integer eventId, String status);

    void deleteByEventId(Integer eventId);
}
