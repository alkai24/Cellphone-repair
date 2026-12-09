USE repair_shop_db;

-- 1. ROLES
INSERT INTO role (role_id, role_name, description) VALUES
('r1', 'owner', 'Full system access'),
('r2', 'branch_manager', 'Manager for a specific shop'),
('r3', 'receptionist', 'Handles customers and requests'),
('r4', 'technician', 'Repairs phones'),
('r5', 'customer', 'Customer portal access');

-- 2. USERS (Password for all is: password123)
INSERT INTO user (user_id, shop_id, full_name, username, password_hash, account_status) VALUES
('u1', NULL, 'System Owner', 'owner', '$2y$10$e.wXq.f2O5z/p1Fj7v3O0.N9l3jO0jO0jO0jO0jO0jO0jO0jO0jO', 'active');

-- 3. SHOPS
INSERT INTO shop (shop_id, shop_name, barangay, city, address, contact_number, status, owner_id) VALUES
('s1', 'Main Branch', 'Barangay 1', 'Manila', '123 Main St', '09171112222', 'active', 'u1'),
('s2', 'Second Branch', 'Barangay 2', 'Quezon City', '456 Side St', '09173334444', 'active', 'u1');

-- 4. UPDATE OWNER SHOP & ADD STAFF
UPDATE user SET shop_id = 's1' WHERE user_id = 'u1';

INSERT INTO user (user_id, shop_id, full_name, username, password_hash, account_status) VALUES
('u2', 's1', 'Receptionist One', 'reception_s1', '$2y$10$e.wXq.f2O5z/p1Fj7v3O0.N9l3jO0jO0jO0jO0jO0jO0jO0jO0jO', 'active'),
('u3', 's1', 'Tech One', 'tech_s1', '$2y$10$e.wXq.f2O5z/p1Fj7v3O0.N9l3jO0jO0jO0jO0jO0jO0jO0jO0jO', 'active'),
('u4', 's2', 'Receptionist Two', 'reception_s2', '$2y$10$e.wXq.f2O5z/p1Fj7v3O0.N9l3jO0jO0jO0jO0jO0jO0jO0jO0jO', 'active'),
('u5', 's2', 'Tech Two', 'tech_s2', '$2y$10$e.wXq.f2O5z/p1Fj7v3O0.N9l3jO0jO0jO0jO0jO0jO0jO0jO0jO', 'active');

INSERT INTO user_role (user_id, role_id) VALUES
('u1', 'r1'),
('u2', 'r3'),
('u3', 'r4'),
('u4', 'r3'),
('u5', 'r4');

-- 5. LABOUR & SERVICES
INSERT INTO labour (labour_id, labour_type, cost) VALUES
('l1', 'Screen Replacement', 500.00),
('l2', 'Battery Replacement', 300.00),
('l3', 'Water Damage Cleaning', 800.00);

INSERT INTO service (service_id, service_name, description, charge, labour_id, shop_id) VALUES
('sv1', 'iPhone Screen Fix', 'Replace screen', 1500.00, 'l1', 's1'),
('sv2', 'Samsung Battery Fix', 'Replace battery', 1000.00, 'l2', 's1');

-- 6. SPARE PARTS
INSERT INTO spare_part (part_id, shop_id, part_name, compatible_model, stock_quantity, unit_price, reorder_level) VALUES
('p1', 's1', 'iPhone 13 Screen', 'iPhone 13', 10, 2500.00, 3),
('p2', 's1', 'Samsung S21 Battery', 'Samsung S21', 15, 800.00, 5),
('p3', 's2', 'iPhone 12 Screen', 'iPhone 12', 5, 2000.00, 2);

-- 7. CUSTOMER & PHONE
INSERT INTO customer (customer_id, user_id, first_name, last_name, phone_number, address) VALUES
('c1', NULL, 'John', 'Doe', '09998887777', '789 Customer St');

INSERT INTO cellphone (cellphone_id, customer_id, brand, model, device_type, imei, color) VALUES
('ph1', 'c1', 'Apple', 'iPhone 13', 'Smartphone', '123456789012345', 'Black');

-- 8. REPAIR JOB
INSERT INTO repair_job (repair_id, job_number, request_id, shop_id, cellphone_id, created_by, technician_id, problem_description, diagnosis, repair_status) VALUES
('rj1', 'RJ-2026-0001', NULL, 's1', 'ph1', 'u2', 'u3', 'Cracked screen', 'Needs new screen', 'in_progress');

-- 9. REPAIR SERVICES & PARTS USED
INSERT INTO repair_service (repair_id, service_id, charge_at_time) VALUES
('rj1', 'sv1', 1500.00);

INSERT INTO repair_part (repair_id, part_id, quantity_used, unit_price_at_use) VALUES
('rj1', 'p1', 1, 2500.00);

-- 10. PAYMENT & STATUS HISTORY
INSERT INTO payment (payment_id, repair_id, amount, payment_method, payment_status) VALUES
('pay1', 'rj1', 1000.00, 'Cash', 'partial');

INSERT INTO repair_status_history (history_id, repair_id, old_status, new_status, changed_by, note) VALUES
('h1', 'rj1', 'pending', 'in_progress', 'u3', 'Started working on the device');

-- Ensure all seeded accounts use the password: password123
UPDATE user
SET password_hash = '$2y$10$IUWDHm.p0tpp0fSpgt7lQ.MV6vjpEmE/HkSWmIkvWvRhWvoL5BFbO'
WHERE username IN ('owner', 'reception_s1', 'tech_s1', 'reception_s2', 'tech_s2');
