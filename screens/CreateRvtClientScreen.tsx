import { ListClients } from "@/api/users.api";
import { ListVilles } from "@/api/villes.api";
import {
  RvtChipRow,
  RvtFooterButton,
  RvtSelectorField,
  RvtTextInput,
  SectionCard,
} from "@/components/RvtFormFields";
import { hasRapportVisitePermission } from "@/constants/permissions";
import { PRIMARY } from "@/constants/theme";
import { useReferenceData } from "@/hooks/use-reference-data";
import { useScrollToBottom } from "@/hooks/use-scroll-to-bottom";
import { useSession } from "@/stores/auth.store";
import { useCreateVisitStore } from "@/stores/create-visit.store";
import { useRvtSheetStore } from "@/stores/rvt-sheet.store";
import { ActivityLevel, Civilite, ContactRole } from "@/types/rvt.types";
import { Client } from "@/types/user.types";
import { validateNewClientDraft } from "@/utils/rvt-client";
import { FontAwesome5 } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Toast from "react-native-toast-message";

export default function CreateRvtClientScreen() {
  const router = useRouter();
  const { user } = useSession();
  const canCreate = hasRapportVisitePermission(user, "CREATE");

  const store = useCreateVisitStore();
  const openSelect = useRvtSheetStore((s) => s.openSelect);
  const { data: refData } = useReferenceData();
  const { hasReachedBottom, onScroll, onContentLayout, onViewportLayout } =
    useScrollToBottom();

  const { data: clients, isLoading: isLoadingClients } = useQuery({
    queryKey: ["clients", "full-list"],
    queryFn: () => ListClients(),
  });

  const { data: villes, isLoading: isLoadingVilles } = useQuery({
    queryKey: ["villes", "full-list"],
    queryFn: ListVilles,
    enabled: store.clientMode === "new",
  });

  useEffect(() => {
    if (!store.startedAt && store.type === "create") {
      store.setLocation(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectClient = () => {
    if (!clients?.length) {
      Toast.show({
        type: "error",
        text1: "Aucun client",
        text2: "La liste des clients est indisponible.",
      });
      return;
    }
    openSelect({
      title: "Sélectionner un client",
      options: clients.map((c) => ({
        id: String(c.id),
        label: c.societe || "Client sans nom",
        subLabel: [c.ville, c.telephone].filter(Boolean).join(" · "),
      })),
      selectedId: store.client ? String(store.client.id) : undefined,
      enableSearch: true,
      searchPlaceholder: "Rechercher par nom, ville...",
      onSelect: (id) => {
        const match = clients.find((c) => String(c.id) === id);
        if (match) store.setClient(match);
      },
    });
  };

  const handleSelectVille = () => {
    if (!villes?.length) {
      Toast.show({
        type: "error",
        text1: "Aucune ville",
        text2: "La liste des villes est indisponible.",
      });
      return;
    }
    openSelect({
      title: "Sélectionner une ville",
      options: villes.map((v) => ({ id: String(v.id), label: v.designation })),
      selectedId:
        store.newClient.villeId != null
          ? String(store.newClient.villeId)
          : undefined,
      enableSearch: true,
      searchPlaceholder: "Rechercher une ville...",
      onSelect: (id) => {
        const match = villes.find((v) => String(v.id) === id);
        if (match) {
          store.updateNewClient({
            villeId: match.id,
            ville: match.designation,
          });
        }
      },
    });
  };

  const handleSelectContactRole = () => {
    const roles = refData?.contactRoles ?? [];
    if (!roles.length) {
      Toast.show({
        type: "error",
        text1: "Aucune option",
        text2: "La liste des rôles de contact est indisponible.",
      });
      return;
    }
    openSelect({
      title: "Contact rencontré",
      options: roles.map((role) => ({ id: role, label: role })),
      selectedId: store.contactRole ?? undefined,
      onSelect: (id) => store.setContactRole(id as ContactRole),
    });
  };

  const handleNext = () => {
    if (store.clientMode === "new") {
      const error = validateNewClientDraft(store.newClient);
      if (error) {
        Toast.show({
          type: "error",
          text1: "Nouveau client incomplet",
          text2: error,
        });
        return;
      }
    } else if (!store.client) {
      Toast.show({
        type: "error",
        text1: "Client requis",
        text2: "Sélectionnez un client avant de continuer.",
      });
      return;
    }
    router.navigate("/rvt/create/profil");
  };

  if (!canCreate) {
    return (
      <View style={styles.lockScreen}>
        <FontAwesome5 name="lock" size={34} color="#bbb" />
        <Text style={styles.lockText}>
          {"Vous n'avez pas la permission de créer un rapport de visite."}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          style={styles.flex}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onScroll={onScroll}
          scrollEventThrottle={16}
          onLayout={onViewportLayout}
        >
          <View style={styles.scrollContent} onLayout={onContentLayout}>
            <SectionCard title="Client" icon="building">
              <RvtChipRow
                label="Client"
                options={["Client existant", "Nouveau client"]}
                selected={
                  store.clientMode === "new"
                    ? "Nouveau client"
                    : "Client existant"
                }
                onSelect={(value) => {
                  if (value === "Nouveau client") store.setClientMode("new");
                  else if (value === "Client existant")
                    store.setClientMode("existing");
                }}
                required
              />

              {store.clientMode === "existing" ? (
                <>
                  <RvtSelectorField
                    label="Client visité"
                    value={store.client?.societe || undefined}
                    placeholder={
                      isLoadingClients
                        ? "Chargement des clients..."
                        : "Rechercher un client"
                    }
                    onPress={handleSelectClient}
                    required
                  />
                  {store.client ? (
                    <View style={styles.fieldStack}>
                      <FieldRow
                        icon="map-marker-alt"
                        label="Ville"
                        value={store.client.ville || "-"}
                      />
                      <FieldRow
                        icon="phone"
                        label="Téléphone"
                        value={store.client.telephone || "-"}
                      />
                      <FieldRow
                        icon="user-tag"
                        label="Commercial"
                        value={
                          (store.client as Client & { commercial_nom?: string })
                            .commercial_nom || "-"
                        }
                      />
                    </View>
                  ) : null}
                </>
              ) : (
                <>
                  <Text style={styles.newClientHint}>
                    {
                      "Le client sera créé automatiquement à l'enregistrement de la visite."
                    }
                  </Text>

                  <RvtChipRow
                    label="Type de client"
                    options={["Entreprise", "Particulier"]}
                    selected={
                      store.newClient.typeClient === "entreprise"
                        ? "Entreprise"
                        : store.newClient.typeClient === "particulier"
                          ? "Particulier"
                          : null
                    }
                    onSelect={(value) => {
                      if (value === "Entreprise")
                        store.updateNewClient({ typeClient: "entreprise" });
                      else if (value === "Particulier")
                        store.updateNewClient({ typeClient: "particulier" });
                    }}
                    required
                  />

                  {store.newClient.typeClient === "entreprise" ? (
                    <RvtTextInput
                      label="Raison sociale"
                      value={store.newClient.raisonSociale}
                      onChangeText={(value) =>
                        store.updateNewClient({ raisonSociale: value })
                      }
                      placeholder="Ex. SARL ..."
                      maxLength={200}
                      required
                    />
                  ) : null}

                  {store.newClient.typeClient === "particulier" ? (
                    <>
                      <RvtChipRow
                        label="Civilité"
                        options={["M", "Mme"]}
                        selected={store.newClient.civilite}
                        onSelect={(value) => {
                          if (value) {
                            store.updateNewClient({
                              civilite: value as Civilite,
                            });
                          }
                        }}
                        required
                      />
                      <RvtTextInput
                        label="Nom"
                        value={store.newClient.nom}
                        onChangeText={(value) =>
                          store.updateNewClient({ nom: value })
                        }
                        placeholder="Nom"
                        maxLength={200}
                        required
                      />
                      <RvtTextInput
                        label="Prénom"
                        value={store.newClient.prenom}
                        onChangeText={(value) =>
                          store.updateNewClient({ prenom: value })
                        }
                        placeholder="Prénom"
                        maxLength={200}
                        required
                      />
                    </>
                  ) : null}

                  <RvtTextInput
                    label="Plafond (DH)"
                    value={store.newClient.plafond}
                    onChangeText={(value) =>
                      store.updateNewClient({ plafond: value })
                    }
                    keyboardType="decimal-pad"
                    placeholder="0"
                    required
                  />

                  <RvtSelectorField
                    label="Ville"
                    value={store.newClient.ville || undefined}
                    placeholder={
                      isLoadingVilles
                        ? "Chargement des villes..."
                        : "Sélectionner une ville"
                    }
                    onPress={handleSelectVille}
                    required
                  />

                  <RvtTextInput
                    label="Téléphone"
                    value={store.newClient.telephone}
                    onChangeText={(value) =>
                      store.updateNewClient({ telephone: value })
                    }
                    keyboardType="phone-pad"
                    placeholder="+212 6 12 34 56 78"
                    maxLength={24}
                    required
                  />
                </>
              )}
            </SectionCard>

            <SectionCard title="Contact rencontré" icon="id-badge">
              <RvtSelectorField
                label="Rôle du contact"
                value={store.contactRole ?? undefined}
                placeholder="Sélectionner"
                onPress={handleSelectContactRole}
              />
              {store.contactRole === "Autre" ? (
                <RvtTextInput
                  label="Préciser le contact (facultatif)"
                  value={store.contactOther}
                  onChangeText={store.setContactOther}
                  placeholder="Ex. Directeur des achats"
                  maxLength={500}
                />
              ) : null}
            </SectionCard>

            <SectionCard title="Niveau d'activité observé" icon="signal">
              <RvtChipRow
                label="Niveau d'activité"
                options={refData?.activityLevels ?? []}
                selected={store.activityLevel}
                onSelect={(v) =>
                  store.setActivityLevel(v as ActivityLevel | null)
                }
                allowNull
              />
            </SectionCard>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <RvtFooterButton
            label="Suivant"
            onPress={handleNext}
            disabled={!hasReachedBottom}
          />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const FieldRow = ({
  icon,
  label,
  value,
  color = "#222",
}: {
  icon: string;
  label: string;
  value: string;
  color?: string;
}) => (
  <View style={styles.fieldRow}>
    <FontAwesome5
      name={icon as any}
      size={13}
      color={PRIMARY}
      style={styles.fieldIcon}
    />
    <Text style={styles.fieldLabel}>{label}</Text>
    <Text style={[styles.fieldValue, { color }]}>{value}</Text>
  </View>
);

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
    paddingBottom: 14,
    gap: 12,
  },
  lockScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    backgroundColor: "#f7f8fa",
  },
  lockText: {
    marginTop: 12,
    color: "#666",
    fontSize: 14,
    textAlign: "center",
  },
  fieldStack: {
    rowGap: 6,
  },
  newClientHint: {
    fontSize: 12,
    color: "#888",
    marginBottom: 12,
  },
  fieldRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 4,
  },
  fieldIcon: {
    width: 18,
    marginTop: 1,
  },
  fieldLabel: {
    fontSize: 13,
    color: "#888",
    width: 96,
  },
  fieldValue: {
    fontSize: 13,
    flex: 1,
    flexWrap: "wrap",
  },
  footer: {
    paddingBottom: 14,
  },
});
