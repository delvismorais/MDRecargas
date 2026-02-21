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


-- Columns for orders
ALTER TABLE `orders` ADD COLUMN IF NOT EXISTS `affiliateCode` varchar(50);
ALTER TABLE `orders` ADD COLUMN IF NOT EXISTS `deliveryAddress` text;
ALTER TABLE `orders` ADD COLUMN IF NOT EXISTS `shippingCost` int DEFAULT 0 NOT NULL;
ALTER TABLE `orders` ADD COLUMN IF NOT EXISTS `deliveryDate` date;

-- Columns for products
ALTER TABLE `products` ADD COLUMN IF NOT EXISTS `categoryType` enum(\'digital\',\'physical\') DEFAULT \'digital\' NOT NULL;
ALTER TABLE `products` ADD COLUMN IF NOT EXISTS `productSubtype` enum(\'physical\',\'digital_game\',\'digital_other\') DEFAULT \'digital_game\' NOT NULL;
ALTER TABLE `products` ADD COLUMN IF NOT EXISTS `subCategory` varchar(100);
ALTER TABLE `products` ADD COLUMN IF NOT EXISTS `shippingCost` int DEFAULT 0 NOT NULL;
ALTER TABLE `products` ADD COLUMN IF NOT EXISTS `additionalImages` json;
ALTER TABLE `products` ADD COLUMN IF NOT EXISTS `videoUrl` text;

-- Columns for users
ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `points` int DEFAULT 0 NOT NULL;
ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `affiliateCode` varchar(50);
ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `affiliateBalance` int DEFAULT 0 NOT NULL;
ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `avatarUrl` text;

-- Unique constraint for affiliateCode if it doesn't exist
-- Note: Drizzle might try to recreate this, but we'll handle it manually if needed
-- For now, let's just ensure the column exists.


