import { PRIMARY } from "@/constants/theme";
import { useRapportOuvertureSheetStore } from "@/stores/rapport-ouverture-sheet.store";
import {
  RAPPORT_OUVERTURE_STATUTS,
  RAPPORT_OUVERTURE_STATUT_LABELS,
  RapportOuvertureFilters,
  RapportOuvertureStatut,
} from "@/types/rapport-ouverture.types";
import {
  formatRapportDate,
  parseDateInputValue,
  toDateInputValue,
} from "@/utils/rapport-ouverture";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { FontAwesome5 } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

const STATUS_OPTIONS: { id: string; label: string }[] = [
  { id: "", label: "Tous" },
  ...RAPPORT_OUVERTURE_STATUTS.map((s) => ({
    id: s,
    label: RAPPORT_OUVERTURE_STATUT_LABELS[s],
  })),
];

export default function RapportOuvertureFiltersBottomSheetContent() {
  const config = useRapportOuvertureSheetStore((s) => s.filtersConfig);
  const applyFilters = useRapportOuvertureSheetStore((s) => s.applyFilters);
  const resetFilters = useRapportOuvertureSheetStore((s) => s.resetFilters);

  const [statut, setStatut] = useState<string>(config?.initial.statut ?? "");
  const [dateFrom, setDateFrom] = useState<string>(
    config?.initial.dateFrom ?? "",
  );
  const [dateTo, setDateTo] = useState<string>(config?.initial.dateTo ?? "");

  if (!config) return null;

  const pickDate = (mode: "from" | "to") => {
    const currentValue = mode === "from" ? dateFrom : dateTo;
    DateTimePickerAndroid.open({
      value: currentValue ? parseDateInputValue(currentValue) : new Date(),
      mode: "date",
      display: "default",
      onValueChange: (_event, date) => {
        if (!date) return;
        const next = toDateInputValue(date);
        if (mode === "from") {
          setDateFrom(next);
          if (dateTo && next > dateTo) setDateTo(next);
        } else {
          setDateTo(next);
          if (dateFrom && next < dateFrom) setDateFrom(next);
        }
      },
    });
  };

  const handleApply = () => {
    const filters: RapportOuvertureFilters = {};
    if (statut) filters.statut = statut as RapportOuvertureStatut;
    if (dateFrom) filters.dateFrom = dateFrom;
    if (dateTo) filters.dateTo = dateTo;
    applyFilters(filters);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Filtrer les rapports</Text>

      <Text style={styles.sectionLabel}>Statut</Text>
      <View style={styles.chipRow}>
        {STATUS_OPTIONS.map((option) => {
          const selected = statut === option.id;
          return (
            <Pressable
              key={option.label}
              onPress={() => setStatut(option.id)}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text
                style={[
                  styles.chipText,
                  selected && styles.chipTextSelected,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable onPress={() => pickDate("from")} style={styles.row}>
        <View style={styles.rowLabelWrap}>
          <Text style={styles.rowLabel}>Date de visite — Du</Text>
          <Text style={styles.rowValue}>
            {dateFrom ? formatRapportDate(dateFrom) : "Aucune date"}
          </Text>
        </View>
        <FontAwesome5 name="calendar-alt" size={13} color="#98a1b0" solid />
      </Pressable>

      <Pressable onPress={() => pickDate("to")} style={styles.row}>
        <View style={styles.rowLabelWrap}>
          <Text style={styles.rowLabel}>Date de visite — Au</Text>
          <Text style={styles.rowValue}>
            {dateTo ? formatRapportDate(dateTo) : "Aucune date"}
          </Text>
        </View>
        <FontAwesome5 name="calendar-alt" size={13} color="#98a1b0" solid />
      </Pressable>

      <View style={styles.buttonRow}>
        <Pressable onPress={resetFilters} style={styles.resetButton}>
          <Text style={styles.resetText}>Réinitialiser</Text>
        </Pressable>
        <Pressable onPress={handleApply} style={styles.applyButton}>
          <Text style={styles.applyText}>Appliquer</Text>
        </Pressable>
      </View>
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
    marginBottom: 14,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#666",
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#e8e8e8",
    backgroundColor: "#fff",
  },
  chipSelected: {
    borderColor: PRIMARY,
    backgroundColor: PRIMARY + "18",
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#555",
  },
  chipTextSelected: {
    color: PRIMARY,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#eee",
    backgroundColor: "#fff",
    marginBottom: 10,
  },
  rowLabelWrap: {
    flex: 1,
  },
  rowLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#222",
  },
  rowValue: {
    fontSize: 13,
    color: "#888",
    marginTop: 2,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 6,
  },
  resetButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#ddd",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  resetText: {
    color: "#555",
    fontWeight: "700",
  },
  applyButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: PRIMARY,
  },
  applyText: {
    color: "#fff",
    fontWeight: "700",
  },
});
