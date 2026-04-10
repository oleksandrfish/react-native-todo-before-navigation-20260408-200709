import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./services/db_schema.ts",
  out: "./drizzle",
  dialect: "sqlite",
  driver: "expo",
});
