-- --------------------------------------------------------------
-- Database schema for Multi-Branch Cellphone Repair Shop Management
-- --------------------------------------------------------------

SET FOREIGN_KEY_CHECKS = 0;

-- --------------------------------------------------------------
-- Table: role
-- --------------------------------------------------------------
CREATE TABLE `role` (
    `role_id`      INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `role_name`    VARCHAR(50) NOT NULL UNIQUE,
    `description`  TEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: user
-- --------------------------------------------------------------
CREATE TABLE `user` (
    `user_id`          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `shop_id`          INT UNSIGNED NULL,
    `full_name`        VARCHAR(150) NOT NULL,
    `username`         VARCHAR(50) NOT NULL UNIQUE,
    `email`            VARCHAR(150) NULL UNIQUE,
    `password_hash`    VARCHAR(255) NOT NULL,
    `account_status`  ENUM('active','disabled','pending') NOT NULL DEFAULT 'active'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: shop
-- --------------------------------------------------------------
CREATE TABLE `shop` (
    `shop_id`          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `shop_name`        VARCHAR(150) NOT NULL,
    `barangay`         VARCHAR(100) NOT NULL,
    `city`             VARCHAR(100) NOT NULL,
    `address`          VARCHAR(255) NOT NULL,
    `contact_number`   VARCHAR(30) NOT NULL,
    `status`           ENUM('active','inactive') NOT NULL DEFAULT 'active',
    `owner_id`         INT UNSIGNED NOT NULL,
    CONSTRAINT `fk_shop_owner` FOREIGN KEY (`owner_id`) REFERENCES `user`(`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

ALTER TABLE `user`
    ADD CONSTRAINT `fk_user_shop` FOREIGN KEY (`shop_id`) REFERENCES `shop`(`shop_id`)
        ON DELETE SET NULL ON UPDATE CASCADE;

-- --------------------------------------------------------------
-- Table: user_role (many-to-many)
-- --------------------------------------------------------------
CREATE TABLE `user_role` (
    `user_id` INT UNSIGNED NOT NULL,
    `role_id` INT UNSIGNED NOT NULL,
    PRIMARY KEY (`user_id`, `role_id`),
    CONSTRAINT `fk_userrole_user` FOREIGN KEY (`user_id`) REFERENCES `user`(`user_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_userrole_role` FOREIGN KEY (`role_id`) REFERENCES `role`(`role_id`)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: customer
-- --------------------------------------------------------------
CREATE TABLE `customer` (
    `customer_id`   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `user_id`       INT UNSIGNED NULL UNIQUE,
    `first_name`    VARCHAR(100) NOT NULL,
    `last_name`     VARCHAR(100) NOT NULL,
    `phone_number` VARCHAR(30) NOT NULL,
    `address`       VARCHAR(255) NOT NULL,
    CONSTRAINT `fk_customer_user` FOREIGN KEY (`user_id`) REFERENCES `user`(`user_id`)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: cellphone
-- --------------------------------------------------------------
CREATE TABLE `cellphone` (
    `cellphone_id`   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `customer_id`    INT UNSIGNED NOT NULL,
    `brand`          VARCHAR(100) NOT NULL,
    `model`          VARCHAR(100) NOT NULL,
    `device_type`    VARCHAR(50) NOT NULL,
    `imei`           VARCHAR(30) NOT NULL UNIQUE,
    `color`          VARCHAR(50) NOT NULL,
    CONSTRAINT `fk_cellphone_customer` FOREIGN KEY (`customer_id`) REFERENCES `customer`(`customer_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: repair_request
-- --------------------------------------------------------------
CREATE TABLE `repair_request` (
    `request_id`       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `request_number`   VARCHAR(20) NOT NULL UNIQUE,
    `customer_id`      INT UNSIGNED NOT NULL,
    `cellphone_id`     INT UNSIGNED NOT NULL,
    `shop_id`          INT UNSIGNED NOT NULL,
    `description`      TEXT NOT NULL,
    `request_date`     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `status`           ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
    CONSTRAINT `fk_req_customer` FOREIGN KEY (`customer_id`) REFERENCES `customer`(`customer_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_req_cellphone` FOREIGN KEY (`cellphone_id`) REFERENCES `cellphone`(`cellphone_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_req_shop` FOREIGN KEY (`shop_id`) REFERENCES `shop`(`shop_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: repair_job
-- --------------------------------------------------------------
CREATE TABLE `repair_job` (
    `repair_id`                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `job_number`               VARCHAR(20) NOT NULL UNIQUE,
    `request_id`               INT UNSIGNED NULL,
    `shop_id`                  INT UNSIGNED NOT NULL,
    `cellphone_id`             INT UNSIGNED NOT NULL,
    `created_by`               INT UNSIGNED NOT NULL,
    `technician_id`            INT UNSIGNED NULL,
    `date_received`            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `problem_description`      TEXT NOT NULL,
    `diagnosis`                TEXT NULL,
    `repair_status`            ENUM('pending','in_progress','completed','released','cancelled') NOT NULL DEFAULT 'pending',
    `labor_cost`               DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    `estimated_completion_at` DATETIME NULL,
    `date_completed`           DATETIME NULL,
    `date_released`            DATETIME NULL,
    `warranty_days`            INT UNSIGNED NOT NULL DEFAULT 30,
    CONSTRAINT `fk_job_request` FOREIGN KEY (`request_id`) REFERENCES `repair_request`(`request_id`)
        ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT `fk_job_shop` FOREIGN KEY (`shop_id`) REFERENCES `shop`(`shop_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_job_cellphone` FOREIGN KEY (`cellphone_id`) REFERENCES `cellphone`(`cellphone_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_job_createdby` FOREIGN KEY (`created_by`) REFERENCES `user`(`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_job_technician` FOREIGN KEY (`technician_id`) REFERENCES `user`(`user_id`)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: labour
-- --------------------------------------------------------------
CREATE TABLE `labour` (
    `labour_id`   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `labour_type` VARCHAR(100) NOT NULL,
    `cost`        DECIMAL(10,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: service
-- --------------------------------------------------------------
CREATE TABLE `service` (
    `service_id`   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `service_name` VARCHAR(150) NOT NULL,
    `description`  TEXT NULL,
    `charge`       DECIMAL(10,2) NOT NULL,
    `labour_id`    INT UNSIGNED NULL,
    `shop_id`      INT UNSIGNED NULL,
    CONSTRAINT `fk_service_labour` FOREIGN KEY (`labour_id`) REFERENCES `labour`(`labour_id`)
        ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT `fk_service_shop` FOREIGN KEY (`shop_id`) REFERENCES `shop`(`shop_id`)
        ON DELETE SET NULL ON UPDATE CASCADE,
    UNIQUE KEY `uk_service_name_shop` (`service_name`, `shop_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: repair_service (many-to-many between repair_job and service)
-- --------------------------------------------------------------
CREATE TABLE `repair_service` (
    `repair_id`   INT UNSIGNED NOT NULL,
    `service_id`  INT UNSIGNED NOT NULL,
    `charge_at_time` DECIMAL(10,2) NOT NULL,
    PRIMARY KEY (`repair_id`, `service_id`),
    CONSTRAINT `fk_repservice_repair` FOREIGN KEY (`repair_id`) REFERENCES `repair_job`(`repair_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_repservice_service` FOREIGN KEY (`service_id`) REFERENCES `service`(`service_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: spare_part
-- --------------------------------------------------------------
CREATE TABLE `spare_part` (
    `part_id`          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `shop_id`          INT UNSIGNED NOT NULL,
    `part_name`        VARCHAR(150) NOT NULL,
    `compatible_model` VARCHAR(150) NOT NULL,
    `stock_quantity`   INT UNSIGNED NOT NULL,
    `unit_price`       DECIMAL(10,2) NOT NULL,
    `reorder_level`    INT UNSIGNED NOT NULL DEFAULT 5,
    CONSTRAINT `fk_part_shop` FOREIGN KEY (`shop_id`) REFERENCES `shop`(`shop_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    UNIQUE KEY `uk_part_shop_name` (`shop_id`, `part_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: repair_part (parts used in a repair)
-- --------------------------------------------------------------
CREATE TABLE `repair_part` (
    `repair_id`          INT UNSIGNED NOT NULL,
    `part_id`            INT UNSIGNED NOT NULL,
    `quantity_used`      INT UNSIGNED NOT NULL,
    `unit_price_at_use`  DECIMAL(10,2) NOT NULL,
    PRIMARY KEY (`repair_id`, `part_id`),
    CONSTRAINT `fk_repairpart_repair` FOREIGN KEY (`repair_id`) REFERENCES `repair_job`(`repair_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_repairpart_part` FOREIGN KEY (`part_id`) REFERENCES `spare_part`(`part_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: payment
-- --------------------------------------------------------------
CREATE TABLE `payment` (
    `payment_id`     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `repair_id`      INT UNSIGNED NOT NULL,
    `amount`         DECIMAL(10,2) NOT NULL,
    `payment_date`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `payment_method` ENUM('cash','credit_card','online','bank_transfer') NOT NULL,
    `payment_status` ENUM('pending','completed','failed','refunded') NOT NULL DEFAULT 'pending',
    CONSTRAINT `fk_payment_repair` FOREIGN KEY (`repair_id`) REFERENCES `repair_job`(`repair_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: repair_status_history
-- --------------------------------------------------------------
CREATE TABLE `repair_status_history` (
    `history_id`   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `repair_id`    INT UNSIGNED NOT NULL,
    `old_status`   VARCHAR(30) NOT NULL,
    `new_status`   VARCHAR(30) NOT NULL,
    `changed_by`   INT UNSIGNED NULL,
    `changed_at`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `note`         TEXT NULL,
    CONSTRAINT `fk_hist_repair` FOREIGN KEY (`repair_id`) REFERENCES `repair_job`(`repair_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_hist_user` FOREIGN KEY (`changed_by`) REFERENCES `user`(`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: repair_note
-- --------------------------------------------------------------
CREATE TABLE `repair_note` (
    `note_id`    INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `repair_id`  INT UNSIGNED NOT NULL,
    `user_id`    INT UNSIGNED NOT NULL,
    `note_text`  TEXT NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_note_repair` FOREIGN KEY (`repair_id`) REFERENCES `repair_job`(`repair_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_note_user` FOREIGN KEY (`user_id`) REFERENCES `user`(`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: activity_log
-- --------------------------------------------------------------
CREATE TABLE `activity_log` (
    `log_id`     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `user_id`    INT UNSIGNED NOT NULL,
    `action`     VARCHAR(100) NOT NULL,
    `table_name` VARCHAR(50) NOT NULL,
    `record_id`  INT UNSIGNED NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_log_user` FOREIGN KEY (`user_id`) REFERENCES `user`(`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    INDEX `idx_table_record` (`table_name`, `record_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
SET FOREIGN_KEY_CHECKS = 1;
-- --------------------------------------------------------------
-- End of schema
-- --------------------------------------------------------------;
