import { Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { formatDateTime, getDeadlineDate, useTodos } from "@/src/todo-context";

export default function DetailsScreen() {
  const { items, selectedTodo, completeTodo, deleteTodo, isHydrated } =
    useTodos();

  if (!isHydrated) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>Task Details</Text>
          <Text style={styles.emptyText}>Loading saved tasks...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const confirmDelete = () => {
    if (!selectedTodo) {
      return;
    }

    Alert.alert("Delete task?", selectedTodo.todo, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          void deleteTodo(selectedTodo.id);
        },
      },
    ]);
  };

  if (!selectedTodo) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>Task Details</Text>
          <Text style={styles.emptyText}>
            {items.length
              ? "Select a task from the Tasks tab."
              : "No tasks yet. Create one in the Create tab."}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const deadline = getDeadlineDate(selectedTodo.deadline);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
          <Text style={styles.title}>Task Details</Text>

          <View style={styles.section}>
            <Text style={styles.label}>Task</Text>
            <Text style={styles.valueTitle}>{selectedTodo.todo}</Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>Priority</Text>
            <Text style={styles.value}>{selectedTodo.priority}</Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>Status</Text>
            <Text
              style={[
                styles.value,
                selectedTodo.completed ? styles.completed : styles.active,
              ]}
            >
              {selectedTodo.completed ? "Completed" : "Active"}
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>Created At</Text>
            <Text style={styles.value}>{selectedTodo.createdAt}</Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>Deadline</Text>
            <Text style={styles.value}>
              {deadline ? formatDateTime(deadline) : "No deadline"}
            </Text>
          </View>

          <View style={styles.actions}>
            {!selectedTodo.completed && (
              <Pressable
                onPress={() => {
                  void completeTodo(selectedTodo.id);
                }}
                style={styles.completeBtn}
              >
                <Text style={styles.completeText}>Complete</Text>
              </Pressable>
            )}
            <Pressable onPress={confirmDelete} style={styles.deleteBtn}>
              <Text style={styles.deleteText}>Delete</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f4f6fb",
  },
  scrollContent: {
    padding: 16,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 20,
    boxShadow: "0px 4px 8px rgba(0, 0, 0, 0.08)",
    elevation: 3,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#1e1e1e",
    marginBottom: 18,
    textAlign: "center",
  },
  emptyText: {
    fontSize: 16,
    color: "#6f7785",
    textAlign: "center",
  },
  section: {
    marginBottom: 14,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#e8edf5",
  },
  label: {
    fontSize: 12,
    color: "#6f7785",
    textTransform: "uppercase",
    marginBottom: 6,
  },
  valueTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#1e1e1e",
  },
  value: {
    fontSize: 16,
    color: "#2e3a4d",
    textTransform: "capitalize",
  },
  active: {
    color: "#2f80ed",
    fontWeight: "600",
  },
  completed: {
    color: "#1f8f4c",
    fontWeight: "600",
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  completeBtn: {
    flex: 1,
    backgroundColor: "#e8f7ee",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  completeText: {
    color: "#1f8f4c",
    fontWeight: "700",
  },
  deleteBtn: {
    flex: 1,
    backgroundColor: "#fbe8e6",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  deleteText: {
    color: "#c0392b",
    fontWeight: "700",
  },
});
