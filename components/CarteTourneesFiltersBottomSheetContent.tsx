import { PRIMARY } from "@/constants/theme";
import { useRvtSheetStore } from "@/stores/rvt-sheet.store";
import { formatDateLabel } from "@/utils/rvt-format";
import { FontAwesome5 } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

export default function CarteTourneesFiltersBottomSheetContent() {
  const config = useRvtSheetStore((s) => s.carteTourneesFiltersConfig);
  const applyFilters = useRvtSheetStore((s) => s.applyCarteTourneesFilters);
  const [search, setSearch] = useState("");

  const filteredRounds = useMemo(() => {
    const rounds = config?.rounds ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return rounds;
    return rounds.filter((round) => {
      const haystack = [round.nom, round.id, round.status]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [config?.rounds, search]);

  if (!config) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Choisir une tournée</Text>

      <View style={styles.searchWrap}>
        <FontAwesome5 name="search" size={12} color="#9aa3b2" />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Rechercher une tournée..."
          placeholderTextColor="#9aa3b2"
          style={styles.searchInput}
          returnKeyType="search"
        />
        {search.length ? (
          <Pressable onPress={() => setSearch("")} hitSlop={8}>
            <FontAwesome5 name="times" size={12} color="#9aa3b2" />
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {filteredRounds.length === 0 ? (
          <Text style={styles.emptyText}>Aucune tournée trouvée.</Text>
        ) : (
          filteredRounds.map((round) => {
            const active =
              config.selectedRoundId !== null &&
              String(round.id) === String(config.selectedRoundId);
            const isOpen = round.status === "open";
            return (
              <Pressable
                key={String(round.id)}
                onPress={() => applyFilters(String(round.id))}
                style={[
                  styles.item,
                  active ? styles.itemBorderActive : styles.itemBorderInactive,
                ]}
              >
                <View style={styles.itemContent}>
                  <Text style={styles.itemLabel} numberOfLines={1}>
                    {round.nom || `Tournée #${round.id}`}
                  </Text>
                  <Text style={styles.itemSubLabel}>
                    {formatDateLabel(round.startedAt)} · {round.visitCount}{" "}
                    visite{round.visitCount > 1 ? "s" : ""}
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusPill,
                    isOpen ? styles.statusOpen : styles.statusClosed,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      isOpen ? styles.statusTextOpen : styles.statusTextClosed,
                    ]}
                  >
                    {isOpen ? "En cours" : "Clôturée"}
                  </Text>
                </View>
                {active ? (
                  <FontAwesome5
                    name="check-circle"
                    size={16}
                    color={PRIMARY}
                    solid
                  />
                ) : null}
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1a1a2e",
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f4f6f8",
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 36,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: "#11181C",
    paddingVertical: 0,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 12,
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    color: "#888",
    textAlign: "center",
    paddingVertical: 20,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    backgroundColor: "#fff",
  },
  itemBorderActive: {
    borderColor: PRIMARY,
  },
  itemBorderInactive: {
    borderColor: "#eee",
  },
  itemContent: {
    flex: 1,
  },
  itemLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#222",
  },
  itemSubLabel: {
    fontSize: 11,
    color: "#888",
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 10,
  },
  statusOpen: {
    backgroundColor: "#f59e0b18",
  },
  statusClosed: {
    backgroundColor: "#64748b18",
  },
  statusText: {
    fontSize: 10,
    fontWeight: "700",
  },
  statusTextOpen: {
    color: "#f59e0b",
  },
  statusTextClosed: {
    color: "#64748b",
  },
});
