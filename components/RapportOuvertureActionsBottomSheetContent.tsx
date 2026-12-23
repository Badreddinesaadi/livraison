import { PRIMARY } from "@/constants/theme";
import { useRapportOuvertureSheetStore } from "@/stores/rapport-ouverture-sheet.store";
import { FontAwesome5 } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

const DANGER = "#ff4d4f";

export default function RapportOuvertureActionsBottomSheetContent() {
  const config = useRapportOuvertureSheetStore((s) => s.actionsConfig);
  const closeSheet = useRapportOuvertureSheetStore((s) => s.closeSheet);

  if (!config) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{config.title ?? "Actions"}</Text>
      {config.subtitle ? (
        <Text style={styles.subtitle} numberOfLines={2}>
          {config.subtitle}
        </Text>
      ) : null}

      {config.actions.map((action) => (
        <Pressable
          key={action.id}
          onPress={() => {
            closeSheet();
            action.onPress();
          }}
          style={[styles.item, action.danger && styles.itemDanger]}
        >
          <FontAwesome5
            name={(action.icon ?? "chevron-right") as any}
            size={14}
            color={action.danger ? DANGER : PRIMARY}
          />
          <Text style={[styles.itemLabel, action.danger && styles.itemDangerText]}>
            {action.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1a1a2e",
  },
  subtitle: {
    fontSize: 13,
    color: "#777",
    marginTop: 4,
    marginBottom: 14,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#eee",
    backgroundColor: "#fff",
    marginTop: 10,
  },
  itemDanger: {
    borderColor: "#fecaca",
  },
  itemLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#222",
  },
  itemDangerText: {
    color: DANGER,
  },
});
