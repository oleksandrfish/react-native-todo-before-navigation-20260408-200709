CREATE TABLE `todo_settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text
);
--> statement-breakpoint
CREATE TABLE `todos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`todo` text NOT NULL,
	`completed` integer DEFAULT false NOT NULL,
	`priority` text NOT NULL,
	`created_at` text NOT NULL,
	`deadline` text NOT NULL,
	`notification_id` text
);
