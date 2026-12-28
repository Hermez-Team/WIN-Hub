package com.winhub.api.event.repository;

import com.winhub.api.event.entity.Event;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface EventRepository extends JpaRepository<Event, Integer> {

    List<Event> findAllByOrderByEventDateAsc();
}
