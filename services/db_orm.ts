import { desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/expo-sqlite";
import type { SQLiteDatabase } from "expo-sqlite";
import type { Todo } from "@/src/todo-context";
import { todoSettingsTable, todosTable } from "./db_schema";

type TodoRow = typeof todosTable.$inferSelect;
type TodoInsert = typeof todosTable.$inferInsert;

export type PersistedTodoState = {
  items: Todo[];
  selectedTodoId: number | null;
};

function createDb(sqliteDb: SQLiteDatabase) {
  return drizzle(sqliteDb);
}

function mapTodo(row: TodoRow): Todo {
  return {
    id: row.id,
    todo: row.todo,
    completed: row.completed,
    priority: row.priority as Todo["priority"],
    createdAt: row.createdAt,
    deadline: row.deadline,
    notificationId: row.notificationId ?? null,
  };
}

function toInsertModel(todo: Omit<Todo, "id"> & { id?: number }): TodoInsert {
  return {
    ...(todo.id !== undefined ? { id: todo.id } : {}),
    todo: todo.todo,
    completed: todo.completed,
    priority: todo.priority,
    createdAt: todo.createdAt,
    deadline: todo.deadline,
    notificationId: todo.notificationId ?? null,
  };
}

export async function getTodos(sqliteDb: SQLiteDatabase): Promise<Todo[]> {
  const db = createDb(sqliteDb);
  const rows = await db.select().from(todosTable).orderBy(desc(todosTable.id));
  return rows.map(mapTodo);
}

export async function createTodo(
  sqliteDb: SQLiteDatabase,
  todo: Omit<Todo, "id">,
): Promise<Todo> {
  const db = createDb(sqliteDb);
  const [created] = await db
    .insert(todosTable)
    .values(toInsertModel(todo))
    .returning();

  return mapTodo(created);
}

export async function updateTodoNotificationId(
  sqliteDb: SQLiteDatabase,
  id: number,
  notificationId: string | null,
): Promise<Todo | null> {
  const db = createDb(sqliteDb);
  const [updated] = await db
    .update(todosTable)
    .set({ notificationId })
    .where(eq(todosTable.id, id))
    .returning();

  return updated ? mapTodo(updated) : null;
}

export async function markTodoCompleted(
  sqliteDb: SQLiteDatabase,
  id: number,
): Promise<Todo | null> {
  const db = createDb(sqliteDb);
  const [updated] = await db
    .update(todosTable)
    .set({ completed: true, notificationId: null })
    .where(eq(todosTable.id, id))
    .returning();

  return updated ? mapTodo(updated) : null;
}

export async function deleteTodo(sqliteDb: SQLiteDatabase, id: number) {
  const db = createDb(sqliteDb);
  await db.delete(todosTable).where(eq(todosTable.id, id));
}

export async function getSelectedTodoId(
  sqliteDb: SQLiteDatabase,
): Promise<number | null> {
  const db = createDb(sqliteDb);
  const [setting] = await db
    .select()
    .from(todoSettingsTable)
    .where(eq(todoSettingsTable.key, "selectedTodoId"));

  if (!setting?.value) {
    return null;
  }

  const parsedValue = Number(setting.value);
  return Number.isFinite(parsedValue) ? parsedValue : null;
}

export async function saveSelectedTodoId(
  sqliteDb: SQLiteDatabase,
  selectedTodoId: number | null,
) {
  const db = createDb(sqliteDb);

  if (selectedTodoId === null) {
    await db
      .delete(todoSettingsTable)
      .where(eq(todoSettingsTable.key, "selectedTodoId"));
    return;
  }

  await db
    .insert(todoSettingsTable)
    .values({
      key: "selectedTodoId",
      value: String(selectedTodoId),
    })
    .onConflictDoUpdate({
      target: todoSettingsTable.key,
      set: {
        value: String(selectedTodoId),
      },
    });
}

export async function importTodoState(
  sqliteDb: SQLiteDatabase,
  state: PersistedTodoState,
) {
  const db = createDb(sqliteDb);

  await db.delete(todosTable);

  if (state.items.length) {
    await db.insert(todosTable).values(
      state.items.map((item) =>
        toInsertModel({
          ...item,
          id: item.id,
        }),
      ),
    );
  }

  await saveSelectedTodoId(sqliteDb, state.selectedTodoId ?? null);

  return {
    items: await getTodos(sqliteDb),
    selectedTodoId: await getSelectedTodoId(sqliteDb),
  };
}
