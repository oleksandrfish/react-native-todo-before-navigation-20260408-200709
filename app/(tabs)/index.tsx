import { useRouter } from "expo-router";
import { Alert, FlatList, Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";
import {
  formatDateTime,
  formatDisplayDate,
  getDeadlineDate,
  useTodos,
} from "@/src/todo-context";

export default function TasksScreen() {
  const router = useRouter();
  const {
    items,
    selectedTodo,
    notificationsError,
    isHydrated,
    completeTodo,
    deleteTodo,
    selectTodo,
  } = useTodos();

  const confirmDelete = (id: number, title: string) => {
    Alert.alert("Delete task?", title, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          void deleteTodo(id);
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>TODO List</Text>
        <Text style={styles.date}>{formatDisplayDate(new Date())}</Text>
        <Text style={styles.helperText}>
          Tap a task to open its details tab. Tasks are saved automatically in
          local SQLite storage through Drizzle ORM.
        </Text>
        {!!notificationsError && (
          <Text style={styles.warningText}>{notificationsError}</Text>
        )}
        {!isHydrated && (
          <Text style={styles.helperText}>Loading saved tasks...</Text>
        )}

        <FlatList
          data={items}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={styles.emptyText}>List is empty. Add your first task.</Text>
          }
          renderItem={({ item }) => {
            const isSelected = selectedTodo?.id === item.id;
            const deadline = getDeadlineDate(item.deadline);

            return (
              <View style={[styles.item, isSelected && styles.itemSelected]}>
                <Pressable
                  style={styles.itemMain}
                  onPress={() => {
                    selectTodo(item.id);
                    router.navigate("/details");
                  }}
                >
                  <View style={[styles.dot, item.completed && styles.dotCompleted]} />
                  <View style={styles.itemContent}>
                    <Text style={styles.itemText}>{item.todo}</Text>
                    <Text style={styles.itemMeta}>
                      {item.priority} | created: {item.createdAt}
                    </Text>
                    <Text style={styles.itemMeta}>
                      deadline: {deadline ? formatDateTime(deadline) : "not set"}
                    </Text>
                    <Text style={styles.itemStatus}>
                      {item.completed ? "Completed" : "Active"}
                    </Text>
                  </View>
                </Pressable>

                <View style={styles.itemActions}>
                  {!item.completed && (
                    <Pressable
                      onPress={() => {
                        void completeTodo(item.id);
                      }}
                      style={styles.completeBtn}
                    >
                      <Text style={styles.completeText}>Complete</Text>
                    </Pressable>
                  )}
                  <Pressable
                    onPress={() => confirmDelete(item.id, item.todo)}
                    style={styles.deleteBtn}
                  >
                    <Text style={styles.deleteText}>Delete</Text>
                  </Pressable>
                </View>
              </View>
            );
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f4f6fb",
    padding: 16,
  },
  card: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 16,
    boxShadow: "0px 4px 8px rgba(0, 0, 0, 0.08)",
    elevation: 3,
  },
  title: {
    fontSize: 30,
    fontWeight: "700",
    color: "#1e1e1e",
    marginBottom: 8,
    textAlign: "center",
  },
  date: {
    fontSize: 16,
    color: "#5f6470",
    marginBottom: 8,
    textAlign: "center",
  },
  helperText: {
    color: "#6f7785",
    fontSize: 13,
    textAlign: "center",
    marginBottom: 12,
  },
  warningText: {
    color: "#c0392b",
    fontSize: 13,
    textAlign: "center",
    marginBottom: 12,
  },
  list: {
    gap: 8,
    paddingBottom: 10,
  },
  emptyText: {
    textAlign: "center",
    color: "#6f7785",
    marginTop: 24,
    fontSize: 14,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 10,
    backgroundColor: "#f5f7fb",
    paddingVertical: 12,
    paddingHorizontal: 10,
    gap: 10,
  },
  itemSelected: {
    borderWidth: 1,
    borderColor: "#2f80ed",
  },
  itemMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  itemContent: {
    flex: 1,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#ff8a00",
    marginRight: 10,
  },
  dotCompleted: {
    backgroundColor: "#27ae60",
  },
  itemText: {
    fontSize: 15,
    color: "#1e1e1e",
    flexShrink: 1,
  },
  itemMeta: {
    fontSize: 12,
    color: "#6f7785",
    textTransform: "capitalize",
    marginTop: 4,
  },
  itemStatus: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: "600",
    color: "#2f80ed",
  },
  itemActions: {
    gap: 8,
  },
  completeBtn: {
    backgroundColor: "#e8f7ee",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  completeText: {
    color: "#1f8f4c",
    fontWeight: "600",
  },
  deleteBtn: {
    backgroundColor: "#fbe8e6",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  deleteText: {
    color: "#c0392b",
    fontWeight: "600",
  },
});
