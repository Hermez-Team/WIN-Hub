package com.winhub.api.booking.repository;

import com.winhub.api.booking.entity.Booking;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Integer> {

    @EntityGraph(attributePaths = {"user", "space"})
    List<Booking> findAllByOrderByStartTimeDesc();

    @EntityGraph(attributePaths = {"user", "space"})
    List<Booking> findByUserIdOrderByStartTimeDesc(Integer userId);

    @EntityGraph(attributePaths = {"user", "space"})
    Optional<Booking> findWithDetailsById(Integer id);

    @EntityGraph(attributePaths = {"user", "space"})
    Optional<Booking> findByEntryQrToken(String entryQrToken);

    @EntityGraph(attributePaths = {"user", "space"})
    @Query("SELECT b FROM Booking b WHERE b.space.id IN :spaceIds "
            + "AND LOWER(b.status) NOT IN :excludedStatuses "
            + "AND b.startTime < :rangeEnd AND b.endTime > :rangeStart")
    List<Booking> findOverlappingBookings(
            @Param("spaceIds") Collection<Integer> spaceIds,
            @Param("excludedStatuses") Collection<String> excludedStatuses,
            @Param("rangeStart") Instant rangeStart,
            @Param("rangeEnd") Instant rangeEnd);

    @Query("SELECT COUNT(b) FROM Booking b WHERE b.space.id = :spaceId "
            + "AND LOWER(b.status) NOT IN ('cancelled', 'completed') "
            + "AND b.startTime < :rangeEnd AND b.endTime > :rangeStart")
    long countActiveOverlappingForSpace(
            @Param("spaceId") Integer spaceId,
            @Param("rangeStart") Instant rangeStart,
            @Param("rangeEnd") Instant rangeEnd);

    @EntityGraph(attributePaths = {"user", "space"})
    @Query("SELECT b FROM Booking b WHERE (LOWER(b.user.phone) = LOWER(:q) "
            + "OR LOWER(b.user.email) = LOWER(:q) "
            + "OR LOWER(b.user.qrCodeToken) = LOWER(:q)) "
            + "ORDER BY b.startTime DESC")
    List<Booking> findByMemberLookup(@Param("q") String query);
}
