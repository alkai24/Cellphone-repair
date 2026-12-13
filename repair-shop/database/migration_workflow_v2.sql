USE repair_shop_db;

-- RepairFlow workflow v2 migration
-- Run this file once in MySQL Workbench.
-- It preserves existing rows. It does not DROP or TRUNCATE anything.

START TRANSACTION;

-- 1. Add the cashier role without changing existing roles or accounts.
INSERT IGNORE INTO `role` (role_name, description)
VALUES ('cashier', 'Branch cashier: payments, customer history, and release processing');

-- 2. Preserve existing statuses while moving them to the new workflow vocabulary.
ALTER TABLE `repair_job`
    MODIFY COLUMN `repair_status` ENUM(
        'pending', 'in_progress', 'completed', 'released', 'cancelled',
        'received', 'diagnosing', 'waiting_approval', 'waiting_parts',
        'repairing', 'testing', 'ready', 'unrepairable'
    ) NOT NULL DEFAULT 'received';

UPDATE `repair_job`
SET repair_status = CASE repair_status
    WHEN 'pending' THEN 'received'
    WHEN 'in_progress' THEN 'repairing'
    WHEN 'completed' THEN 'ready'
    WHEN 'released' THEN 'released'
    WHEN 'cancelled' THEN 'cancelled'
    ELSE 'received'
END
WHERE repair_id > 0
  AND repair_status IN ('pending', 'in_progress', 'completed', 'released', 'cancelled');

ALTER TABLE `repair_job`
    MODIFY COLUMN `repair_status` ENUM(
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
    ADD COLUMN `pickup_date` DATE NULL AFTER `estimated_completion_at`,
    ADD COLUMN `quotation_amount` DECIMAL(10,2) NULL AFTER `labor_cost`,
    ADD COLUMN `diagnostic_fee` DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER `quotation_amount`,
    ADD COLUMN `customer_balance` DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER `diagnostic_fee`,
    ADD COLUMN `release_approved_by` INT UNSIGNED NULL AFTER `date_released`,
    ADD COLUMN `release_approved_at` DATETIME NULL AFTER `release_approved_by`,
    ADD COLUMN `warranty_expires_at` DATE NULL AFTER `warranty_days`,
    ADD COLUMN `warranty_source_repair_id` INT UNSIGNED NULL AFTER `warranty_expires_at`,
    ADD COLUMN `phone_passcode_hash` VARCHAR(255) NULL AFTER `warranty_source_repair_id`;

-- 3. Store intake information separately so existing customer/device data remains intact.
CREATE TABLE `repair_intake` (
    `intake_id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `repair_id` INT UNSIGNED NOT NULL UNIQUE,
    `request_id` INT UNSIGNED NULL,
    `mobile_number` VARCHAR(30) NOT NULL,
    `alternate_contact` VARCHAR(150) NULL,
    `accessories` TEXT NULL,
    `damage_description` TEXT NULL,
    `estimated_pickup_date` DATE NULL,
    `claim_stub_number` VARCHAR(30) NOT NULL UNIQUE,
    `claim_stub_printed_at` DATETIME NULL,
    `created_by` INT UNSIGNED NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_intake_job` FOREIGN KEY (`repair_id`) REFERENCES `repair_job` (`repair_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_intake_request` FOREIGN KEY (`request_id`) REFERENCES `repair_request` (`request_id`)
        ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT `fk_intake_creator` FOREIGN KEY (`created_by`) REFERENCES `user` (`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `repair_damage_photo` (
    `photo_id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `repair_id` INT UNSIGNED NOT NULL,
    `file_path` VARCHAR(500) NOT NULL,
    `caption` VARCHAR(255) NULL,
    `uploaded_by` INT UNSIGNED NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_damage_photo_job` FOREIGN KEY (`repair_id`) REFERENCES `repair_job` (`repair_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_damage_photo_user` FOREIGN KEY (`uploaded_by`) REFERENCES `user` (`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Quotation and recorded customer decision.
CREATE TABLE `repair_quote` (
    `quote_id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `repair_id` INT UNSIGNED NOT NULL,
    `amount` DECIMAL(10,2) NOT NULL,
    `diagnostic_fee` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    `quote_notes` TEXT NULL,
    `quote_status` ENUM('pending','approved','declined','superseded') NOT NULL DEFAULT 'pending',
    `created_by` INT UNSIGNED NOT NULL,
    `decided_by` INT UNSIGNED NULL,
    `decided_at` DATETIME NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_quote_job` FOREIGN KEY (`repair_id`) REFERENCES `repair_job` (`repair_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_quote_creator` FOREIGN KEY (`created_by`) REFERENCES `user` (`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_quote_decider` FOREIGN KEY (`decided_by`) REFERENCES `user` (`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `repair_quote_decision` (
    `decision_id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `quote_id` INT UNSIGNED NOT NULL,
    `decision` ENUM('approved','declined') NOT NULL,
    `customer_name` VARCHAR(150) NULL,
    `mobile_number` VARCHAR(30) NOT NULL,
    `diagnostic_fee_charged` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    `recorded_by` INT UNSIGNED NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_quote_decision_quote` FOREIGN KEY (`quote_id`) REFERENCES `repair_quote` (`quote_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_quote_decision_user` FOREIGN KEY (`recorded_by`) REFERENCES `user` (`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. Parts reservation, usage, and branch transfers.
CREATE TABLE `part_reservation` (
    `reservation_id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `repair_id` INT UNSIGNED NOT NULL,
    `part_id` INT UNSIGNED NOT NULL,
    `quantity_reserved` INT UNSIGNED NOT NULL,
    `quantity_used` INT UNSIGNED NOT NULL DEFAULT 0,
    `status` ENUM('reserved','used','released','cancelled') NOT NULL DEFAULT 'reserved',
    `reserved_by` INT UNSIGNED NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_reservation_job` FOREIGN KEY (`repair_id`) REFERENCES `repair_job` (`repair_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_reservation_part` FOREIGN KEY (`part_id`) REFERENCES `spare_part` (`part_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_reservation_user` FOREIGN KEY (`reserved_by`) REFERENCES `user` (`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `stock_transfer` (
    `transfer_id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `part_id` INT UNSIGNED NOT NULL,
    `from_shop_id` INT UNSIGNED NOT NULL,
    `to_shop_id` INT UNSIGNED NOT NULL,
    `quantity` INT UNSIGNED NOT NULL,
    `status` ENUM('requested','approved','shipped','received','cancelled') NOT NULL DEFAULT 'requested',
    `requested_by` INT UNSIGNED NOT NULL,
    `approved_by` INT UNSIGNED NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `received_at` DATETIME NULL,
    CONSTRAINT `fk_transfer_part` FOREIGN KEY (`part_id`) REFERENCES `spare_part` (`part_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_transfer_from_shop` FOREIGN KEY (`from_shop_id`) REFERENCES `shop` (`shop_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_transfer_to_shop` FOREIGN KEY (`to_shop_id`) REFERENCES `shop` (`shop_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_transfer_requester` FOREIGN KEY (`requested_by`) REFERENCES `user` (`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_transfer_approver` FOREIGN KEY (`approved_by`) REFERENCES `user` (`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. Receipts, warranty returns, pickup/contact notices, and public lookup attempts.
CREATE TABLE `payment_receipt` (
    `receipt_id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `payment_id` INT UNSIGNED NOT NULL UNIQUE,
    `receipt_number` VARCHAR(30) NOT NULL UNIQUE,
    `issued_by` INT UNSIGNED NOT NULL,
    `issued_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_receipt_payment` FOREIGN KEY (`payment_id`) REFERENCES `payment` (`payment_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_receipt_user` FOREIGN KEY (`issued_by`) REFERENCES `user` (`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `warranty_claim` (
    `claim_id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `original_repair_id` INT UNSIGNED NOT NULL,
    `warranty_repair_id` INT UNSIGNED NULL UNIQUE,
    `claim_reason` TEXT NOT NULL,
    `status` ENUM('requested','approved','rejected','completed') NOT NULL DEFAULT 'requested',
    `created_by` INT UNSIGNED NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_warranty_original` FOREIGN KEY (`original_repair_id`) REFERENCES `repair_job` (`repair_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_warranty_repair` FOREIGN KEY (`warranty_repair_id`) REFERENCES `repair_job` (`repair_id`)
        ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT `fk_warranty_creator` FOREIGN KEY (`created_by`) REFERENCES `user` (`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `pickup_notification` (
    `notification_id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `repair_id` INT UNSIGNED NOT NULL,
    `notification_type` ENUM('ready','pickup_date_changed','message') NOT NULL,
    `message` VARCHAR(500) NOT NULL,
    `sent_by` INT UNSIGNED NOT NULL,
    `sent_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `read_at` DATETIME NULL,
    CONSTRAINT `fk_pickup_notification_job` FOREIGN KEY (`repair_id`) REFERENCES `repair_job` (`repair_id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_pickup_notification_user` FOREIGN KEY (`sent_by`) REFERENCES `user` (`user_id`)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `status_lookup_attempt` (
    `attempt_id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `job_number` VARCHAR(30) NOT NULL,
    `mobile_hash` CHAR(64) NOT NULL,
    `request_ip` VARCHAR(45) NOT NULL,
    `was_successful` TINYINT(1) NOT NULL DEFAULT 0,
    `attempted_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_lookup_job_time` (`job_number`, `attempted_at`),
    INDEX `idx_lookup_ip_time` (`request_ip`, `attempted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 7. Preserve existing records in the request table while adding intake metadata.
ALTER TABLE `repair_request`
    MODIFY COLUMN `status` ENUM('pending','approved','rejected','declined','cancelled') NOT NULL DEFAULT 'pending';

UPDATE `repair_request`
SET status = CASE status WHEN 'rejected' THEN 'declined' ELSE status END
WHERE request_id > 0
  AND status IN ('pending', 'approved', 'rejected');

ALTER TABLE `repair_request`
    MODIFY COLUMN `status` ENUM('pending','approved','declined','cancelled') NOT NULL DEFAULT 'pending',
    ADD COLUMN `alternate_contact` VARCHAR(150) NULL AFTER `description`,
    ADD COLUMN `accessories` TEXT NULL AFTER `alternate_contact`,
    ADD COLUMN `estimated_pickup_date` DATE NULL AFTER `accessories`;

COMMIT;

-- Verification queries. Run these after the migration completes.
SELECT role_name FROM role WHERE role_name = 'cashier';
SHOW COLUMNS FROM repair_job LIKE 'repair_status';
SHOW COLUMNS FROM repair_job WHERE Field IN ('pickup_date','quotation_amount','customer_balance','phone_passcode_hash');
SHOW TABLES LIKE 'repair_%';
SHOW TABLES LIKE 'stock_transfer';
SHOW TABLES LIKE 'status_lookup_attempt';
