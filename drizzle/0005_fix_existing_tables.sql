-- Custom migration to handle existing tables
-- This prevents the "Table already exists" error during deploy
-- We only use CREATE TABLE IF NOT EXISTS which is safe and standard

CREATE TABLE IF NOT EXISTS `affiliateCommissions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`affiliateId` int NOT NULL,
	`orderId` int NOT NULL,
	`amount` int NOT NULL,
	`status` enum('pending','valid','cancelled') NOT NULL DEFAULT 'pending',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `affiliateCommissions_id` PRIMARY KEY(`id`)
);

CREATE TABLE IF NOT EXISTS `affiliateWithdrawals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`affiliateId` int NOT NULL,
	`amount` int NOT NULL,
	`status` enum('pending','completed','rejected') NOT NULL DEFAULT 'pending',
	`paymentMethod` varchar(100) NOT NULL,
	`paymentDetails` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `affiliateWithdrawals_id` PRIMARY KEY(`id`)
);

CREATE TABLE IF NOT EXISTS `salesCounterSettings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`baseCount` int NOT NULL DEFAULT 0,
	`isAutomatic` int unsigned NOT NULL DEFAULT 1,
	`displayPeriod` enum('today','week','month','all') NOT NULL DEFAULT 'today',
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `salesCounterSettings_id` PRIMARY KEY(`id`)
);

CREATE TABLE IF NOT EXISTS `settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`key` varchar(100) NOT NULL,
	`value` text NOT NULL,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `settings_id` PRIMARY KEY(`id`),
	CONSTRAINT `settings_key_unique` UNIQUE(`key`)
);

-- Use a procedure to safely add columns if they don't exist
DROP PROCEDURE IF EXISTS AddColumnIfNotExists;

DELIMITER //

CREATE PROCEDURE AddColumnIfNotExists(
    IN tableName VARCHAR(255),
    IN columnName VARCHAR(255),
    IN columnDef VARCHAR(255)
)
BEGIN
    IF NOT EXISTS (
        SELECT * FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = tableName
        AND COLUMN_NAME = columnName
    ) THEN
        SET @sql = CONCAT('ALTER TABLE ', tableName, ' ADD COLUMN ', columnName, ' ', columnDef);
        PREPARE stmt FROM @sql;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END //

DELIMITER ;

-- Columns for orders
CALL AddColumnIfNotExists('orders', 'affiliateCode', 'varchar(50)');
CALL AddColumnIfNotExists('orders', 'deliveryAddress', 'text');
CALL AddColumnIfNotExists('orders', 'shippingCost', 'int DEFAULT 0 NOT NULL');
CALL AddColumnIfNotExists('orders', 'deliveryDate', 'date');

-- Columns for products
CALL AddColumnIfNotExists('products', 'categoryType', "enum('digital','physical') DEFAULT 'digital' NOT NULL");
CALL AddColumnIfNotExists('products', 'productSubtype', "enum('physical','digital_game','digital_other') DEFAULT 'digital_game' NOT NULL");
CALL AddColumnIfNotExists('products', 'subCategory', 'varchar(100)');
CALL AddColumnIfNotExists('products', 'shippingCost', 'int DEFAULT 0 NOT NULL');
CALL AddColumnIfNotExists('products', 'additionalImages', 'json');
CALL AddColumnIfNotExists('products', 'videoUrl', 'text');

-- Columns for users
CALL AddColumnIfNotExists('users', 'points', 'int DEFAULT 0 NOT NULL');
CALL AddColumnIfNotExists('users', 'affiliateCode', 'varchar(50)');
CALL AddColumnIfNotExists('users', 'affiliateBalance', 'int DEFAULT 0 NOT NULL');
CALL AddColumnIfNotExists('users', 'avatarUrl', 'text');

DROP PROCEDURE IF EXISTS AddColumnIfNotExists;
