import {
  deleteRapportOuverture,
  envoyerRapportOuverture,
  getRapportOuvertureById,
} from "@/api/rapport-ouverture.api";
import { SectionCard } from "@/components/RvtFormFields";
import {
  hasRapportOuverturePermission,
  isRapportOuvertureAdmin,
} from "@/constants/permissions";
import { PRIMARY, SUCCESS } from "@/constants/theme";
import { useSession } from "@/stores/auth.store";
import { useRapportOuvertureStore } from "@/stores/rapport-ouverture.store";
import {
  RapportOuvertureActionItem,
  useRapportOuvertureSheetStore,
} from "@/stores/rapport-ouverture-sheet.store";
import {
  RAPPORT_OUVERTURE_STATUT_LABELS,
  RapportOuverture,
  isRapportBrouillon,
  isRapportEnvoye,
} from "@/types/rapport-ouverture.types";
import { formatRapportDate } from "@/utils/rapport-ouverture";
import { FontAwesome5 } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Toast from "react-native-toast-message";

const CREATE_ROUTE =
  "/(app)/(drawer)/(stack)/ouverture-client/create/visite";

const text = (value: string | number | null | undefined) =>
  value === null || value === undefined || value === "" ? "—" : String(value);

const Row = ({
  label,
  value,
}: {
  label: string;
  value: string | number | null | undefined;
}) => (
  <View style={styles.row}>
    <Text style={styles.rowLabel}>{label}</Text>
    <Text style={styles.rowValue}>{text(value)}</Text>
  </View>
);

export default function RapportOuvertureDetailsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useSession();
  const { rapportId } = useLocalSearchParams<{ rapportId: string }>();
  const formStore = useRapportOuvertureStore();

  const isAdmin = isRapportOuvertureAdmin(user);
  const canList =
    hasRapportOuverturePermission(user, "LIST") || isAdmin;
  const canUpdate = hasRapportOuverturePermission(user, "UPDATE");
  const canDeletePerm = hasRapportOuverturePermission(user, "DELETE");

  const openActionsSheet = useRapportOuvertureSheetStore((s) => s.openActions);
  const openDeleteConfirm = useRapportOuvertureSheetStore(
    (s) => s.openDeleteConfirm,
  );
  const finishDelete = useRapportOuvertureSheetStore((s) => s.finishDelete);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["rapports-ouverture", "details", rapportId],
    queryFn: () => getRapportOuvertureById({ id: String(rapportId) }),
    enabled: canList && Boolean(rapportId),
  });

  const report: RapportOuverture | null = data ?? null;
  const isOwner =
    report != null && Number(report.idCreateur) === Number(user?.user_id);
  const isDraft = report ? isRapportBrouillon(report.statut) : false;
  const canEdit = canUpdate && isOwner && isDraft;
  const canSend = isOwner && isDraft;
  const canDelete =
    isDraft && (isAdmin || (canDeletePerm && isOwner));

  const { mutate: deleteMutate } = useMutation({
    mutationFn: deleteRapportOuverture,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rapports-ouverture"] });
      Toast.show({
        type: "success",
        text1: "Rapport supprimé",
        text2: "Le rapport a été supprimé avec succès.",
      });
      router.back();
    },
    onError: (error: any) => {
      Toast.show({
        type: "error",
        text1: "Suppression impossible",
        text2: error?.message || "Impossible de supprimer ce rapport.",
      });
    },
    onSettled: finishDelete,
  });

  const { mutate: sendMutate } = useMutation({
    mutationFn: envoyerRapportOuverture,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rapports-ouverture"] });
      Toast.show({
        type: "success",
        text1: "Rapport envoyé",
        text2: "Le rapport a été envoyé et verrouillé.",
      });
    },
    onError: (error: any) => {
      Toast.show({
        type: "error",
        text1: "Envoi impossible",
        text2: error?.message || "Impossible d'envoyer ce rapport.",
      });
    },
  });

  const handleOpenActions = () => {
    if (!report) return;
    if (!isRapportBrouillon(report.statut)) {
      Toast.show({
        type: "info",
        text1: "Rapport verrouillé",
        text2: "Ce rapport a été envoyé et ne peut plus être modifié.",
      });
      return;
    }
    const actions: RapportOuvertureActionItem[] = [];
    if (canEdit) {
      actions.push({
        id: "edit",
        label: "Modifier",
        icon: "pen",
        onPress: () => {
          formStore.hydrateFromReport(report);
          router.navigate(CREATE_ROUTE as any);
        },
      });
    }
    if (canSend) {
      actions.push({
        id: "send",
        label: "Envoyer",
        icon: "paper-plane",
        onPress: () =>
          Alert.alert(
            "Envoyer le rapport",
            `Le rapport « ${report.raison_sociale || `#${report.id}`} » sera verrouillé et ne pourra plus être modifié. Continuer ?`,
            [
              { text: "Annuler", style: "cancel" },
              {
                text: "Envoyer",
                onPress: () => sendMutate({ id: String(report.id) }),
              },
            ],
          ),
      });
    }
    if (canDelete) {
      actions.push({
        id: "delete",
        label: "Supprimer",
        icon: "trash",
        danger: true,
        onPress: () =>
          openDeleteConfirm({
            rapportId: report.id,
            label: report.raison_sociale || `#${report.id}`,
            onConfirm: (id) => deleteMutate({ id: String(id) }),
          }),
      });
    }

    if (actions.length === 0) {
      Toast.show({
        type: "info",
        text1: "Aucune action disponible",
        text2: "Ce rapport est verrouillé.",
      });
      return;
    }

    openActionsSheet({
      title: "Actions",
      subtitle: report.raison_sociale || `Rapport #${report.id}`,
      actions,
    });
  };

  if (!canList) {
    return (
      <View style={styles.centered}>
        <FontAwesome5 name="lock" size={34} color="#bbb" />
        <Text style={styles.centeredText}>
          Vous n'avez pas la permission de consulter ce rapport.
        </Text>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <FontAwesome5 name="spinner" size={30} color={PRIMARY} />
      </View>
    );
  }

  if (isError || !report) {
    return (
      <View style={styles.centered}>
        <FontAwesome5 name="exclamation-triangle" size={34} color="#bbb" />
        <Text style={styles.centeredText}>Rapport introuvable.</Text>
      </View>
    );
  }

  const fournisseurs = (report.lignes ?? [])
    .filter((l) => l.type === "fournisseur")
    .sort((a, b) => a.rang - b.rang);
  const machines = (report.lignes ?? [])
    .filter((l) => l.type === "machine")
    .sort((a, b) => a.rang - b.rang);
  const isSent = isRapportEnvoye(report.statut);
  const hasActions = canEdit || canSend || canDelete;

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.flex}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.summaryCard}>
          <View style={styles.summaryTop}>
            <View style={styles.summaryTitleWrap}>
              <Text style={styles.summaryTitle}>
                {report.raison_sociale || `Rapport #${report.id}`}
              </Text>
              <Text style={styles.summarySubtitle}>
                {report.adresse_ville || "Adresse non renseignée"}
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
                {RAPPORT_OUVERTURE_STATUT_LABELS[report.statut] ??
                  report.statut}
              </Text>
            </View>
          </View>
          <Row label="Date de visite" value={formatRapportDate(report.date_visite)} />
          <Row label="Visite effectuée par" value={report.visite_par} />
          <Row label="Créé par" value={report.createur_nom || `#${report.idCreateur}`} />
          <Row label="Date de création" value={formatRapportDate(report.dateCreation)} />
          {report.dateEnvoi ? (
            <Row label="Date d'envoi" value={formatRapportDate(report.dateEnvoi)} />
          ) : null}
        </View>

        <SectionCard title="1. Visite et client" icon="store">
          <Row label="Raison sociale" value={report.raison_sociale} />
          <Row label="Adresse et ville" value={report.adresse_ville} />
          <Row label="Gérant" value={report.gerant} />
          <Row label="Téléphone du gérant" value={report.gerant_tel} />
          <Row label="Personne rencontrée" value={report.personne_rencontree} />
          <Row label="Fonction" value={report.personne_fonction} />
          <Row label="Date de la visite" value={formatRapportDate(report.date_visite)} />
          <Row label="Visite effectuée par" value={report.visite_par} />
          <Row label="Origine du contact" value={report.origine} />
        </SectionCard>

        <SectionCard title="2. Local, dépôt et moyens" icon="warehouse">
          <Row label="Occupation du local" value={report.occupation} />
          {report.occupation === "Locataire" ? (
            <Row
              label="Depuis (années)"
              value={report.occupation_depuis}
            />
          ) : null}
          <Row label="Emplacement" value={report.emplacement} />
          <Row label="Surface magasin (m²)" value={report.surface_magasin} />
          <Row label="Surface dépôt (m²)" value={report.surface_depot} />
          <Row label="Effectif" value={report.effectif} />
          <Row label="Accès camions" value={report.acces_camions} />
          <Row label="Capacité de stockage" value={report.capacite_stockage} />
          <Row label="Rangement du dépôt" value={report.rangement} />
          <Row label="Sécurité du dépôt" value={report.securite} />
          <Row label="Moyens de déchargement" value={report.moyens_dechargement} />
          <Row label="Autres points" value={report.autres_points} />
        </SectionCard>

        <SectionCard title="3. Activité et clientèle" icon="chart-bar">
          <Row label="Nature de l'activité" value={report.nature_activite} />
          {report.nature_activite === "Autre" ? (
            <Row label="Précision activité" value={report.nature_autre} />
          ) : null}
          <Row label="Type de clientèle" value={report.type_clientele} />
          {report.type_clientele === "Autre" ? (
            <Row label="Précision clientèle" value={report.clientele_autre} />
          ) : null}
          <Row label="Zone de vente" value={report.zone_vente} />
          <Row label="Niveau du stock" value={report.niveau_stock} />
          <Row label="Rotation du stock" value={report.rotation_stock} />
          <Row label="Chantiers en cours" value={report.chantiers} />
          <Row label="Délai accordé aux clients (jours)" value={report.delai_clients} />
          <Row label="Machines" value={report.machines} />
          {report.machines === "Oui" ? (
            <>
              <Row label="Nombre total de machines" value={report.machines_total} />
              {machines.map((machine, index) => (
                <Row
                  key={machine.id ?? `m-${index}`}
                  label={`Machine ${index + 1}`}
                  value={`${text(machine.c1)} — ${text(machine.c2)}`}
                />
              ))}
            </>
          ) : null}
        </SectionCard>

        <SectionCard title="4. Gérant et gestion" icon="user-tie">
          <Row
            label="Expérience du gérant (ans)"
            value={report.experience_gerant}
          />
          <Row label="Présence sur place" value={report.presence_gerant} />
          <Row label="Implication" value={report.implication} />
          <Row label="Personne qui commande" value={report.pers_commandes} />
          <Row label="Personne qui règle les factures" value={report.pers_factures} />
          <Row label="Autres sociétés" value={report.autres_societes} />
          <Row label="Fait partie d'un groupe" value={report.groupe} />
          {report.groupe === "Oui" ? (
            <Row label="Nom du groupe" value={report.groupe_nom} />
          ) : null}
        </SectionCard>

        <SectionCard title="5. Fournisseurs actuels" icon="truck">
          {fournisseurs.length === 0 ? (
            <Text style={styles.emptyText}>Aucun fournisseur renseigné.</Text>
          ) : (
            fournisseurs.map((f, index) => (
              <View key={f.id ?? `f-${index}`} style={styles.lineCard}>
                <Text style={styles.lineTitle}>
                  Fournisseur {index + 1} : {text(f.c1)}
                </Text>
                <Row label="Ancienneté" value={f.c2} />
                <Row label="Délai accordé" value={f.c3} />
                <Row label="Plafond (DH)" value={f.c4} />
                <Row label="Mode de règlement" value={f.c5} />
              </View>
            ))
          )}
          <Row label="Raison du changement" value={report.raison_fournisseur} />
        </SectionCard>

        <SectionCard title="6. Besoin et potentiel" icon="chart-line">
          <Row label="Produits demandés" value={report.produits_demandes} />
          <Row label="Volume mensuel prévu" value={report.volume_mensuel} />
          <Row label="Volume réel par commande" value={report.volume_commande} />
          <Row label="Première commande — Produits" value={report.premiere_cmd_produits} />
          <Row label="Première commande — Montant (DH)" value={report.premiere_cmd_montant} />
          <Row label="CA annuel possible (DH)" value={report.ca_annuel} />
          <Row label="Livraison" value={report.livraison} />
        </SectionCard>

        <SectionCard title="7. Conditions de paiement" icon="money-check-alt">
          <Row label="Mode de paiement souhaité" value={report.mode_paiement} />
          <Row label="Délai de paiement (jours)" value={report.delai_paiement} />
          <Row label="Plafond demandé (DH)" value={report.plafond_demande} />
          <Row label="Banque 1" value={report.banque1} />
          <Row label="Banque 2" value={report.banque2} />
          <Row label="Banque 3" value={report.banque3} />
          <Row label="Garantie proposée" value={report.garantie} />
          {report.garantie === "Oui" ? (
            <Row label="Détail garantie" value={report.garantie_detail} />
          ) : null}
          <Row label="Comptant accepté" value={report.comptant} />
        </SectionCard>

        {hasActions ? (
          <Pressable onPress={handleOpenActions} style={styles.actionsButton}>
            <FontAwesome5 name="ellipsis-h" size={14} color="#fff" />
            <Text style={styles.actionsButtonText}>Actions</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  screen: {
    flex: 1,
    paddingHorizontal: 14,
    backgroundColor: "#f7f8fa",
    paddingTop: 6,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    backgroundColor: "#f7f8fa",
  },
  centeredText: {
    marginTop: 12,
    color: "#666",
    fontSize: 14,
    textAlign: "center",
  },
  summaryCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#efefef",
    padding: 14,
    marginBottom: 12,
  },
  summaryTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 10,
  },
  summaryTitleWrap: {
    flex: 1,
    paddingRight: 8,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1a1a2e",
  },
  summarySubtitle: {
    fontSize: 13,
    color: "#777",
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 10,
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
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 6,
  },
  rowLabel: {
    fontSize: 13,
    color: "#888",
    width: 130,
    paddingRight: 8,
  },
  rowValue: {
    fontSize: 13,
    color: "#222",
    flex: 1,
    flexWrap: "wrap",
  },
  emptyText: {
    fontSize: 13,
    color: "#888",
    fontStyle: "italic",
    marginBottom: 8,
  },
  lineCard: {
    borderWidth: 1,
    borderColor: "#f0f0f0",
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    backgroundColor: "#fafbfc",
  },
  lineTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#333",
    marginBottom: 6,
  },
  actionsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: PRIMARY,
    marginTop: 4,
  },
  actionsButtonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
});
