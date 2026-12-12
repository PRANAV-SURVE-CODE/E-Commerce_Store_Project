package com.example.ecommerce_store.service;

import com.example.ecommerce_store.entity.CartItem;
import com.example.ecommerce_store.entity.Product;
import com.example.ecommerce_store.repository.CartRepository;
import com.example.ecommerce_store.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CartService {

    private final CartRepository cartRepository;
    private final ProductRepository productRepository;

    public CartService(CartRepository cartRepository, ProductRepository productRepository) {
        this.cartRepository = cartRepository;
        this.productRepository = productRepository;
    }

    @Transactional
    public CartItem addToCart(CartItem cartItem) {
        // Validate that product exists
        Product product = productRepository.findById(cartItem.getProduct().getId())
                .orElseThrow(() -> new RuntimeException("Product not found"));

        // Optional: Check if the user already has this item in the cart, and update quantity instead
        List<CartItem> userCart = cartRepository.findByUserId(cartItem.getUserId());
        for (CartItem item : userCart) {
            if (item.getProduct().getId().equals(product.getId())) {
                item.setQuantity(item.getQuantity() + cartItem.getQuantity());
                return cartRepository.save(item);
            }
        }

        return cartRepository.save(cartItem);
    }

    public List<CartItem> getCartByUserId(Long userId) {
        return cartRepository.findByUserId(userId);
    }

    @Transactional
    public void clearCart(Long userId) {
        cartRepository.deleteByUserId(userId);
    }
}