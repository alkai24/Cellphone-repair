USE repair_shop_db;

-- Demo accounts all use: password123
INSERT IGNORE INTO `role` (role_id, role_name, description) VALUES
(1, 'owner', 'Full system access'),
(2, 'branch_manager', 'Branch manager access'),
(3, 'receptionist', 'Customer and payment access'),
(4, 'technician', 'Repair technician access'),
(5, 'customer', 'Customer portal access');

INSERT INTO `user` (shop_id, full_name, username, password_hash, account_status)
VALUES (NULL, 'System Owner', 'owner', '$2y$10$IUWDHm.p0tpp0fSpgt7lQ.MV6vjpEmE/HkSWmIkvWvRhWvoL5BFbO', 'active');
SET @owner_id = LAST_INSERT_ID();

INSERT INTO `shop` (shop_name, barangay, city, address, contact_number, status, owner_id)
VALUES ('Main Branch', 'Barangay 1', 'Manila', '123 Main St', '09171112222', 'active', @owner_id);
SET @shop_id = LAST_INSERT_ID();
UPDATE `user` SET shop_id = @shop_id WHERE user_id = @owner_id;
INSERT INTO user_role (user_id, role_id) SELECT @owner_id, role_id FROM `role` WHERE role_name = 'owner';

INSERT INTO `user` (shop_id, full_name, username, password_hash, account_status)
VALUES (@shop_id, 'Tech One', 'tech_s1', '$2y$10$IUWDHm.p0tpp0fSpgt7lQ.MV6vjpEmE/HkSWmIkvWvRhWvoL5BFbO', 'active');
SET @tech_id = LAST_INSERT_ID();
INSERT INTO user_role (user_id, role_id) SELECT @tech_id, role_id FROM `role` WHERE role_name = 'technician';

INSERT INTO `user` (shop_id, full_name, username, password_hash, account_status)
VALUES (@shop_id, 'Customer One', 'customer', '$2y$10$IUWDHm.p0tpp0fSpgt7lQ.MV6vjpEmE/HkSWmIkvWvRhWvoL5BFbO', 'active');
SET @customer_user_id = LAST_INSERT_ID();
INSERT INTO user_role (user_id, role_id) SELECT @customer_user_id, role_id FROM `role` WHERE role_name = 'customer';

INSERT INTO customer (user_id, first_name, last_name, phone_number, address)
VALUES (@customer_user_id, 'Customer', 'One', '09998887777', '789 Customer St');
SET @customer_id = LAST_INSERT_ID();
INSERT INTO cellphone (customer_id, brand, model, device_type, imei, color)
VALUES (@customer_id, 'Apple', 'iPhone 13', 'Smartphone', '123456789012345', 'Black');
SET @cellphone_id = LAST_INSERT_ID();
INSERT INTO repair_job (job_number, shop_id, cellphone_id, created_by, technician_id, problem_description, diagnosis, repair_status, labor_cost)
VALUES ('RJ-2026-0001', @shop_id, @cellphone_id, @owner_id, @tech_id, 'Cracked screen', 'Needs new screen', 'in_progress', 500.00);
SET @repair_id = LAST_INSERT_ID();
INSERT INTO payment (repair_id, amount, payment_method, payment_status)
VALUES (@repair_id, 1000.00, 'cash', 'completed');
