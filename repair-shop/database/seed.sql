USE repair_shop_db;

-- Clean Demo Accounts (Password for ALL accounts: password123)
INSERT IGNORE INTO `role` (role_id, role_name, description) VALUES
(1, 'owner', 'Full multi-branch system access'),
(2, 'branch_manager', 'Branch manager oversight'),
(3, 'receptionist', 'Front desk intake and customer support'),
(4, 'technician', 'Device diagnosis, parts, and repair'),
(5, 'customer', 'Customer portal access'),
(6, 'cashier', 'Counter intake, payments, receipts, and release');

-- 1. Owner
INSERT INTO `user` (shop_id, full_name, username, email, password_hash, account_status)
VALUES (NULL, 'Alex Rivera', 'owner', 'owner@calibr.local', '$2y$10$IUWDHm.p0tpp0fSpgt7lQ.MV6vjpEmE/HkSWmIkvWvRhWvoL5BFbO', 'active');
SET @owner_id = LAST_INSERT_ID();

-- 2. Branches
INSERT INTO `shop` (shop_name, barangay, city, address, contact_number, status, owner_id)
VALUES ('Main Branch', 'Barangay 1', 'Manila', '123 Taft Ave, Manila', '09171112222', 'active', @owner_id);
SET @shop1_id = LAST_INSERT_ID();

INSERT INTO `shop` (shop_name, barangay, city, address, contact_number, status, owner_id)
VALUES ('Quezon City Branch', 'Barangay 2', 'Quezon City', '456 Commonwealth Ave, QC', '09173334444', 'active', @owner_id);
SET @shop2_id = LAST_INSERT_ID();

UPDATE `user` SET shop_id = @shop1_id WHERE user_id = @owner_id;
INSERT INTO user_role (user_id, role_id) SELECT @owner_id, role_id FROM `role` WHERE role_name = 'owner';

-- 3. Branch Manager
INSERT INTO `user` (shop_id, full_name, username, email, password_hash, account_status)
VALUES (@shop1_id, 'Claire Mendoza', 'manager', 'manager@calibr.local', '$2y$10$IUWDHm.p0tpp0fSpgt7lQ.MV6vjpEmE/HkSWmIkvWvRhWvoL5BFbO', 'active');
SET @manager_id = LAST_INSERT_ID();
INSERT INTO user_role (user_id, role_id) SELECT @manager_id, role_id FROM `role` WHERE role_name = 'branch_manager';

-- 4. Cashier
INSERT INTO `user` (shop_id, full_name, username, email, password_hash, account_status)
VALUES (@shop1_id, 'Mina Cruz', 'cashier', 'cashier@calibr.local', '$2y$10$IUWDHm.p0tpp0fSpgt7lQ.MV6vjpEmE/HkSWmIkvWvRhWvoL5BFbO', 'active');
SET @cashier_id = LAST_INSERT_ID();
INSERT INTO user_role (user_id, role_id) SELECT @cashier_id, role_id FROM `role` WHERE role_name = 'cashier';

-- 5. Technician
INSERT INTO `user` (shop_id, full_name, username, email, password_hash, account_status)
VALUES (@shop1_id, 'Marco Santos', 'tech', 'tech@calibr.local', '$2y$10$IUWDHm.p0tpp0fSpgt7lQ.MV6vjpEmE/HkSWmIkvWvRhWvoL5BFbO', 'active');
SET @tech_id = LAST_INSERT_ID();
INSERT INTO user_role (user_id, role_id) SELECT @tech_id, role_id FROM `role` WHERE role_name = 'technician';

-- 6. Customer
INSERT INTO `user` (shop_id, full_name, username, email, password_hash, account_status)
VALUES (NULL, 'Juan Santos Reyes', 'customer', 'customer@calibr.local', '$2y$10$IUWDHm.p0tpp0fSpgt7lQ.MV6vjpEmE/HkSWmIkvWvRhWvoL5BFbO', 'active');
SET @customer_user_id = LAST_INSERT_ID();
INSERT INTO user_role (user_id, role_id) SELECT @customer_user_id, role_id FROM `role` WHERE role_name = 'customer';

INSERT INTO customer (user_id, first_name, middle_name, last_name, phone_number, address)
VALUES (@customer_user_id, 'Juan', 'Santos', 'Reyes', '09171234567', '101 Rizal Ave, Manila');
SET @customer_id = LAST_INSERT_ID();

INSERT INTO cellphone (customer_id, brand, model, device_type, imei, color)
VALUES (@customer_id, 'Apple', 'iPhone 13', 'Smartphone', '356789012345678', 'Midnight Black');
SET @cellphone_id = LAST_INSERT_ID();

-- 7. Sample Spare Parts
INSERT INTO spare_part (shop_id, part_name, compatible_model, stock_quantity, unit_price, reorder_level) VALUES
(@shop1_id, 'iPhone 13 OLED Screen', 'iPhone 13', 10, 2500.00, 3),
(@shop1_id, 'Samsung S22 Battery', 'Samsung S22', 12, 900.00, 5),
(@shop1_id, 'USB-C Charging Port', 'Universal Android', 3, 450.00, 5),
(@shop2_id, 'iPhone 14 Pro Screen', 'iPhone 14 Pro', 6, 3200.00, 2);

-- 8. One Fresh Sample Repair Job (status = received, ready to walk through the whole flow)
INSERT INTO repair_request (request_number, cellphone_id, shop_id, description, status)
VALUES ('RR-2026-0001', @cellphone_id, @shop1_id, 'Cracked front glass and unresponsive touch display', 'approved');
SET @req_id = LAST_INSERT_ID();

INSERT INTO repair_job (job_number, request_id, shop_id, cellphone_id, created_by, problem_description, repair_status, pickup_date)
VALUES ('RJ-2026-0001', @req_id, @shop1_id, @cellphone_id, @cashier_id, 'Cracked front glass and unresponsive touch display', 'received', DATE_ADD(CURDATE(), INTERVAL 2 DAY));
SET @repair_id = LAST_INSERT_ID();

INSERT INTO repair_intake (repair_id, accessories, damage_description, claim_stub_number, created_by)
VALUES (@repair_id, 'Clear silicone case', 'Hairline cracks across upper display glass', 'CS-2026-0001', @cashier_id);

INSERT INTO repair_status_history (repair_id, old_status, new_status, changed_by, note)
VALUES (@repair_id, 'new', 'received', @cashier_id, 'Device checked in at Main Branch counter');
