import { PRIMARY } from "@/constants/theme";
import {
  CarteClientsStatusFilter,
  CarteClientsTypeFilter,
  useRvtSheetStore,
} from "@/stores/rvt-sheet.store";
import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import { FontAwesome5 } from "@expo/vector-icons";
import { useCallback, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

const TYPE_OPTIONS: { value: CarteClientsTypeFilter; label: string }[] = [
  { value: "all", label: "Tous" },
  { value: "client", label: "Clients" },
  { value: "prospect", label: "Prospects" },
];

const STATUS_OPTIONS: {
  value: CarteClientsStatusFilter;
  label: string;
}[] = [
  { value: "all", label: "Tous" },
  { value: "located", label: "Localisés" },
  { value: "pending", label: "À localiser" },
  { value: "stale", label: "Obsolètes" },
  { value: "not_found", label: "Introuvables" },
];

const pad = (n: number) => String(n).padStart(2, "0");

const toDateInput = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const defaultDateRange = () => {
  const to = new Date();
  const from = new Date(to.getTime() - 29 * 24 * 60 * 60 * 1000);
  return { from: toDateInput(from), to: toDateInput(to) };
};

const formatDateFr = (iso: string) => {
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

export default function CarteClientsFiltersBottomSheetContent() {
  const config = useRvtSheetStore((s) => s.carteClientsFiltersConfig);
  const applyFilters = useRvtSheetStore((s) => s.applyCarteClientsFilters);
  const resetFilters = useRvtSheetStore((s) => s.resetCarteClientsFilters);

  const [type, setType] = useState<CarteClientsTypeFilter>(
    config?.initialType ?? "all",
  );
  const [status, setStatus] = useState<CarteClientsStatusFilter>(
    config?.initialStatus ?? "all",
  );
  const [showVisits, setShowVisits] = useState(
    config?.initialShowVisits ?? false,
  );
  const [fromDate, setFromDate] = useState(
    config?.initialFrom ?? defaultDateRange().from,
  );
  const [toDate, setToDate] = useState(
    config?.initialTo ?? defaultDateRange().to,
  );
  const [iosPicker, setIosPicker] = useState<{
    field: "from" | "to";
    value: Date;
  } | null>(null);

  const apply = useCallback(
    (next: {
      type?: CarteClientsTypeFilter;
      status?: CarteClientsStatusFilter;
      showVisits?: boolean;
      from?: string;
      to?: string;
    }) => {
      const nextValues = {
        type: next.type ?? type,
        status: next.status ?? status,
        showVisits: next.showVisits ?? showVisits,
        from: next.from ?? fromDate,
        to: next.to ?? toDate,
      };
      applyFilters(nextValues);
    },
    [applyFilters, fromDate, showVisits, status, toDate, type],
  );

  const pickDate = useCallback(
    (field: "from" | "to") => {
      const current = new Date(
        `${field === "from" ? fromDate : toDate}T00:00:00`,
      );

      const applyDate = (date: Date) => {
        const iso = toDateInput(date);
        if (field === "from") {
          setFromDate(iso);
          if (iso > toDate) {
            setToDate(iso);
            apply({ from: iso, to: iso });
          } else {
            apply({ from: iso });
          }
        } else {
          setToDate(iso);
          if (iso < fromDate) {
            setFromDate(iso);
            apply({ from: iso, to: iso });
          } else {
            apply({ to: iso });
          }
        }
      };

      if (Platform.OS === "android") {
        DateTimePickerAndroid.open({
          value: current,
          mode: "date",
          display: "default",
          onChange: (_event, date) => {
            if (date) applyDate(date);
          },
        });
      } else {
        setIosPicker({ field, value: current });
      }
    },
    [apply, fromDate, toDate],
  );

  const handleReset = () => {
    const range = defaultDateRange();
    setType("all");
    setStatus("all");
    setShowVisits(false);
    setFromDate(range.from);
    setToDate(range.to);
    resetFilters();
  };

  if (!config) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Filtrer la carte clients</Text>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Type</Text>
        <View style={styles.optionsRow}>
          {TYPE_OPTIONS.map((option) => {
            const active = type === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => {
                  setType(option.value);
                  apply({ type: option.value });
                }}
                style={[styles.option, active && styles.optionActive]}
              >
                <Text
                  style={[
                    styles.optionText,
                    active && styles.optionTextActive,
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Statut</Text>
        <View style={styles.optionsRow}>
          {STATUS_OPTIONS.map((option) => {
            const active = status === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => {
                  setStatus(option.value);
                  apply({ status: option.value });
                }}
                style={[styles.option, active && styles.optionActive]}
              >
                <Text
                  style={[
                    styles.optionText,
                    active && styles.optionTextActive,
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Pressable
        onPress={() => {
          const next = !showVisits;
          setShowVisits(next);
          apply({ showVisits: next });
        }}
        style={styles.row}
      >
        <View style={styles.rowLabelWrap}>
          <Text style={styles.rowLabel}>Visites (période)</Text>
          <Text style={styles.rowValue}>
            {showVisits ? "Affichées sur la carte" : "Masquées"}
          </Text>
        </View>
        <FontAwesome5
          name={showVisits ? "check-square" : "square"}
          size={16}
          color={showVisits ? PRIMARY : "#98a1b0"}
          solid
        />
      </Pressable>

      <Pressable onPress={() => pickDate("from")} style={styles.row}>
        <View style={styles.rowLabelWrap}>
          <Text style={styles.rowLabel}>Du</Text>
          <Text style={styles.rowValue}>{formatDateFr(fromDate)}</Text>
        </View>
        <FontAwesome5 name="calendar-alt" size={13} color="#98a1b0" solid />
      </Pressable>

      <Pressable onPress={() => pickDate("to")} style={styles.row}>
        <View style={styles.rowLabelWrap}>
          <Text style={styles.rowLabel}>Au</Text>
          <Text style={styles.rowValue}>{formatDateFr(toDate)}</Text>
        </View>
        <FontAwesome5 name="calendar-alt" size={13} color="#98a1b0" solid />
      </Pressable>

      <Pressable onPress={handleReset} style={styles.resetRow}>
        <Text style={styles.resetText}>Réinitialiser les filtres</Text>
      </Pressable>

      <Modal
        transparent
        visible={Boolean(iosPicker)}
        animationType="slide"
        onRequestClose={() => setIosPicker(null)}
      >
        <Pressable
          style={styles.pickerBackdrop}
          onPress={() => setIosPicker(null)}
        >
          <View style={styles.pickerCard}>
            <Text style={styles.pickerTitle}>
              {iosPicker?.field === "from" ? "Date de début" : "Date de fin"}
            </Text>
            {iosPicker ? (
              <DateTimePicker
                value={iosPicker.value}
                mode="date"
                display="spinner"
                onChange={(_event, date) => {
                  if (!date) return;
                  const iso = toDateInput(date);
                  if (iosPicker.field === "from") {
                    setFromDate(iso);
                    if (iso > toDate) {
                      setToDate(iso);
                      apply({ from: iso, to: iso });
                    } else {
                      apply({ from: iso });
                    }
                  } else {
                    setToDate(iso);
                    if (iso < fromDate) {
                      setFromDate(iso);
                      apply({ from: iso, to: iso });
                    } else {
                      apply({ to: iso });
                    }
                  }
                  setIosPicker(null);
                }}
              />
            ) : null}
            <Pressable
              onPress={() => setIosPicker(null)}
              style={styles.pickerClose}
            >
              <Text style={styles.pickerCloseText}>Fermer</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1a1a2e",
    marginBottom: 4,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#222",
  },
  optionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  option: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: "#f1f3f6",
  },
  optionActive: {
    backgroundColor: PRIMARY,
  },
  optionText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#5b6575",
  },
  optionTextActive: {
    color: "#fff",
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
  resetRow: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#eee",
    backgroundColor: "#fff",
    marginTop: 2,
  },
  resetText: {
    fontWeight: "600",
    color: "#222",
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "flex-end",
  },
  pickerCard: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
    gap: 10,
  },
  pickerTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#11181C",
  },
  pickerClose: {
    alignSelf: "flex-end",
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  pickerCloseText: {
    color: PRIMARY,
    fontWeight: "700",
    fontSize: 13,
  },
});
