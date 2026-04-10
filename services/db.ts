import { drizzle } from "drizzle-orm/expo-sqlite";
import { openDatabaseSync } from "expo-sqlite";
import * as schema from "./db_schema";

export const DATABASE_NAME = "todo-list.db";
const sqlite = openDatabaseSync(DATABASE_NAME);

export const ormDb = drizzle(sqlite, { schema });
