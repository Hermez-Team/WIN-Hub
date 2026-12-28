package com.winhub.api.inventory.repository;

import com.winhub.api.inventory.entity.InventoryItem;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface InventoryItemRepository extends JpaRepository<InventoryItem, Integer> {

    @EntityGraph(attributePaths = {"supplier"})
    List<InventoryItem> findAllByOrderByIdAsc();
}
