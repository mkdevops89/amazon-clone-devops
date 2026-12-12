package com.tradeflow.orders;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
class OrderService {
    private static final List<String> FULFILLMENT = List.of("PLACED", "PICKED", "PACKED", "SHIPPED");
    private static final Set<String> REGIONS = Set.of("NA", "EU", "APAC");
    private final JdbcTemplate jdbc;

    OrderService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    List<Stock> stock() {
        return jdbc.query("SELECT region, sku, available FROM tf_stock ORDER BY region, sku",
                (row, index) -> new Stock(row.getString("region"), row.getString("sku"), row.getInt("available")));
    }

    @Transactional
    Order create(UUID id, String region, Map<String, Integer> items) {
        String placedAt = Instant.now().toString();
        jdbc.update("INSERT INTO tf_order (id, region, placed_at, status) VALUES (?, ?, ?, 'PLACED')",
                id.toString(), region, placedAt);

        for (var item : items.entrySet()) {
            int updated = jdbc.update("""
                    UPDATE tf_stock SET available = available - ?
                    WHERE region = ? AND sku = ? AND available >= ?
                    """, item.getValue(), region, item.getKey(), item.getValue());
            if (updated == 0) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Insufficient stock for " + item.getKey());
            }
            jdbc.update("""
                    INSERT INTO tf_order_line (order_id, sku, name, quantity, unit_price)
                    SELECT ?, sku, name, ?, unit_price FROM tf_product WHERE sku = ?
                    """, id.toString(), item.getValue(), item.getKey());
        }
        recordEvent(id, 1, "PLACED", placedAt);
        return find(id);
    }

    List<QueueOrder> queue() {
        return jdbc.query("""
                SELECT o.id, o.region, o.placed_at, o.status, SUM(l.quantity) AS units
                FROM tf_order o JOIN tf_order_line l ON l.order_id = o.id
                GROUP BY o.id, o.region, o.placed_at, o.status
                ORDER BY o.placed_at DESC, o.id
                """, (row, index) -> new QueueOrder(UUID.fromString(row.getString("id")), row.getString("region"),
                        row.getString("placed_at"), row.getString("status"), row.getLong("units")));
    }

    @Transactional
    Order advance(UUID id, String requestedStatus) {
        int target = requestedStatus == null ? -1 : FULFILLMENT.indexOf(requestedStatus);
        if (target < 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a fulfillment status");
        }
        int changed = jdbc.update("UPDATE tf_order SET status = ? WHERE id = ? AND status = ?",
                requestedStatus, id.toString(), FULFILLMENT.get(target - 1));
        if (changed == 1) {
            recordEvent(id, target + 1, requestedStatus, Instant.now().toString());
            return find(id);
        }
        Order order = find(id);
        if (requestedStatus.equals(order.status())) {
            return order;
        }
        throw new ResponseStatusException(HttpStatus.CONFLICT, "Order status changed. Refresh before retrying");
    }

    private void recordEvent(UUID id, int step, String status, String occurredAt) {
        jdbc.update("INSERT INTO tf_order_event (order_id, step_number, status, occurred_at) VALUES (?, ?, ?, ?)",
                id.toString(), step, status, occurredAt);
    }

    @Transactional(readOnly = true)
    Order find(UUID id) {
        try {
            OrderHeader header = jdbc.queryForObject("SELECT region, placed_at, status FROM tf_order WHERE id = ?",
                    (row, index) -> new OrderHeader(row.getString("region"), row.getString("placed_at"),
                            row.getString("status")), id.toString());
            return new Order(id, header.region(), header.placedAt(), header.status(), lines(id), events(id));
        } catch (EmptyResultDataAccessException ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found");
        }
    }

    private List<OrderLine> lines(UUID id) {
        return jdbc.query("""
                SELECT sku, name, quantity, unit_price FROM tf_order_line WHERE order_id = ? ORDER BY sku
                """, (row, index) -> new OrderLine(row.getString("sku"), row.getString("name"),
                        row.getInt("quantity"), row.getBigDecimal("unit_price")), id.toString());
    }

    private List<OrderEvent> events(UUID id) {
        return jdbc.query("""
                SELECT status, occurred_at FROM tf_order_event WHERE order_id = ? ORDER BY step_number
                """, (row, index) -> new OrderEvent(row.getString("status"), row.getString("occurred_at")), id.toString());
    }

    static Map<String, Integer> validate(String region, List<Item> items) {
        if (region == null || !REGIONS.contains(region) || items == null || items.isEmpty() || items.size() > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid region and 1 to 50 distinct items");
        }
        Map<String, Integer> validated = new TreeMap<>();
        for (Item item : items) {
            if (item == null || item.sku() == null || !item.sku().matches("TF-[0-9]{4}")
                    || item.quantity() < 1 || item.quantity() > 999
                    || validated.putIfAbsent(item.sku(), item.quantity()) != null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Items must have a unique TradeFlow SKU and a valid quantity");
            }
        }
        return validated;
    }

    private record OrderHeader(String region, String placedAt, String status) {}
    record Item(String sku, int quantity) {}
    record Stock(String region, String sku, int available) {}
    record OrderLine(String sku, String name, int quantity, BigDecimal unitPrice) {}
    record QueueOrder(UUID id, String region, String placedAt, String status, long units) {}
    record OrderEvent(String status, String occurredAt) {}
    record Order(UUID id, String region, String placedAt, String status, List<OrderLine> items, List<OrderEvent> timeline) {
        boolean matches(String region, Map<String, Integer> quantities) {
            return this.region.equals(region) && items.stream()
                    .collect(Collectors.toMap(OrderLine::sku, OrderLine::quantity)).equals(quantities);
        }
    }
}
