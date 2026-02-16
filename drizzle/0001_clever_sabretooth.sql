CREATE TABLE `conversions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`youtubeUrl` varchar(512) NOT NULL,
	`videoTitle` text,
	`format` enum('mp3','mp4') NOT NULL,
	`bitrate` varchar(10),
	`resolution` varchar(10),
	`status` enum('pending','processing','completed','failed') NOT NULL DEFAULT 'pending',
	`downloadUrl` text,
	`fileSize` int,
	`errorMessage` text,
	`duration` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`completedAt` timestamp,
	CONSTRAINT `conversions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `conversions` ADD CONSTRAINT `conversions_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;