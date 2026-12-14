-- --------------------------------------------------------------
-- Database schema for Calibr Multi-Branch Repair Shop System
-- Strict 3NF Consolidated Schema (fresh installation ready)
-- --------------------------------------------------------------

CREATE DATABASE IF NOT EXISTS `repair_shop_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `repair_shop_db`;

SET FOREIGN_KEY_CHECKS = 0;

-- --------------------------------------------------------------
-- Table: role
-- --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `role` (
    `role_id`      INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `role_name`    VARCHAR(50) NOT NULL UNIQUE,
    `description`  TEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: user
-- --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `user` (
    `user_id`         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `shop_id`         INT UNSIGNED NULL,
    `full_name`       VARCHAR(150) NOT NULL,
    `username`        VARCHAR(50) NOT NULL UNIQUE,
    `email`           VARCHAR(150) NULL UNIQUE,
    `password_hash`   VARCHAR(255) NOT NULL,
    `account_status`  ENUM('active','disabled','pending') NOT NULL DEFAULT 'active'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: shop
-- --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `shop` (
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
CREATE TABLE IF NOT EXISTS `user_role` (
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
CREATE TABLE IF NOT EXISTS `customer` (
    `customer_id`   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `user_id`       INT UNSIGNED NULL UNIQUE,
    `first_name`    VARCHAR(100) NOT NULL,
    `middle_name`   VARCHAR(100) NULL,
    `last_name`     VARCHAR(100) NOT NULL,
    `phone_number`  VARCHAR(30) NOT NULL,
    `address`       VARCHAR(255) NOT NULL DEFAULT '',
    CONSTRAINT `fk_customer_user` FOREIGN KEY (`user_id`) REFERENCES `user`(`user_id`)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: cellphone
-- --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `cellphone` (
    `cellphone_id`   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `customer_id`    INT UNSIGNED NOT NULL,
    `brand`          VARCHAR(100) NOT NULL,
    `model`          VARCHAR(100) NOT NULL,
    `device_type`    VARCHAR(50) NOT NULL,
    `imei`           VARCHAR(30) NOT NULL UNIQUE,
    `color`          VARCHAR(50) NOT NULL DEFAULT 'Not specified',
    CONSTRAINT `fk_cellphone_customer` FOREIGN KEY (`customer_id`) REFERENCES `customer`(`customer_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: repair_request (Strict 3NF: customer reachable via cellphone_id)
-- --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `repair_request` (
    `request_id`     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `request_number` VARCHAR(20) NOT NULL UNIQUE,
    `cellphone_id`   INT UNSIGNED NOT NULL,
    `shop_id`        INT UNSIGNED NOT NULL,
    `description`    TEXT NOT NULL,
    `request_date`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `status`         ENUM('pending','approved','declined','cancelled') NOT NULL DEFAULT 'pending',
    CONSTRAINT `fk_req_cellphone` FOREIGN KEY (`cellphone_id`) REFERENCES `cellphone`(`cellphone_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_req_shop` FOREIGN KEY (`shop_id`) REFERENCES `shop`(`shop_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: repair_job (Strict 3NF: derived balance/warranty in v_repair_job_summary)
-- --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `repair_job` (
    `repair_id`                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `job_number`                 VARCHAR(20) NOT NULL UNIQUE,
    `request_id`                 INT UNSIGNED NULL,
    `shop_id`                    INT UNSIGNED NOT NULL,
    `cellphone_id`               INT UNSIGNED NOT NULL,
    `created_by`                 INT UNSIGNED NOT NULL,
    `technician_id`              INT UNSIGNED NULL,
    `date_received`              DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `problem_description`        TEXT NOT NULL,
    `diagnosis`                  TEXT NULL,
    `repair_status`              ENUM(
        'received',
        'diagnosing',
        'waiting_approval',
        'waiting_parts',
        'repairing',
        'testing',
        'ready',
        'released',
        'cancelled',
        'unrepairable'
    ) NOT NULL DEFAULT 'received',
    `labor_cost`                 DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    `estimated_completion_at`    DATETIME NULL,
    `pickup_date`                DATE NULL,
    `date_completed`             DATETIME NULL,
    `date_released`              DATETIME NULL,
    `release_approved_by`        INT UNSIGNED NULL,
    `release_approved_at`        DATETIME NULL,
    `warranty_days`              INT UNSIGNED NOT NULL DEFAULT 30,
    `warranty_source_repair_id`  INT UNSIGNED NULL,
    `phone_passcode_hash`        VARCHAR(255) NULL,
    CONSTRAINT `fk_job_request` FOREIGN KEY (`request_id`) REFERENCES `repair_request`(`request_id`)
        ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT `fk_job_shop` FOREIGN KEY (`shop_id`) REFERENCES `shop`(`shop_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_job_cellphone` FOREIGN KEY (`cellphone_id`) REFERENCES `cellphone`(`cellphone_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_job_createdby` FOREIGN KEY (`created_by`) REFERENCES `user`(`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_job_technician` FOREIGN KEY (`technician_id`) REFERENCES `user`(`user_id`)
        ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT `fk_job_release_approver` FOREIGN KEY (`release_approved_by`) REFERENCES `user`(`user_id`)
        ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT `fk_job_warranty_source` FOREIGN KEY (`warranty_source_repair_id`) REFERENCES `repair_job`(`repair_id`)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: repair_intake (Strict 3NF: customer phone & pickup date in parent tables)
-- --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `repair_intake` (
    `intake_id`             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `repair_id`             INT UNSIGNED NOT NULL UNIQUE,
    `alternate_contact`     VARCHAR(150) NULL,
    `accessories`           TEXT NULL,
    `damage_description`    TEXT NULL,
    `claim_stub_number`     VARCHAR(30) NOT NULL UNIQUE,
    `claim_stub_printed_at` DATETIME NULL,
    `created_by`            INT UNSIGNED NOT NULL,
    `created_at`            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_intake_job` FOREIGN KEY (`repair_id`) REFERENCES `repair_job`(`repair_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_intake_creator` FOREIGN KEY (`created_by`) REFERENCES `user`(`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: repair_damage_photo
-- --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `repair_damage_photo` (
    `photo_id`    INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `repair_id`   INT UNSIGNED NOT NULL,
    `file_path`   VARCHAR(500) NOT NULL,
    `caption`     VARCHAR(255) NULL,
    `uploaded_by` INT UNSIGNED NOT NULL,
    `created_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_damage_photo_job` FOREIGN KEY (`repair_id`) REFERENCES `repair_job`(`repair_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_damage_photo_user` FOREIGN KEY (`uploaded_by`) REFERENCES `user`(`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: repair_quote & repair_quote_decision (Strict 3NF)
-- --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `repair_quote` (
    `quote_id`       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `repair_id`      INT UNSIGNED NOT NULL,
    `amount`         DECIMAL(10,2) NOT NULL,
    `diagnostic_fee` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    `quote_notes`    TEXT NULL,
    `quote_status`   ENUM('pending','approved','declined','superseded') NOT NULL DEFAULT 'pending',
    `created_by`     INT UNSIGNED NOT NULL,
    `decided_by`     INT UNSIGNED NULL,
    `decided_at`     DATETIME NULL,
    `created_at`     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_quote_job` FOREIGN KEY (`repair_id`) REFERENCES `repair_job`(`repair_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_quote_creator` FOREIGN KEY (`created_by`) REFERENCES `user`(`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_quote_decider` FOREIGN KEY (`decided_by`) REFERENCES `user`(`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `repair_quote_decision` (
    `decision_id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `quote_id`    INT UNSIGNED NOT NULL UNIQUE,
    `decision`    ENUM('approved','declined') NOT NULL,
    `recorded_by` INT UNSIGNED NOT NULL,
    `created_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_quote_decision_quote` FOREIGN KEY (`quote_id`) REFERENCES `repair_quote`(`quote_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_quote_decision_user` FOREIGN KEY (`recorded_by`) REFERENCES `user`(`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: labour, service, repair_service
-- --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `labour` (
    `labour_id`   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `labour_type` VARCHAR(100) NOT NULL,
    `cost`        DECIMAL(10,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `service` (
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

CREATE TABLE IF NOT EXISTS `repair_service` (
    `repair_id`      INT UNSIGNED NOT NULL,
    `service_id`     INT UNSIGNED NOT NULL,
    `charge_at_time` DECIMAL(10,2) NOT NULL,
    PRIMARY KEY (`repair_id`, `service_id`),
    CONSTRAINT `fk_repservice_repair` FOREIGN KEY (`repair_id`) REFERENCES `repair_job`(`repair_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_repservice_service` FOREIGN KEY (`service_id`) REFERENCES `service`(`service_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: spare_part, repair_part, part_reservation, stock_transfer
-- --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `spare_part` (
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

CREATE TABLE IF NOT EXISTS `repair_part` (
    `repair_id`         INT UNSIGNED NOT NULL,
    `part_id`           INT UNSIGNED NOT NULL,
    `quantity_used`     INT UNSIGNED NOT NULL,
    `unit_price_at_use` DECIMAL(10,2) NOT NULL,
    PRIMARY KEY (`repair_id`, `part_id`),
    CONSTRAINT `fk_repairpart_repair` FOREIGN KEY (`repair_id`) REFERENCES `repair_job`(`repair_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_repairpart_part` FOREIGN KEY (`part_id`) REFERENCES `spare_part`(`part_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `part_reservation` (
    `reservation_id`    INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `repair_id`         INT UNSIGNED NOT NULL,
    `part_id`           INT UNSIGNED NOT NULL,
    `quantity_reserved` INT UNSIGNED NOT NULL,
    `quantity_used`     INT UNSIGNED NOT NULL DEFAULT 0,
    `status`            ENUM('reserved','used','released','cancelled') NOT NULL DEFAULT 'reserved',
    `reserved_by`       INT UNSIGNED NOT NULL,
    `created_at`        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_reservation_job` FOREIGN KEY (`repair_id`) REFERENCES `repair_job`(`repair_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_reservation_part` FOREIGN KEY (`part_id`) REFERENCES `spare_part`(`part_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_reservation_user` FOREIGN KEY (`reserved_by`) REFERENCES `user`(`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `stock_transfer` (
    `transfer_id`   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `part_id`       INT UNSIGNED NOT NULL,
    `from_shop_id`  INT UNSIGNED NOT NULL,
    `to_shop_id`    INT UNSIGNED NOT NULL,
    `quantity`      INT UNSIGNED NOT NULL,
    `status`        ENUM('requested','approved','shipped','received','cancelled') NOT NULL DEFAULT 'requested',
    `requested_by`  INT UNSIGNED NOT NULL,
    `approved_by`   INT UNSIGNED NULL,
    `created_at`    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `received_at`   DATETIME NULL,
    CONSTRAINT `fk_transfer_part` FOREIGN KEY (`part_id`) REFERENCES `spare_part`(`part_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_transfer_from_shop` FOREIGN KEY (`from_shop_id`) REFERENCES `shop`(`shop_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_transfer_to_shop` FOREIGN KEY (`to_shop_id`) REFERENCES `shop`(`shop_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_transfer_requester` FOREIGN KEY (`requested_by`) REFERENCES `user`(`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_transfer_approver` FOREIGN KEY (`approved_by`) REFERENCES `user`(`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: payment & payment_receipt
-- --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `payment` (
    `payment_id`     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `repair_id`      INT UNSIGNED NOT NULL,
    `amount`         DECIMAL(10,2) NOT NULL,
    `payment_date`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `payment_method` ENUM('cash','credit_card','online','bank_transfer') NOT NULL,
    `payment_status` ENUM('pending','completed','failed','refunded') NOT NULL DEFAULT 'pending',
    CONSTRAINT `fk_payment_repair` FOREIGN KEY (`repair_id`) REFERENCES `repair_job`(`repair_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `payment_receipt` (
    `receipt_id`     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `payment_id`     INT UNSIGNED NOT NULL UNIQUE,
    `receipt_number` VARCHAR(30) NOT NULL UNIQUE,
    `issued_by`      INT UNSIGNED NOT NULL,
    `issued_at`      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_receipt_payment` FOREIGN KEY (`payment_id`) REFERENCES `payment`(`payment_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_receipt_user` FOREIGN KEY (`issued_by`) REFERENCES `user`(`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: warranty_claim, pickup_notification, status_lookup_attempt
-- --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `warranty_claim` (
    `claim_id`           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `original_repair_id` INT UNSIGNED NOT NULL,
    `warranty_repair_id` INT UNSIGNED NULL UNIQUE,
    `claim_reason`       TEXT NOT NULL,
    `status`             ENUM('requested','approved','rejected','completed') NOT NULL DEFAULT 'requested',
    `created_by`         INT UNSIGNED NOT NULL,
    `created_at`         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_warranty_original` FOREIGN KEY (`original_repair_id`) REFERENCES `repair_job`(`repair_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_warranty_repair` FOREIGN KEY (`warranty_repair_id`) REFERENCES `repair_job`(`repair_id`)
        ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT `fk_warranty_creator` FOREIGN KEY (`created_by`) REFERENCES `user`(`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `pickup_notification` (
    `notification_id`   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `repair_id`         INT UNSIGNED NOT NULL,
    `notification_type` ENUM('ready','pickup_date_changed','message') NOT NULL,
    `message`           VARCHAR(500) NOT NULL,
    `sent_by`           INT UNSIGNED NOT NULL,
    `sent_at`           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `read_at`           DATETIME NULL,
    CONSTRAINT `fk_pickup_notification_job` FOREIGN KEY (`repair_id`) REFERENCES `repair_job`(`repair_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_pickup_notification_user` FOREIGN KEY (`sent_by`) REFERENCES `user`(`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `status_lookup_attempt` (
    `attempt_id`     BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `job_number`     VARCHAR(30) NOT NULL,
    `mobile_hash`    CHAR(64) NOT NULL,
    `request_ip`     VARCHAR(45) NOT NULL,
    `was_successful` TINYINT(1) NOT NULL DEFAULT 0,
    `attempted_at`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_lookup_job_time` (`job_number`, `attempted_at`),
    INDEX `idx_lookup_ip_time` (`request_ip`, `attempted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------------
-- Table: repair_status_history, repair_note, activity_log
-- --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `repair_status_history` (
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

CREATE TABLE IF NOT EXISTS `repair_note` (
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

CREATE TABLE IF NOT EXISTS `activity_log` (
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

-- --------------------------------------------------------------
-- View: v_repair_job_summary (Computes derived values in strict 3NF)
-- --------------------------------------------------------------
CREATE OR REPLACE VIEW `v_repair_job_summary` AS
SELECT
    rj.`repair_id`,
    COALESCE(q.`amount`, 0.00) AS `quotation_amount`,
    COALESCE(q.`diagnostic_fee`, 0.00) AS `diagnostic_fee`,
    COALESCE(pay.`total_paid`, 0.00) AS `total_paid`,
    GREATEST(
        0.00,
        (
            CASE
                WHEN q.`quote_status` = 'declined' THEN COALESCE(q.`diagnostic_fee`, 0.00)
                WHEN q.`quote_id` IS NOT NULL THEN COALESCE(q.`amount`, 0.00) + COALESCE(q.`diagnostic_fee`, 0.00)
                ELSE 0.00
            END
        ) - COALESCE(pay.`total_paid`, 0.00)
    ) AS `customer_balance`,
    CASE
        WHEN rj.`date_released` IS NOT NULL
        THEN DATE_ADD(DATE(rj.`date_released`), INTERVAL rj.`warranty_days` DAY)
        ELSE NULL
    END AS `warranty_expires_at`
FROM `repair_job` rj
LEFT JOIN `repair_quote` q
    ON q.`quote_id` = (
        SELECT rq2.`quote_id`
        FROM `repair_quote` rq2
        WHERE rq2.`repair_id` = rj.`repair_id`
          AND rq2.`quote_status` <> 'superseded'
        ORDER BY rq2.`quote_id` DESC
        LIMIT 1
    )
LEFT JOIN (
    SELECT `repair_id`, SUM(`amount`) AS `total_paid`
    FROM `payment`
    WHERE `payment_status` = 'completed'
    GROUP BY `repair_id`
) pay ON pay.`repair_id` = rj.`repair_id`;

SET FOREIGN_KEY_CHECKS = 1;
