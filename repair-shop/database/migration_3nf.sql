-- --------------------------------------------------------------
-- Strict 3NF Migration for Calibr (repair_shop_db)
-- Removes derived/duplicated columns & transitive dependencies
-- while preserving 100% of existing rows.
-- --------------------------------------------------------------

USE repair_shop_db;

-- 1. repair_job: remove derived/cached columns & add missing FK constraints
ALTER TABLE `repair_job`
    DROP COLUMN `quotation_amount`,
    DROP COLUMN `diagnostic_fee`,
    DROP COLUMN `customer_balance`,
    DROP COLUMN `warranty_expires_at`,
    ADD CONSTRAINT `fk_job_release_approver` FOREIGN KEY (`release_approved_by`) REFERENCES `user`(`user_id`)
        ON DELETE SET NULL ON UPDATE CASCADE,
    ADD CONSTRAINT `fk_job_warranty_source` FOREIGN KEY (`warranty_source_repair_id`) REFERENCES `repair_job`(`repair_id`)
        ON DELETE SET NULL ON UPDATE CASCADE;

-- 2. repair_request: remove transitive customer_id (derivable via cellphone_id)
--    and intake-only columns duplicated across tables
ALTER TABLE `repair_request`
    DROP FOREIGN KEY `fk_req_customer`,
    DROP COLUMN `customer_id`,
    DROP COLUMN `alternate_contact`,
    DROP COLUMN `accessories`,
    DROP COLUMN `estimated_pickup_date`;

-- 3. repair_intake: remove redundant request_id, mobile_number, and estimated_pickup_date
ALTER TABLE `repair_intake`
    DROP FOREIGN KEY `fk_intake_request`,
    DROP COLUMN `request_id`,
    DROP COLUMN `mobile_number`,
    DROP COLUMN `estimated_pickup_date`;

-- 4. repair_quote_decision: remove duplicated customer snapshot & derived fee
ALTER TABLE `repair_quote_decision`
    DROP COLUMN `customer_name`,
    DROP COLUMN `mobile_number`,
    DROP COLUMN `diagnostic_fee_charged`,
    ADD UNIQUE KEY `uk_quote_decision_quote` (`quote_id`);

-- 4b. customer: atomic middle_name column for strict 1NF/3NF name structure
ALTER TABLE `customer`
    ADD COLUMN `middle_name` VARCHAR(100) NULL AFTER `first_name`;

-- 5. Derived values computed dynamically via 3NF-compliant SQL View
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
