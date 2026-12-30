package com.winhub.api.space.repository;

import com.winhub.api.space.entity.Space;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface SpaceRepository extends JpaRepository<Space, Integer> {

    List<Space> findBySpaceTypeIgnoreCase(String spaceType);

    List<Space> findAllByOrderByIdAsc();

    /**
     * Acquires a database-level pessimistic write lock (UPDLOCK/ROWLOCK on SQL Server)
     * on the Space row to serialize concurrent booking capacity checks (FR-202).
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM Space s WHERE s.id = :id")
    Optional<Space> findByIdForUpdate(@Param("id") Integer id);
}
