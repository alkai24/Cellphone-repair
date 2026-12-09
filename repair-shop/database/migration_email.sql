USE repair_shop_db;

ALTER TABLE `user`
ADD COLUMN `email` VARCHAR(150) NULL UNIQUE AFTER `username`;
