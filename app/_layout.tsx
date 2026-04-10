import { Suspense } from "react";
import { ActivityIndicator, SafeAreaView, StyleSheet, Text } from "react-native";
import { Stack } from "expo-router";
import { SQLiteProvider } from "expo-sqlite";
import { useMigrations } from "drizzle-orm/expo-sqlite/migrator";
import { Provider } from "react-redux";
import { store } from "@/src/store/store";
import migrations from "@/drizzle/migrations";
import { DATABASE_NAME, ormDb } from "@/services/db";
import { TodoProvider } from "@/src/todo-context";

export default function RootLayout() {
  const { success, error } = useMigrations(ormDb, migrations);

  if (error) {
    return (
      <SafeAreaView style={styles.statusScreen}>
        <Text style={styles.statusTitle}>Migration error</Text>
        <Text style={styles.statusText}>{error.message}</Text>
      </SafeAreaView>
    );
  }

  if (!success) {
    return (
      <SafeAreaView style={styles.statusScreen}>
        <ActivityIndicator size="large" color="#2f80ed" />
        <Text style={styles.statusTitle}>Preparing database</Text>
        <Text style={styles.statusText}>
          Drizzle migrations are being applied.
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <Suspense fallback={<ActivityIndicator size="large" />}>
      <SQLiteProvider databaseName={DATABASE_NAME} useSuspense>
        <Provider store={store}>
          <TodoProvider>
            <Stack>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            </Stack>
          </TodoProvider>
        </Provider>
      </SQLiteProvider>
    </Suspense>
  );
}

const styles = StyleSheet.create({
  statusScreen: {
    flex: 1,
    backgroundColor: "#f4f6fb",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 12,
  },
  statusTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1e1e1e",
    textAlign: "center",
  },
  statusText: {
    fontSize: 14,
    color: "#6f7785",
    textAlign: "center",
  },
});
