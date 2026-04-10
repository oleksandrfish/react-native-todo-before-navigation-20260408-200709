import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const todosTable = sqliteTable("todos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  todo: text("todo").notNull(),
  completed: integer("completed", { mode: "boolean" }).notNull().default(false),
  priority: text("priority").notNull(),
  createdAt: text("created_at").notNull(),
  deadline: text("deadline").notNull(),
  notificationId: text("notification_id"),
});

export const todoSettingsTable = sqliteTable("todo_settings", {
  key: text("key").primaryKey(),
  value: text("value"),
});
