package com.example.ecommerce_store.service;

import com.example.ecommerce_store.entity.Order;
import com.example.ecommerce_store.entity.OrderItem;
import com.example.ecommerce_store.entity.Product;
import com.example.ecommerce_store.repository.OrderRepository;
import com.example.ecommerce_store.repository.ProductRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class OrderService {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private ProductRepository productRepository;

    public List<Order> getOrdersByUserId(Long userId) {
        return orderRepository.findByUserId(userId);
    }

    @Transactional
    public Order createOrder(Order order) {
        double total = 0.0;

        if (order.getOrderItems() != null && !order.getOrderItems().isEmpty()) {
            for (OrderItem item : order.getOrderItems()) {
                // Fetch product from database to get current price and stock
                Product product = productRepository.findById(item.getProduct().getId())
                        .orElseThrow(() -> new RuntimeException("Product not found with id: " + item.getProduct().getId()));

                // Check if sufficient stock is available
                if (product.getStockQuantity() < item.getQuantity()) {
                    throw new RuntimeException("Insufficient stock for product id: " + product.getId()
                            + " (Available: " + product.getStockQuantity() + ")");
                }

                // Deduct stock and save product inventory update
                product.setStockQuantity(product.getStockQuantity() - item.getQuantity());
                productRepository.save(product);

                // Set item price and associate the parent order reference
                item.setPrice(product.getPrice());
                item.setOrder(order);

                // Accumulate total amount
                total += product.getPrice() * item.getQuantity();
            }
        } else {
            throw new RuntimeException("Order must contain at least one item.");
        }

        // Set calculated fields
        order.setTotalPrice(total);
        if (order.getStatus() == null || order.getStatus().trim().isEmpty()) {
            order.setStatus("PENDING");
        }
        if (order.getOrderDate() == null) {
            order.setOrderDate(LocalDate.now().toString());
        }

        return orderRepository.save(order);
    }

    public List<Order> getAllOrders() {
        return orderRepository.findAll();
    }

    public Order getOrderById(Long id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Order not found with id: " + id));
    }

    @Transactional
    public Order updateOrderStatus(Long id, String status) {
        Order order = getOrderById(id);
        order.setStatus(status);
        return orderRepository.save(order);
    }

    @Transactional
    public void deleteOrder(Long id) {
        Order order = getOrderById(id);

        // Restore product stock quantities before deleting the order
        if (order.getOrderItems() != null) {
            for (OrderItem item : order.getOrderItems()) {
                Product product = productRepository.findById(item.getProduct().getId())
                        .orElse(null);
                if (product != null) {
                    product.setStockQuantity(product.getStockQuantity() + item.getQuantity());
                    productRepository.save(product);
                }
            }
        }

        orderRepository.delete(order);
    }
}