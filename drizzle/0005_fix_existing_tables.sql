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
