USE repair_shop_db;

-- Demo accounts all use: password123
INSERT IGNORE INTO `role` (role_id, role_name, description) VALUES
(1, 'owner', 'Full multi-branch system access'),
(2, 'branch_manager', 'Branch manager access'),
(3, 'receptionist', 'Customer intake, requests, and payment access'),
(4, 'technician', 'Repair technician access'),
(5, 'customer', 'Customer portal access'),
(6, 'cashier', 'Branch cashier: intake, payments, receipts, and release processing');

INSERT INTO `user` (shop_id, full_name, username, email, password_hash, account_status)
VALUES (NULL, 'System Owner', 'owner', 'owner@repairflow.local', '$2y$10$IUWDHm.p0tpp0fSpgt7lQ.MV6vjpEmE/HkSWmIkvWvRhWvoL5BFbO', 'active');
SET @owner_id = LAST_INSERT_ID();

INSERT INTO `shop` (shop_name, barangay, city, address, contact_number, status, owner_id)
VALUES ('Main Branch', 'Barangay 1', 'Manila', '123 Main St', '09171112222', 'active', @owner_id);
SET @shop_id = LAST_INSERT_ID();

INSERT INTO `shop` (shop_name, barangay, city, address, contact_number, status, owner_id)
VALUES ('Quezon City Branch', 'Barangay 2', 'Quezon City', '456 Commonwealth Ave', '09173334444', 'active', @owner_id);
SET @shop2_id = LAST_INSERT_ID();

UPDATE `user` SET shop_id = @shop_id WHERE user_id = @owner_id;
INSERT INTO user_role (user_id, role_id) SELECT @owner_id, role_id FROM `role` WHERE role_name = 'owner';

-- Branch Manager
INSERT INTO `user` (shop_id, full_name, username, email, password_hash, account_status)
VALUES (@shop_id, 'Branch Manager', 'manager_s1', 'manager@repairflow.local', '$2y$10$IUWDHm.p0tpp0fSpgt7lQ.MV6vjpEmE/HkSWmIkvWvRhWvoL5BFbO', 'active');
SET @manager_id = LAST_INSERT_ID();
INSERT INTO user_role (user_id, role_id) SELECT @manager_id, role_id FROM `role` WHERE role_name = 'branch_manager';

-- Cashier
INSERT INTO `user` (shop_id, full_name, username, email, password_hash, account_status)
VALUES (@shop_id, 'Cashier One', 'cashier_s1', 'cashier@repairflow.local', '$2y$10$IUWDHm.p0tpp0fSpgt7lQ.MV6vjpEmE/HkSWmIkvWvRhWvoL5BFbO', 'active');
SET @cashier_id = LAST_INSERT_ID();
INSERT INTO user_role (user_id, role_id) SELECT @cashier_id, role_id FROM `role` WHERE role_name = 'cashier';

-- Technician
INSERT INTO `user` (shop_id, full_name, username, email, password_hash, account_status)
VALUES (@shop_id, 'Tech One', 'tech_s1', 'tech@repairflow.local', '$2y$10$IUWDHm.p0tpp0fSpgt7lQ.MV6vjpEmE/HkSWmIkvWvRhWvoL5BFbO', 'active');
SET @tech_id = LAST_INSERT_ID();
INSERT INTO user_role (user_id, role_id) SELECT @tech_id, role_id FROM `role` WHERE role_name = 'technician';

-- Customer
INSERT INTO `user` (shop_id, full_name, username, email, password_hash, account_status)
VALUES (NULL, 'Customer One', 'customer', 'customer@repairflow.local', '$2y$10$IUWDHm.p0tpp0fSpgt7lQ.MV6vjpEmE/HkSWmIkvWvRhWvoL5BFbO', 'active');
SET @customer_user_id = LAST_INSERT_ID();
INSERT INTO user_role (user_id, role_id) SELECT @customer_user_id, role_id FROM `role` WHERE role_name = 'customer';

INSERT INTO customer (user_id, first_name, last_name, phone_number, address)
VALUES (@customer_user_id, 'Customer', 'One', '09998887777', '789 Customer St, Manila');
SET @customer_id = LAST_INSERT_ID();

INSERT INTO cellphone (customer_id, brand, model, device_type, imei, color)
VALUES (@customer_id, 'Apple', 'iPhone 13', 'Smartphone', '123456789012345', 'Midnight Black');
SET @cellphone_id = LAST_INSERT_ID();

INSERT INTO spare_part (shop_id, part_name, compatible_model, stock_quantity, unit_price, reorder_level) VALUES
(@shop_id, 'iPhone 13 OLED Screen', 'iPhone 13', 10, 2500.00, 3),
(@shop_id, 'Samsung S21 Battery', 'Samsung S21', 15, 800.00, 5),
(@shop_id, 'USB-C Charging Port', 'Universal Android', 3, 450.00, 5),
(@shop2_id, 'iPhone 12 OLED Screen', 'iPhone 12', 6, 2200.00, 2);

INSERT INTO repair_job (job_number, shop_id, cellphone_id, created_by, technician_id, problem_description, diagnosis, repair_status, labor_cost, quotation_amount, diagnostic_fee, customer_balance, pickup_date)
VALUES ('RJ-2026-0001', @shop_id, @cellphone_id, @cashier_id, @tech_id, 'Cracked OLED display and weak touch response', 'Front glass and OLED panel damaged; replacement required', 'repairing', 500.00, 3000.00, 200.00, 2000.00, DATE_ADD(CURDATE(), INTERVAL 2 DAY));
SET @repair_id = LAST_INSERT_ID();

INSERT INTO repair_intake (repair_id, mobile_number, accessories, damage_description, estimated_pickup_date, claim_stub_number, created_by)
VALUES (@repair_id, '09998887777', 'Clear silicone case', 'Hairline cracks across upper screen', DATE_ADD(CURDATE(), INTERVAL 2 DAY), 'CS-2026-0001', @cashier_id);

INSERT INTO repair_quote (repair_id, amount, diagnostic_fee, quote_notes, quote_status, created_by, decided_by, decided_at)
VALUES (@repair_id, 3000.00, 200.00, 'Includes OLED replacement + labor', 'approved', @tech_id, @cashier_id, NOW());

INSERT INTO repair_status_history (repair_id, old_status, new_status, changed_by, note) VALUES
(@repair_id, 'new', 'received', @cashier_id, 'Device received at counter'),
(@repair_id, 'received', 'diagnosing', @tech_id, 'Initial inspection started'),
(@repair_id, 'diagnosing', 'waiting_approval', @tech_id, 'Quotation sent to customer'),
(@repair_id, 'waiting_approval', 'repairing', @tech_id, 'Customer approved quote; repair started');

INSERT INTO payment (repair_id, amount, payment_method, payment_status)
VALUES (@repair_id, 1000.00, 'cash', 'completed');
SET @payment_id = LAST_INSERT_ID();

INSERT INTO payment_receipt (payment_id, receipt_number, issued_by)
VALUES (@payment_id, 'RC-2026-0001', @cashier_id);
