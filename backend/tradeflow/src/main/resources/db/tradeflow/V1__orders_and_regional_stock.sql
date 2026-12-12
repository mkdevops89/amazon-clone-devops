CREATE TABLE tf_product (
    sku VARCHAR(24) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL
);

CREATE TABLE tf_stock (
    region VARCHAR(24) NOT NULL,
    sku VARCHAR(24) NOT NULL,
    available INT NOT NULL CHECK (available >= 0),
    PRIMARY KEY (region, sku),
    CONSTRAINT tf_stock_sku_fk FOREIGN KEY (sku) REFERENCES tf_product (sku)
);

CREATE TABLE tf_order (
    id CHAR(36) PRIMARY KEY,
    region VARCHAR(24) NOT NULL,
    placed_at VARCHAR(40) NOT NULL,
    status VARCHAR(24) NOT NULL
);

CREATE TABLE tf_order_line (
    order_id CHAR(36) NOT NULL,
    sku VARCHAR(24) NOT NULL,
    name VARCHAR(100) NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(10, 2) NOT NULL,
    PRIMARY KEY (order_id, sku),
    CONSTRAINT tf_order_line_order_fk FOREIGN KEY (order_id) REFERENCES tf_order (id)
);

INSERT INTO tf_product (sku, name, unit_price) VALUES
    ('TF-1042', 'Industrial barcode scanner', 189.00),
    ('TF-2038', 'Reusable storage tote', 24.50),
    ('TF-3106', 'Thermal label rolls', 18.75),
    ('TF-4220', 'Heavy-duty pallet wrap', 42.00),
    ('TF-5074', 'Cut-resistant work gloves', 15.25),
    ('TF-6018', 'Modular shelf divider', 12.50);

INSERT INTO tf_stock (region, sku, available) VALUES
    ('NA', 'TF-1042', 128), ('EU', 'TF-1042', 34), ('APAC', 'TF-1042', 12),
    ('NA', 'TF-2038', 640), ('EU', 'TF-2038', 215), ('APAC', 'TF-2038', 180),
    ('NA', 'TF-3106', 320), ('EU', 'TF-3106', 0), ('APAC', 'TF-3106', 94),
    ('NA', 'TF-4220', 16), ('EU', 'TF-4220', 180), ('APAC', 'TF-4220', 6),
    ('NA', 'TF-5074', 0), ('EU', 'TF-5074', 90), ('APAC', 'TF-5074', 24),
    ('NA', 'TF-6018', 96), ('EU', 'TF-6018', 8), ('APAC', 'TF-6018', 0);
