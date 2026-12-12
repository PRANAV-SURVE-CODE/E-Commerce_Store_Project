package com.example.ecommerce_store.controller;

import com.example.ecommerce_store.entity.Order;
import com.example.ecommerce_store.service.OrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    @Autowired
    private OrderService orderService;

    // POST endpoint for creating an order (You already tested this successfully!)
    @PostMapping
    public ResponseEntity<Order> createOrder(@RequestBody Order order) {
        Order createdOrder = orderService.createOrder(order);
        return ResponseEntity.ok(createdOrder);
    }

    // GET endpoint to fetch all orders
    @GetMapping
    public ResponseEntity<List<Order>> getAllOrders() {
        List<Order> orders = orderService.getAllOrders();
        return ResponseEntity.ok(orders);
    }

    // GET endpoint to fetch all orders for a specific user
    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Order>> getOrdersByUserId(@PathVariable Long userId) {
        List<Order> orders = orderService.getOrdersByUserId(userId);
        return ResponseEntity.ok(orders);
    }

    // GET endpoint to fetch a single order by its ID
    @GetMapping("/{id}")
    public ResponseEntity<Order> getOrderById(@PathVariable Long id) {
        Order order = orderService.getOrderById(id);
        return ResponseEntity.ok(order);
    }

    // DELETE endpoint to remove an order and restore product stock
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteOrder(@PathVariable Long id) {
        orderService.deleteOrder(id);
        return ResponseEntity.ok("Order with ID " + id + " deleted successfully and stock restored.");
    }

    // PATCH endpoint to update an order's status
    @PatchMapping("/{id}/status")
    public ResponseEntity<Order> updateOrderStatus(@PathVariable Long id, @RequestParam String status) {
        Order updatedOrder = orderService.updateOrderStatus(id, status);
        return ResponseEntity.ok(updatedOrder);
    }

    // PATCH endpoint to cancel an order
    @PatchMapping("/{id}/cancel")
    public ResponseEntity<Order> cancelOrder(@PathVariable Long id) {
        Order order = orderService.getOrderById(id);

        // Prevent cancellation if order is already shipped or delivered
        String currentStatus = order.getStatus();
        if ("Shipped".equalsIgnoreCase(currentStatus) || "Out for Delivery".equalsIgnoreCase(currentStatus) || "Delivered".equalsIgnoreCase(currentStatus) || "Cancelled".equalsIgnoreCase(currentStatus)) {
            throw new RuntimeException("Order cannot be cancelled at this stage.");
        }

        Order updatedOrder = orderService.updateOrderStatus(id, "Cancelled");
        return ResponseEntity.ok(updatedOrder);
    }

    // PATCH endpoint to request a return/refund
    @PatchMapping("/{id}/return")
    public ResponseEntity<Order> requestReturn(@PathVariable Long id, @RequestParam String reason) {
        Order order = orderService.getOrderById(id);

        // Ensure returns are only permitted for delivered orders
        if (!"Delivered".equalsIgnoreCase(order.getStatus())) {
            throw new RuntimeException("Returns can only be requested for delivered orders.");
        }

        order.setStatus("Return Requested: " + reason);
        Order updatedOrder = orderService.updateOrderStatus(id, order.getStatus());
        return ResponseEntity.ok(updatedOrder);
    }
}