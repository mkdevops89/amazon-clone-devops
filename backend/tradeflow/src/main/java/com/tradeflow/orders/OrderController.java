package com.tradeflow.orders;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/tradeflow")
class OrderController {
    private final OrderService orders;

    OrderController(OrderService orders) {
        this.orders = orders;
    }

    @GetMapping("/stock")
    List<OrderService.Stock> stock() {
        return orders.stock();
    }

    @GetMapping("/orders/{id}")
    OrderService.Order find(@PathVariable UUID id) {
        return orders.find(id);
    }

    @PutMapping("/orders/{id}")
    ResponseEntity<OrderService.Order> place(@PathVariable UUID id, @RequestBody OrderRequest request) {
        Map<String, Integer> items = OrderService.validate(request.region(), request.items());
        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(orders.create(id, request.region(), items));
        } catch (DuplicateKeyException duplicate) {
            OrderService.Order existing = orders.find(id);
            if (existing.matches(request.region(), items)) {
                return ResponseEntity.ok(existing);
            }
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Order ID already in use");
        }
    }

    @GetMapping("/warehouse/orders")
    List<OrderService.QueueOrder> queue() {
        return orders.queue();
    }

    @PutMapping("/warehouse/orders/{id}/status")
    OrderService.Order advance(@PathVariable UUID id, @RequestBody FulfillmentRequest request) {
        return orders.advance(id, request.status());
    }

    record FulfillmentRequest(String status) {}
    record OrderRequest(String region, List<OrderService.Item> items) {}
}
