CREATE TABLE `consultationMessages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`consultationId` int NOT NULL,
	`role` enum('user','assistant') NOT NULL,
	`content` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `consultationMessages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `consultations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`type` enum('symptom_check','treatment_plan') NOT NULL,
	`title` varchar(255) NOT NULL,
	`description` text,
	`symptoms` text,
	`severity` varchar(50),
	`possibleConditions` text,
	`specialistRecommendation` varchar(255),
	`patientName` varchar(255),
	`patientAge` int,
	`medicalProblem` text,
	`treatmentPlan` text,
	`emergencyGuidance` text,
	`aiResponse` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `consultations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `specialistRecommendations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`consultationId` int NOT NULL,
	`specialistType` varchar(255) NOT NULL,
	`reason` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `specialistRecommendations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `consultationMessages` ADD CONSTRAINT `consultationMessages_consultationId_consultations_id_fk` FOREIGN KEY (`consultationId`) REFERENCES `consultations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `consultations` ADD CONSTRAINT `consultations_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `specialistRecommendations` ADD CONSTRAINT `specialistRecommendations_consultationId_consultations_id_fk` FOREIGN KEY (`consultationId`) REFERENCES `consultations`(`id`) ON DELETE no action ON UPDATE no action;