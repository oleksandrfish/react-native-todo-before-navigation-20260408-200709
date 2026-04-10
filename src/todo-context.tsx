import * as Notifications from "expo-notifications";
import {
  useCallback,
  createContext,
  ReactNode,
  startTransition,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useSQLiteContext } from "expo-sqlite";
import { Platform } from "react-native";
import { useAppDispatch } from "@/src/store/hooks";
import { setCount } from "@/src/store/menuSlice";
import {
  createTodo as createTodoRecord,
  deleteTodo as deleteTodoRecord,
  getSelectedTodoId,
  getTodos,
  importTodoState,
  markTodoCompleted,
  saveSelectedTodoId,
  updateTodoNotificationId,
  type PersistedTodoState,
} from "@/services/db_orm";
import { storage } from "@/services/storage";

export type Priority = "low" | "medium" | "high";

export type Todo = {
  id: number;
  todo: string;
  completed: boolean;
  priority: Priority;
  createdAt: string;
  deadline: string;
  notificationId: string | null;
};

type AddTodoInput = {
  title: string;
  deadline: string;
  priority: Priority;
};

type AddTodoResult =
  | { success: true; todo: Todo }
  | { success: false; error: string };

type TodoContextValue = {
  items: Todo[];
  selectedTodo: Todo | null;
  notificationsError: string;
  isHydrated: boolean;
  addTodo: (input: AddTodoInput) => Promise<AddTodoResult>;
  deleteTodo: (id: number) => Promise<void>;
  completeTodo: (id: number) => Promise<void>;
  selectTodo: (id: number) => void;
};

export const priorities: Priority[] = ["low", "medium", "high"];

const DEADLINE_CATEGORY_ID = "deadline-actions";
const COMPLETE_ACTION_ID = "complete-task";
const DELETE_ACTION_ID = "delete-task";
const LEGACY_TODO_STORAGE_KEY = "todo-list-storage";

const TodoContext = createContext<TodoContextValue | null>(null);

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export const formatDisplayDate = (date: Date) =>
  date.toLocaleDateString("uk-UA", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

export const formatDateTime = (date: Date) =>
  date.toLocaleString("uk-UA", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export const parseDeadline = (value: string) => {
  const match = value.trim().match(
    /^(\d{2})\.(\d{2})\.(\d{4})(?:[ T](\d{2}):(\d{2}))?$/,
  );

  if (!match) {
    return null;
  }

  const [, day, month, year, hours = "09", minutes = "00"] = match;
  const date = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hours),
    Number(minutes),
  );

  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day) ||
    date.getHours() !== Number(hours) ||
    date.getMinutes() !== Number(minutes)
  ) {
    return null;
  }

  return date;
};

export const getDeadlineDate = (value: string) => {
  const isoDate = new Date(value);

  if (!Number.isNaN(isoDate.getTime())) {
    return isoDate;
  }

  return parseDeadline(value);
};

async function scheduleTaskNotification(task: Todo) {
  const deadlineDate = getDeadlineDate(task.deadline);

  if (!deadlineDate || deadlineDate <= new Date()) {
    return null;
  }

  try {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: "Deadline reached",
        body: task.todo,
        categoryIdentifier: DEADLINE_CATEGORY_ID,
        data: { todoId: task.id },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: deadlineDate,
        channelId: "deadline-reminders",
      },
    });
  } catch {
    return null;
  }
}

export function TodoProvider({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const sqliteDb = useSQLiteContext();
  const [items, setItems] = useState<Todo[]>([]);
  const [selectedTodoId, setSelectedTodoId] = useState<number | null>(null);
  const [notificationsError, setNotificationsError] = useState("");
  const [isHydrated, setIsHydrated] = useState(false);
  const itemsRef = useRef<Todo[]>([]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    let isMounted = true;

    const loadPersistedState = async () => {
      try {
        let nextItems = await getTodos(sqliteDb);
        let nextSelectedTodoId = await getSelectedTodoId(sqliteDb);

        if (!nextItems.length) {
          const legacyState = await storage.load<PersistedTodoState>(
            LEGACY_TODO_STORAGE_KEY,
          );

          if (legacyState) {
            const importedState = await importTodoState(sqliteDb, legacyState);
            nextItems = importedState.items;
            nextSelectedTodoId = importedState.selectedTodoId;
          }
        }

        if (!isMounted) {
          return;
        }

        startTransition(() => {
          setItems(nextItems);
          setSelectedTodoId(nextSelectedTodoId);
        });
      } catch {
        // Ignore persistence errors and continue with in-memory state.
      } finally {
        if (isMounted) {
          setIsHydrated(true);
        }
      }
    };

    void loadPersistedState();

    return () => {
      isMounted = false;
    };
  }, [sqliteDb]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    const persistSelectedTodoId = async () => {
      try {
        await saveSelectedTodoId(sqliteDb, selectedTodoId);
      } catch {
        // Ignore persistence errors and keep the app usable.
      }
    };

    void persistSelectedTodoId();
  }, [isHydrated, selectedTodoId, sqliteDb]);

  useEffect(() => {
    const uncompletedCount = items.filter((item) => !item.completed).length;
    dispatch(setCount(uncompletedCount));
  }, [dispatch, items]);

  useEffect(() => {
    if (!items.length) {
      if (selectedTodoId !== null) {
        setSelectedTodoId(null);
      }
      return;
    }

    const selectedExists = items.some((item) => item.id === selectedTodoId);

    if (!selectedExists) {
      setSelectedTodoId(items[0].id);
    }
  }, [items, selectedTodoId]);

  useEffect(() => {
    let isMounted = true;

    const prepareNotifications = async () => {
      try {
        const { status: existingStatus } =
          await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== "granted") {
          const permission = await Notifications.requestPermissionsAsync();
          finalStatus = permission.status;
        }

        if (Platform.OS === "android") {
          await Notifications.setNotificationChannelAsync("deadline-reminders", {
            name: "Deadline reminders",
            importance: Notifications.AndroidImportance.MAX,
          });
        }

        await Notifications.setNotificationCategoryAsync(DEADLINE_CATEGORY_ID, [
          {
            identifier: COMPLETE_ACTION_ID,
            buttonTitle: "Complete",
          },
          {
            identifier: DELETE_ACTION_ID,
            buttonTitle: "Delete",
            options: {
              isDestructive: true,
            },
          },
        ]);

        if (!isMounted) {
          return;
        }

        setNotificationsError(
          finalStatus === "granted"
            ? ""
            : "Notifications are disabled. Allow them in system settings.",
        );
      } catch {
        if (isMounted) {
          setNotificationsError(
            "Notifications are unavailable in the current environment.",
          );
        }
      }
    };

    void prepareNotifications();

    return () => {
      isMounted = false;
    };
  }, []);

  const addTodo = async ({
    title,
    deadline,
    priority,
  }: AddTodoInput): Promise<AddTodoResult> => {
    const trimmedTitle = title.trim();
    const trimmedDeadline = deadline.trim();
    const parsedDeadline = parseDeadline(trimmedDeadline);

    if (!trimmedTitle || !trimmedDeadline) {
      return {
        success: false,
        error: "Enter task name and deadline.",
      };
    }

    if (!parsedDeadline) {
      return {
        success: false,
        error: "Deadline format: DD.MM.YYYY HH:MM",
      };
    }

    if (parsedDeadline <= new Date()) {
      return {
        success: false,
        error: "Deadline must be in the future.",
      };
    }

    const newItem = {
      todo: trimmedTitle,
      completed: false,
      priority,
      createdAt: formatDateTime(new Date()),
      deadline: parsedDeadline.toISOString(),
      notificationId: null,
    };

    try {
      const createdTodo = await createTodoRecord(sqliteDb, newItem);
      const notificationId = await scheduleTaskNotification(createdTodo);

      const finalTodo =
        notificationId === null
          ? createdTodo
          : (await updateTodoNotificationId(
              sqliteDb,
              createdTodo.id,
              notificationId,
            )) ?? { ...createdTodo, notificationId };

      setItems((currentItems) => [finalTodo, ...currentItems]);
      setSelectedTodoId(finalTodo.id);

      return {
        success: true,
        todo: finalTodo,
      };
    } catch {
      return {
        success: false,
        error: "Could not save the task to SQLite.",
      };
    }
  };

  const deleteTodo = useCallback(async (id: number) => {
    const item = itemsRef.current.find((todo) => todo.id === id);

    if (item?.notificationId) {
      try {
        await Notifications.cancelScheduledNotificationAsync(item.notificationId);
      } catch {
        // Ignore notification cleanup errors and keep state consistent.
      }
    }

    try {
      await deleteTodoRecord(sqliteDb, id);
    } catch {
      // Ignore database cleanup errors and keep state consistent.
    }

    setItems((currentItems) => currentItems.filter((todo) => todo.id !== id));
  }, [sqliteDb]);

  const completeTodo = useCallback(async (id: number) => {
    const item = itemsRef.current.find((todo) => todo.id === id);

    if (item?.notificationId) {
      try {
        await Notifications.cancelScheduledNotificationAsync(item.notificationId);
      } catch {
        // Ignore notification cleanup errors and keep state consistent.
      }
    }

    let updatedItem: Todo | null = null;

    try {
      updatedItem = await markTodoCompleted(sqliteDb, id);
    } catch {
      // Ignore database update errors and keep state consistent.
    }

    setItems((currentItems) =>
      currentItems.map((todo) =>
        todo.id === id
          ? updatedItem ?? { ...todo, completed: true, notificationId: null }
          : todo,
      ),
    );
  }, [sqliteDb]);

  useEffect(() => {
    const responseSubscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const todoId = Number(response.notification.request.content.data?.todoId);

        if (!todoId) {
          return;
        }

        if (response.actionIdentifier === COMPLETE_ACTION_ID) {
          void completeTodo(todoId);
          return;
        }

        if (response.actionIdentifier === DELETE_ACTION_ID) {
          void deleteTodo(todoId);
        }
      });

    return () => {
      responseSubscription.remove();
    };
  }, [completeTodo, deleteTodo]);

  const selectedTodo =
    items.find((item) => item.id === selectedTodoId) ?? null;

  return (
    <TodoContext.Provider
      value={{
        items,
        selectedTodo,
        notificationsError,
        isHydrated,
        addTodo,
        deleteTodo,
        completeTodo,
        selectTodo: setSelectedTodoId,
      }}
    >
      {children}
    </TodoContext.Provider>
  );
}

export function useTodos() {
  const context = useContext(TodoContext);

  if (!context) {
    throw new Error("useTodos must be used inside TodoProvider.");
  }

  return context;
}
