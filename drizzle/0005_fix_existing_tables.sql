-- Custom migration to handle existing tables and columns
-- This prevents the "Table already exists" error during deploy

-- Tables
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

-- Helper procedure to add columns if they don't exist
DROP PROCEDURE IF EXISTS AddColumnUnlessExists;
DELIMITER //
CREATE PROCEDURE AddColumnUnlessExists(
    IN tableName VARCHAR(255),
    IN columnName VARCHAR(255),
    IN columnDef TEXT
)
BEGIN
    IF NOT EXISTS (
        SELECT * FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = tableName
        AND COLUMN_NAME = columnName
    ) THEN
        SET @s = CONCAT('ALTER TABLE `', tableName, '` ADD `', columnName, '` ', columnDef);
        PREPARE stmt FROM @s;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END //
DELIMITER ;

-- Columns for orders
CALL AddColumnUnlessExists('orders', 'affiliateCode', 'varchar(50)');
CALL AddColumnUnlessExists('orders', 'deliveryAddress', 'text');
CALL AddColumnUnlessExists('orders', 'shippingCost', 'int DEFAULT 0 NOT NULL');
CALL AddColumnUnlessExists('orders', 'deliveryDate', 'date');

-- Columns for products
CALL AddColumnUnlessExists('products', 'categoryType', "enum('digital','physical') DEFAULT 'digital' NOT NULL");
CALL AddColumnUnlessExists('products', 'productSubtype', "enum('physical','digital_game','digital_other') DEFAULT 'digital_game' NOT NULL");
CALL AddColumnUnlessExists('products', 'subCategory', 'varchar(100)');
CALL AddColumnUnlessExists('products', 'shippingCost', 'int DEFAULT 0 NOT NULL');
CALL AddColumnUnlessExists('products', 'additionalImages', 'json');
CALL AddColumnUnlessExists('products', 'videoUrl', 'text');

-- Columns for users
CALL AddColumnUnlessExists('users', 'points', 'int DEFAULT 0 NOT NULL');
CALL AddColumnUnlessExists('users', 'affiliateCode', 'varchar(50)');
CALL AddColumnUnlessExists('users', 'affiliateBalance', 'int DEFAULT 0 NOT NULL');
CALL AddColumnUnlessExists('users', 'avatarUrl', 'text');

-- Unique constraint for affiliateCode if it doesn't exist
-- Note: Drizzle might try to recreate this, but we'll handle it manually if needed
-- For now, let's just ensure the column exists.

DROP PROCEDURE IF EXISTS AddColumnUnlessExists;
