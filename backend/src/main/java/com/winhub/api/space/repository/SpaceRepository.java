package com.winhub.api.space.repository;

import com.winhub.api.space.entity.Space;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SpaceRepository extends JpaRepository<Space, Integer> {

    List<Space> findBySpaceTypeIgnoreCase(String spaceType);

    List<Space> findAllByOrderByIdAsc();
}
