CREATE TABLE `orderItems` (
	`id` int AUTO_INCREMENT NOT NULL,
	`orderId` int NOT NULL,
	`productId` int NOT NULL,
	`productName` varchar(200) NOT NULL,
	`productPrice` int NOT NULL,
	`quantity` int NOT NULL DEFAULT 1,
	`gameName` varchar(100) NOT NULL,
	`playerId` varchar(100) NOT NULL,
	`playerNickname` varchar(100),
	`itemStatus` enum('pending','processing','completed','cancelled') NOT NULL DEFAULT 'pending',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `orderItems_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `orders` MODIFY COLUMN `paymentMethod` enum('express','paypay','unitel','iban_bai','iban_bfa','presencial','whatsapp') NOT NULL;--> statement-breakpoint
ALTER TABLE `orders` DROP COLUMN `playerId`;--> statement-breakpoint
ALTER TABLE `orders` DROP COLUMN `playerNickname`;--> statement-breakpoint
ALTER TABLE `orders` DROP COLUMN `gameName`;--> statement-breakpoint
ALTER TABLE `orders` DROP COLUMN `productId`;--> statement-breakpoint
ALTER TABLE `orders` DROP COLUMN `productName`;--> statement-breakpoint
ALTER TABLE `orders` DROP COLUMN `productPrice`;--> statement-breakpoint
ALTER TABLE `orders` DROP COLUMN `quantity`;