import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { priorities, useTodos } from "@/src/todo-context";

export default function CreateScreen() {
  const router = useRouter();
  const { addTodo, notificationsError, isHydrated } = useTodos();
  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState("");
  const [priority, setPriority] = useState<(typeof priorities)[number]>("medium");
  const [error, setError] = useState("");

  const handleCreate = async () => {
    setError("");

    const result = await addTodo({
      title,
      deadline,
      priority,
    });

    if (!result.success) {
      setError(result.error);
      return;
    }

    setTitle("");
    setDeadline("");
    setPriority("medium");
    router.navigate("/details");
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
          <Text style={styles.title}>Create Task</Text>
          <Text style={styles.subtitle}>
            Fill in the form and the new task will appear in the shared todo list.
          </Text>

          <View style={styles.form}>
            <TextInput
              placeholder="Task name"
              value={title}
              onChangeText={setTitle}
              style={styles.input}
            />
            <TextInput
              placeholder="Deadline (e.g. 20.03.2026 18:30)"
              value={deadline}
              onChangeText={setDeadline}
              style={styles.input}
            />

            <View style={styles.priorityRow}>
              {priorities.map((item) => (
                <Text
                  key={item}
                  onPress={() => setPriority(item)}
                  style={[
                    styles.priorityBtn,
                    priority === item && styles.priorityBtnActive,
                  ]}
                >
                  {item}
                </Text>
              ))}
            </View>

            <Text style={styles.helperText}>
              Created date and time are added automatically. Enter only the
              deadline in format DD.MM.YYYY HH:MM
            </Text>
            <Text style={styles.helperText}>
              All tasks are saved automatically in local SQLite storage through
              Drizzle ORM.
            </Text>

            {!!notificationsError && (
              <Text style={styles.warningText}>{notificationsError}</Text>
            )}
            {!!error && <Text style={styles.errorText}>{error}</Text>}

            <Pressable
              onPress={() => void handleCreate()}
              style={[styles.addBtn, !isHydrated && styles.addBtnDisabled]}
              disabled={!isHydrated}
            >
              <Text style={styles.addBtnText}>Create Task</Text>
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
    marginBottom: 8,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 15,
    color: "#5f6470",
    textAlign: "center",
    marginBottom: 18,
  },
  form: {
    gap: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: "#d7dce5",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    backgroundColor: "#fafbfe",
  },
  priorityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  priorityBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: "#eef2f8",
    color: "#2e3a4d",
    textTransform: "capitalize",
  },
  priorityBtnActive: {
    backgroundColor: "#2f80ed",
    color: "#fff",
  },
  helperText: {
    color: "#6f7785",
    fontSize: 12,
  },
  warningText: {
    color: "#c0392b",
    fontSize: 13,
  },
  errorText: {
    color: "#c0392b",
    fontSize: 13,
    fontWeight: "600",
  },
  addBtn: {
    marginTop: 4,
    borderRadius: 10,
    backgroundColor: "#27ae60",
    paddingVertical: 12,
    alignItems: "center",
  },
  addBtnDisabled: {
    opacity: 0.6,
  },
  addBtnText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 15,
  },
});
