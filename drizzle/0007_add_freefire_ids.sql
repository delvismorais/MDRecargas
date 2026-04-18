-- Create freeFireIds table for storing saved Free Fire player IDs and nicknames

CREATE TABLE IF NOT EXISTS `freeFireIds` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`playerId` varchar(100) NOT NULL,
	`playerNickname` varchar(100) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `freeFireIds_id` PRIMARY KEY(`id`),
	CONSTRAINT `freeFireIds_userId_playerId_unique` UNIQUE(`userId`, `playerId`)
);
