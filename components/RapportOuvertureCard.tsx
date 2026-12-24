import { PRIMARY, SUCCESS } from "@/constants/theme";
import {
  RAPPORT_OUVERTURE_STATUT_LABELS,
  RapportOuverture,
  isRapportEnvoye,
} from "@/types/rapport-ouverture.types";
import { formatRapportDate } from "@/utils/rapport-ouverture";
import { FontAwesome5 } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

export const RapportOuvertureCard = ({
  item,
  isAdmin,
  onView,
  onOpenActions,
}: {
  item: RapportOuverture;
  isAdmin?: boolean;
  onView: () => void;
  onOpenActions: () => void;
}) => {
  const isSent = isRapportEnvoye(item.statut);
  const creatorLabel = item.createur_nom || `Utilisateur #${item.idCreateur}`;

  return (
    <View style={styles.card}>
      <Pressable style={styles.main} onPress={onView}>
        <View style={styles.headerRow}>
          <View style={styles.iconBubble}>
            <FontAwesome5 name="handshake" size={15} color={PRIMARY} />
          </View>
          <View style={styles.titleWrap}>
            <Text style={styles.title} numberOfLines={1}>
              {item.raison_sociale || `Rapport #${item.id}`}
            </Text>
            <Text style={styles.subtitle} numberOfLines={1}>
              {item.adresse_ville || "Adresse non renseignée"}
            </Text>
          </View>
          <View
            style={[
              styles.badge,
              isSent ? styles.badgeSent : styles.badgeDraft,
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                isSent ? styles.badgeTextSent : styles.badgeTextDraft,
              ]}
            >
              {RAPPORT_OUVERTURE_STATUT_LABELS[item.statut] ?? item.statut}
            </Text>
          </View>
        </View>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <FontAwesome5 name="calendar-alt" size={11} color="#94a3b8" />
            <Text style={styles.metaText}>
              {formatRapportDate(item.date_visite)}
            </Text>
          </View>
          <View style={styles.metaItem}>
            <FontAwesome5 name="user" size={11} color="#94a3b8" />
            <Text style={styles.metaText} numberOfLines={1}>
              {item.visite_par || "—"}
            </Text>
          </View>
          {isAdmin ? (
            <View style={styles.metaItem}>
              <FontAwesome5 name="user-tag" size={11} color="#94a3b8" />
              <Text style={styles.metaText} numberOfLines={1}>
                {creatorLabel}
              </Text>
            </View>
          ) : null}
        </View>
      </Pressable>

      <Pressable
        onPress={onOpenActions}
        hitSlop={8}
        style={styles.actionsButton}
      >
        <FontAwesome5 name="ellipsis-v" size={16} color="#64748b" />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#efefef",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
    flexDirection: "row",
    alignItems: "stretch",
    overflow: "hidden",
  },
  main: {
    flex: 1,
    padding: 14,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconBubble: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: PRIMARY + "18",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  titleWrap: {
    flex: 1,
    paddingRight: 8,
  },
  title: {
    fontWeight: "700",
    fontSize: 15,
    color: "#1a1a2e",
  },
  subtitle: {
    fontSize: 12,
    color: "#777",
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeDraft: {
    backgroundColor: PRIMARY + "18",
  },
  badgeSent: {
    backgroundColor: SUCCESS + "18",
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  badgeTextDraft: {
    color: PRIMARY,
  },
  badgeTextSent: {
    color: SUCCESS,
  },
  metaRow: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#f2f2f2",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    maxWidth: "100%",
  },
  metaText: {
    fontSize: 12,
    color: "#64748b",
  },
  actionsButton: {
    width: 46,
    borderLeftWidth: 1,
    borderLeftColor: "#f2f2f2",
    alignItems: "center",
    justifyContent: "center",
  },
});
