package com.example.ecommerce_store.service;

import com.example.ecommerce_store.entity.Category;
import com.example.ecommerce_store.entity.Product;
import com.example.ecommerce_store.repository.CategoryRepository;
import com.example.ecommerce_store.repository.ProductRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class ProductService {

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    // Get all products for the store home page
    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    // Get a single product by its ID (for a product detail page)
    public Optional<Product> getProductById(Long id) {
        return productRepository.findById(id);
    }

    // Save or update a product with dynamic category lookup/creation
    public Product saveProduct(Product product) {
        if (product.getCategory() != null) {
            String catName = product.getCategory().getName();
            if (catName != null && !catName.trim().isEmpty()) {
                // Find existing category by name, or create and save a new one if it doesn't exist
                Category category = categoryRepository.findByName(catName)
                        .orElseGet(() -> {
                            Category newCategory = new Category();
                            newCategory.setName(catName);
                            return categoryRepository.save(newCategory);
                        });
                product.setCategory(category);
            }
        }
        return productRepository.save(product);
    }

    // Get all products belonging to a specific category
    public List<Product> getProductsByCategory(Long categoryId) {
        return productRepository.findByCategoryId(categoryId);
    }

    // Search products by keyword (for the search bar)
    public List<Product> searchProducts(String keyword) {
        return productRepository.findByTitleContainingIgnoreCase(keyword);
    }

    // Delete a product by ID
    public void deleteProduct(Long id) {
        productRepository.deleteById(id);
    }

    // --- PAGINATED PRODUCTS METHOD ---
    public Page<Product> getPaginatedProducts(Pageable pageable) {
        return productRepository.findAll(pageable);
    }
}