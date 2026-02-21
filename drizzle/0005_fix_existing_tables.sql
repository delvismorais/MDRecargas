-- Safe migration: Only add columns if they don't exist
-- Removed CREATE TABLE IF NOT EXISTS as it causes Drizzle migrator errors
-- Tables are created by Drizzle schema generation in 0000

-- Add missing columns to existing tables safely
ALTER TABLE `affiliateCommissions` ADD COLUMN IF NOT EXISTS `id` int AUTO_INCREMENT PRIMARY KEY;
ALTER TABLE `affiliateCommissions` ADD COLUMN IF NOT EXISTS `affiliateId` int NOT NULL;
ALTER TABLE `affiliateCommissions` ADD COLUMN IF NOT EXISTS `orderId` int NOT NULL;
ALTER TABLE `affiliateCommissions` ADD COLUMN IF NOT EXISTS `amount` int NOT NULL;
ALTER TABLE `affiliateCommissions` ADD COLUMN IF NOT EXISTS `status` enum('pending','valid','cancelled') NOT NULL DEFAULT 'pending';
ALTER TABLE `affiliateCommissions` ADD COLUMN IF NOT EXISTS `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE `affiliateCommissions` ADD COLUMN IF NOT EXISTS `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

ALTER TABLE `affiliateWithdrawals` ADD COLUMN IF NOT EXISTS `id` int AUTO_INCREMENT PRIMARY KEY;
ALTER TABLE `affiliateWithdrawals` ADD COLUMN IF NOT EXISTS `affiliateId` int NOT NULL;
ALTER TABLE `affiliateWithdrawals` ADD COLUMN IF NOT EXISTS `amount` int NOT NULL;
ALTER TABLE `affiliateWithdrawals` ADD COLUMN IF NOT EXISTS `status` enum('pending','completed','rejected') NOT NULL DEFAULT 'pending';
ALTER TABLE `affiliateWithdrawals` ADD COLUMN IF NOT EXISTS `paymentMethod` varchar(100) NOT NULL;
ALTER TABLE `affiliateWithdrawals` ADD COLUMN IF NOT EXISTS `paymentDetails` text NOT NULL;
ALTER TABLE `affiliateWithdrawals` ADD COLUMN IF NOT EXISTS `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE `affiliateWithdrawals` ADD COLUMN IF NOT EXISTS `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

ALTER TABLE `salesCounterSettings` ADD COLUMN IF NOT EXISTS `id` int AUTO_INCREMENT PRIMARY KEY;
ALTER TABLE `salesCounterSettings` ADD COLUMN IF NOT EXISTS `baseCount` int NOT NULL DEFAULT 0;
ALTER TABLE `salesCounterSettings` ADD COLUMN IF NOT EXISTS `isAutomatic` int unsigned NOT NULL DEFAULT 1;
ALTER TABLE `salesCounterSettings` ADD COLUMN IF NOT EXISTS `displayPeriod` enum('today','week','month','all') NOT NULL DEFAULT 'today';
ALTER TABLE `salesCounterSettings` ADD COLUMN IF NOT EXISTS `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

ALTER TABLE `settings` ADD COLUMN IF NOT EXISTS `id` int AUTO_INCREMENT PRIMARY KEY;
ALTER TABLE `settings` ADD COLUMN IF NOT EXISTS `key` varchar(100) NOT NULL UNIQUE;
ALTER TABLE `settings` ADD COLUMN IF NOT EXISTS `value` text NOT NULL;
ALTER TABLE `settings` ADD COLUMN IF NOT EXISTS `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;
