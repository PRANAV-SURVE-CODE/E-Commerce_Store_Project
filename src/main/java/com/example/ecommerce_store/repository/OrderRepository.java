package com.example.ecommerce_store.repository;

import com.example.ecommerce_store.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {
    // Find all orders associated with a specific user ID
    List<Order> findByUserId(Long userId);
}