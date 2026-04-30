CREATE TABLE `affiliateCommissions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`affiliateId` int NOT NULL,
	`orderId` int NOT NULL,
	`amount` int NOT NULL,
	`status` enum('pending','valid','cancelled') NOT NULL DEFAULT 'pending',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `affiliateCommissions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `affiliateWithdrawals` (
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
--> statement-breakpoint
CREATE TABLE `freeFireIds` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`playerId` varchar(100) NOT NULL,
	`playerNickname` varchar(100) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `freeFireIds_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `manualLeads` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`email` varchar(255),
	`phone` varchar(50),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `manualLeads_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `salesCounterSettings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`baseCount` int NOT NULL DEFAULT 0,
	`isAutomatic` int unsigned NOT NULL DEFAULT 1,
	`displayPeriod` enum('today','week','month','all') NOT NULL DEFAULT 'today',
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `salesCounterSettings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`key` varchar(100) NOT NULL,
	`value` text NOT NULL,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `settings_id` PRIMARY KEY(`id`),
	CONSTRAINT `settings_key_unique` UNIQUE(`key`)
);
--> statement-breakpoint
CREATE TABLE `socialLinks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`platform` varchar(50) NOT NULL,
	`url` text NOT NULL,
	`order` int NOT NULL DEFAULT 0,
	`isActive` int NOT NULL DEFAULT 1,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `socialLinks_id` PRIMARY KEY(`id`),
	CONSTRAINT `socialLinks_platform_unique` UNIQUE(`platform`)
);
--> statement-breakpoint
ALTER TABLE `blogComments` MODIFY COLUMN `isApproved` int unsigned NOT NULL DEFAULT 1;--> statement-breakpoint
ALTER TABLE `orders` MODIFY COLUMN `status` enum('pending','paid','processing','completed','cancelled','refunded') NOT NULL DEFAULT 'pending';--> statement-breakpoint
ALTER TABLE `categories` ADD `showOnHome` int unsigned DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `orderItems` ADD `status` enum('pending','processing','completed','cancelled') DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE `orders` ADD `affiliateCode` varchar(50);--> statement-breakpoint
ALTER TABLE `orders` ADD `deliveryAddress` text;--> statement-breakpoint
ALTER TABLE `orders` ADD `shippingCost` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `orders` ADD `deliveryDate` date;--> statement-breakpoint
ALTER TABLE `products` ADD `categoryType` enum('digital','physical') DEFAULT 'digital' NOT NULL;--> statement-breakpoint
ALTER TABLE `products` ADD `productSubtype` enum('physical','digital_game','digital_other') DEFAULT 'digital_game' NOT NULL;--> statement-breakpoint
ALTER TABLE `products` ADD `subCategory` varchar(100);--> statement-breakpoint
ALTER TABLE `products` ADD `shippingCost` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `products` ADD `additionalImages` json;--> statement-breakpoint
ALTER TABLE `products` ADD `videoUrl` text;--> statement-breakpoint
ALTER TABLE `users` ADD `points` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `affiliateCode` varchar(50);--> statement-breakpoint
ALTER TABLE `users` ADD `affiliateBalance` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `avatarUrl` text;--> statement-breakpoint
ALTER TABLE `users` ADD CONSTRAINT `users_affiliateCode_unique` UNIQUE(`affiliateCode`);--> statement-breakpoint
CREATE INDEX `isActive_idx` ON `categories` (`isActive`);--> statement-breakpoint
CREATE INDEX `orderId_idx` ON `orderItems` (`orderId`);--> statement-breakpoint
CREATE INDEX `productId_idx` ON `orderItems` (`productId`);--> statement-breakpoint
CREATE INDEX `userId_idx` ON `orders` (`userId`);--> statement-breakpoint
CREATE INDEX `status_idx` ON `orders` (`status`);--> statement-breakpoint
CREATE INDEX `createdAt_idx` ON `orders` (`createdAt`);--> statement-breakpoint
CREATE INDEX `affiliateCode_idx` ON `orders` (`affiliateCode`);--> statement-breakpoint
CREATE INDEX `categoryId_idx` ON `products` (`categoryId`);--> statement-breakpoint
CREATE INDEX `isActive_idx` ON `products` (`isActive`);--> statement-breakpoint
CREATE INDEX `isFeatured_idx` ON `products` (`isFeatured`);--> statement-breakpoint
ALTER TABLE `orderItems` DROP COLUMN `itemStatus`;