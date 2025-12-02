CREATE TABLE `blogCommentReactions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`commentId` int,
	`replyId` int,
	`reactionType` varchar(50) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `blogCommentReactions_id` PRIMARY KEY(`id`)
);
