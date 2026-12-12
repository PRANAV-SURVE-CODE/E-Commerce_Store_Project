package com.example.ecommerce_store.repository;

import com.example.ecommerce_store.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {
    // Find all products belonging to a specific category ID
    List<Product> findByCategoryId(Long categoryId);

    // Search for products where the title contains a keyword (great for a search bar!)
    List<Product> findByTitleContainingIgnoreCase(String keyword);
}