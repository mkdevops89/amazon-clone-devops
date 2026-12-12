package com.tradeflow.orders;

import static org.hamcrest.Matchers.hasItem;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:tradeflow;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password="
})
@AutoConfigureMockMvc
class OrderFlowTest {
    @Autowired
    private MockMvc mvc;

    @Test
    void orderPersistsAndRetryDoesNotReserveStockTwice() throws Exception {
        String path = "/api/tradeflow/orders/" + UUID.randomUUID();
        String order = """
                {"region":"APAC","items":[{"sku":"TF-3106","quantity":1}]}
                """;
        mvc.perform(put(path).contentType(MediaType.APPLICATION_JSON).content(order))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PLACED"))
                .andExpect(jsonPath("$.items[0].unitPrice").value(18.75));
        mvc.perform(put(path).contentType(MediaType.APPLICATION_JSON).content(order))
                .andExpect(status().isOk());
        mvc.perform(get(path))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].quantity").value(1));
        mvc.perform(get("/api/tradeflow/stock"))
                .andExpect(jsonPath("$[?(@.region == 'APAC' && @.sku == 'TF-3106')].available", hasItem(93)));
    }

    @Test
    void warehouseAdvancesOrderInSequenceAndRetryAddsNoDuplicateEvent() throws Exception {
        UUID id = UUID.randomUUID();
        String order = "/api/tradeflow/orders/" + id;
        String statusPath = "/api/tradeflow/warehouse/orders/" + id + "/status";
        mvc.perform(put(order).contentType(MediaType.APPLICATION_JSON).content("""
                {"region":"NA","items":[{"sku":"TF-2038","quantity":2}]}
                """)).andExpect(status().isCreated());
        mvc.perform(get("/api/tradeflow/warehouse/orders"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == '" + id + "')].units", hasItem(2)));
        mvc.perform(put(statusPath).contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"PACKED\"}"))
                .andExpect(status().isConflict());
        for (String state : new String[] {"PICKED", "PICKED", "PACKED", "SHIPPED"}) {
            mvc.perform(put(statusPath).contentType(MediaType.APPLICATION_JSON)
                            .content("{\"status\":\"" + state + "\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value(state));
        }
        mvc.perform(get(order))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.timeline.length()").value(4))
                .andExpect(jsonPath("$.timeline[0].status").value("PLACED"))
                .andExpect(jsonPath("$.timeline[3].status").value("SHIPPED"));
    }

    @Test
    void migrationAddsPlacedEventToAnExistingOrder() {
        var dataSource = new DriverManagerDataSource(
                "jdbc:h2:mem:warehouse-upgrade;MODE=MySQL;DB_CLOSE_DELAY=-1", "sa", "");
        var flyway = Flyway.configure().dataSource(dataSource)
                .locations("classpath:db/tradeflow").table("tradeflow_schema_history");
        flyway.target("1").load().migrate();
        String id = UUID.randomUUID().toString();
        String placedAt = "2026-12-12T17:58:00Z";
        var jdbc = new JdbcTemplate(dataSource);
        jdbc.update("INSERT INTO tf_order (id, region, placed_at, status) VALUES (?, 'APAC', ?, 'PLACED')", id, placedAt);

        flyway.target("2").load().migrate();

        assertEquals(placedAt, jdbc.queryForObject("""
                SELECT occurred_at FROM tf_order_event WHERE order_id = ? AND step_number = 1 AND status = 'PLACED'
                """, String.class, id));
    }

    @Test
    void insufficientStockRollsBackEarlierLinesAndOrder() throws Exception {
        String path = "/api/tradeflow/orders/" + UUID.randomUUID();
        String order = """
                {"region":"EU","items":[{"sku":"TF-1042","quantity":1},{"sku":"TF-3106","quantity":1}]}
                """;
        mvc.perform(put(path).contentType(MediaType.APPLICATION_JSON).content(order))
                .andExpect(status().isConflict());
        mvc.perform(get(path)).andExpect(status().isNotFound());
        mvc.perform(get("/api/tradeflow/stock"))
                .andExpect(jsonPath("$[?(@.region == 'EU' && @.sku == 'TF-1042')].available", hasItem(34)));
    }
}
