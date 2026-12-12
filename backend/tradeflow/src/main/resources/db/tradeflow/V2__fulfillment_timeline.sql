CREATE TABLE tf_order_event (
    order_id CHAR(36) NOT NULL,
    step_number INT NOT NULL,
    status VARCHAR(24) NOT NULL,
    occurred_at VARCHAR(40) NOT NULL,
    PRIMARY KEY (order_id, step_number),
    CONSTRAINT tf_order_event_order_fk FOREIGN KEY (order_id) REFERENCES tf_order (id)
);

INSERT INTO tf_order_event (order_id, step_number, status, occurred_at)
SELECT id, 1, 'PLACED', placed_at FROM tf_order;
