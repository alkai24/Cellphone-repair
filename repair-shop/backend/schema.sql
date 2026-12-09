-- ==========================================
-- MULTI-BRANCH CELLPHONE REPAIR SHOP SCHEMA
-- ==========================================

CREATE TABLE user (
    user_id VARCHAR(36) PRIMARY KEY,
    shop_id VARCHAR(36) NULL,
    full_name VARCHAR(100) NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(150) UNIQUE NULL,
    password_hash VARCHAR(255) NOT NULL,
    account_status VARCHAR(20) DEFAULT 'active'
);

CREATE TABLE shop (
    shop_id VARCHAR(36) PRIMARY KEY,
    shop_name VARCHAR(100) NOT NULL,
    barangay VARCHAR(100) NOT NULL,
    city VARCHAR(100) NOT NULL,
    address VARCHAR(255),
    contact_number VARCHAR(20),
    status VARCHAR(20) DEFAULT 'active',
    owner_id VARCHAR(36),
    FOREIGN KEY (owner_id) REFERENCES user(user_id) ON DELETE SET NULL
);

CREATE TABLE role (
    role_id VARCHAR(36) PRIMARY KEY,
    role_name VARCHAR(50) UNIQUE NOT NULL,
    description VARCHAR(255)
);

ALTER TABLE user ADD CONSTRAINT fk_user_shop FOREIGN KEY (shop_id) REFERENCES shop(shop_id) ON DELETE SET NULL;

CREATE TABLE user_role (
    user_id VARCHAR(36),
    role_id VARCHAR(36),
    PRIMARY KEY (user_id, role_id),
    FOREIGN KEY (user_id) REFERENCES user(user_id) ON DELETE CASCADE,
    FOREIGN KEY (role_id) REFERENCES role(role_id) ON DELETE CASCADE
);

CREATE TABLE customer (
    customer_id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) UNIQUE NULL,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    phone_number VARCHAR(20),
    address VARCHAR(255),
    FOREIGN KEY (user_id) REFERENCES user(user_id) ON DELETE SET NULL
);

CREATE TABLE cellphone (
    cellphone_id VARCHAR(36) PRIMARY KEY,
    customer_id VARCHAR(36) NOT NULL,
    brand VARCHAR(50) NOT NULL,
    model VARCHAR(50) NOT NULL,
    device_type VARCHAR(50),
    imei VARCHAR(50) UNIQUE NOT NULL,
    color VARCHAR(30),
    FOREIGN KEY (customer_id) REFERENCES customer(customer_id) ON DELETE CASCADE
);

CREATE TABLE repair_request (
    request_id VARCHAR(36) PRIMARY KEY,
    request_number VARCHAR(50) UNIQUE NOT NULL,
    customer_id VARCHAR(36) NOT NULL,
    cellphone_id VARCHAR(36) NOT NULL,
    shop_id VARCHAR(36) NOT NULL,
    description TEXT,
    request_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) DEFAULT 'pending',
    FOREIGN KEY (customer_id) REFERENCES customer(customer_id),
    FOREIGN KEY (cellphone_id) REFERENCES cellphone(cellphone_id),
    FOREIGN KEY (shop_id) REFERENCES shop(shop_id)
);

CREATE TABLE repair_job (
    repair_id VARCHAR(36) PRIMARY KEY,
    job_number VARCHAR(50) UNIQUE NOT NULL,
    request_id VARCHAR(36) NULL,
    shop_id VARCHAR(36) NOT NULL,
    cellphone_id VARCHAR(36) NOT NULL,
    created_by VARCHAR(36) NOT NULL,
    technician_id VARCHAR(36) NULL,
    date_received DATETIME DEFAULT CURRENT_TIMESTAMP,
    problem_description TEXT,
    diagnosis TEXT,
    repair_status VARCHAR(50) DEFAULT 'pending',
    labor_cost DECIMAL(10,2) DEFAULT 0.00,
    estimated_completion_at DATETIME NULL,
    date_completed DATETIME NULL,
    date_released DATETIME NULL,
    warranty_days INT DEFAULT 30,
    FOREIGN KEY (request_id) REFERENCES repair_request(request_id) ON DELETE SET NULL,
    FOREIGN KEY (shop_id) REFERENCES shop(shop_id),
    FOREIGN KEY (cellphone_id) REFERENCES cellphone(cellphone_id),
    FOREIGN KEY (created_by) REFERENCES user(user_id),
    FOREIGN KEY (technician_id) REFERENCES user(user_id) ON DELETE SET NULL
);

CREATE TABLE labour (
    labour_id VARCHAR(36) PRIMARY KEY,
    labour_type VARCHAR(100) NOT NULL,
    cost DECIMAL(10,2) NOT NULL
);

CREATE TABLE service (
    service_id VARCHAR(36) PRIMARY KEY,
    service_name VARCHAR(100) NOT NULL,
    description TEXT,
    charge DECIMAL(10,2) NOT NULL,
    labour_id VARCHAR(36) NULL,
    shop_id VARCHAR(36) NULL,
    FOREIGN KEY (labour_id) REFERENCES labour(labour_id) ON DELETE SET NULL,
    FOREIGN KEY (shop_id) REFERENCES shop(shop_id) ON DELETE CASCADE
);

CREATE TABLE repair_service (
    repair_id VARCHAR(36),
    service_id VARCHAR(36),
    charge_at_time DECIMAL(10,2) NOT NULL,
    PRIMARY KEY (repair_id, service_id),
    FOREIGN KEY (repair_id) REFERENCES repair_job(repair_id) ON DELETE CASCADE,
    FOREIGN KEY (service_id) REFERENCES service(service_id)
);

CREATE TABLE spare_part (
    part_id VARCHAR(36) PRIMARY KEY,
    shop_id VARCHAR(36) NOT NULL,
    part_name VARCHAR(100) NOT NULL,
    compatible_model VARCHAR(100),
    stock_quantity INT NOT NULL DEFAULT 0,
    unit_price DECIMAL(10,2) NOT NULL,
    reorder_level INT DEFAULT 5,
    FOREIGN KEY (shop_id) REFERENCES shop(shop_id) ON DELETE CASCADE
);

CREATE TABLE repair_part (
    repair_id VARCHAR(36),
    part_id VARCHAR(36),
    quantity_used INT NOT NULL,
    unit_price_at_use DECIMAL(10,2) NOT NULL,
    PRIMARY KEY (repair_id, part_id),
    FOREIGN KEY (repair_id) REFERENCES repair_job(repair_id) ON DELETE CASCADE,
    FOREIGN KEY (part_id) REFERENCES spare_part(part_id)
);

CREATE TABLE payment (
    payment_id VARCHAR(36) PRIMARY KEY,
    repair_id VARCHAR(36) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    payment_method VARCHAR(50),
    payment_status VARCHAR(20) DEFAULT 'paid',
    FOREIGN KEY (repair_id) REFERENCES repair_job(repair_id) ON DELETE CASCADE
);

CREATE TABLE repair_status_history (
    history_id VARCHAR(36) PRIMARY KEY,
    repair_id VARCHAR(36) NOT NULL,
    old_status VARCHAR(50),
    new_status VARCHAR(50) NOT NULL,
    changed_by VARCHAR(36) NULL,
    changed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    note TEXT,
    FOREIGN KEY (repair_id) REFERENCES repair_job(repair_id) ON DELETE CASCADE,
    FOREIGN KEY (changed_by) REFERENCES user(user_id) ON DELETE SET NULL
);

CREATE TABLE repair_note (
    note_id VARCHAR(36) PRIMARY KEY,
    repair_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    note_text TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (repair_id) REFERENCES repair_job(repair_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES user(user_id) ON DELETE CASCADE
);

CREATE TABLE activity_log (
    log_id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    action VARCHAR(100) NOT NULL,
    table_name VARCHAR(50),
    record_id VARCHAR(36),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES user(user_id) ON DELETE CASCADE
);
