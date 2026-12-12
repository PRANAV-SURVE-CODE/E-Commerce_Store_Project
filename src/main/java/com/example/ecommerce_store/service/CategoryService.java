package com.example.ecommerce_store.service;

import com.example.ecommerce_store.entity.Category;
import com.example.ecommerce_store.repository.CategoryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class CategoryService {

    @Autowired
    private CategoryRepository categoryRepository;

    // Get all categories (e.g., to show in a navigation bar)
    public List<Category> getAllCategories() {
        return categoryRepository.findAll();
    }

    // Save a new category (Admin feature)
    public Category saveCategory(Category category) {
        return categoryRepository.save(category);
    }

    // Find category by ID
    public Optional<Category> getCategoryById(Long id) {
        return categoryRepository.findById(id);
    }
}