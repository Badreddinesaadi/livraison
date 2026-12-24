import {
  createRapportOuverture,
  envoyerRapportOuverture,
  updateRapportOuverture,
} from "@/api/rapport-ouverture.api";
import {
  RvtChipRow,
  RvtChipsMulti,
  RvtTextInput,
  SectionCard,
} from "@/components/RvtFormFields";
import {
  hasRapportOuverturePermission,
} from "@/constants/permissions";
import { PRIMARY } from "@/constants/theme";
import { useSession } from "@/stores/auth.store";
import { useRapportOuvertureStore } from "@/stores/rapport-ouverture.store";
import {
  RAPPORT_OUVERTURE_ACCES_CAMIONS,
  RAPPORT_OUVERTURE_IMPLICATION,
  RAPPORT_OUVERTURE_LIVRAISON,
  RAPPORT_OUVERTURE_MODE_PAIEMENT,
  RAPPORT_OUVERTURE_MOYENS_DECHARGEMENT,
  RAPPORT_OUVERTURE_NATURE_ACTIVITE,
  RAPPORT_OUVERTURE_NIVEAU_STOCK,
  RAPPORT_OUVERTURE_OCCUPATIONS,
  RAPPORT_OUVERTURE_ORIGINES,
  RAPPORT_OUVERTURE_PRESENCE_GERANT,
  RAPPORT_OUVERTURE_RANGEMENT,
  RAPPORT_OUVERTURE_ROTATION_STOCK,
  RAPPORT_OUVERTURE_SECURITE,
  RAPPORT_OUVERTURE_TYPE_CLIENTELE,
  RAPPORT_OUVERTURE_ZONE_VENTE,
  isRapportBrouillon,
} from "@/types/rapport-ouverture.types";
import {
  buildRapportOuverturePayload,
  formatRapportDate,
  parseDateInputValue,
  toDateInputValue,
  todayIsoDate,
} from "@/utils/rapport-ouverture";
import { FontAwesome5 } from "@expo/vector-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Toast from "react-native-toast-message";

export type RapportOuvertureStepKey =
  | "visite"
  | "local"
  | "activite"
  | "gerant"
  | "fournisseurs"
  | "besoin"
  | "paiement";

const STEP_ORDER: RapportOuvertureStepKey[] = [
  "visite",
  "local",
  "activite",
  "gerant",
  "fournisseurs",
  "besoin",
  "paiement",
];

const STEP_ROUTE: Record<RapportOuvertureStepKey, string> = {
  visite: "/(app)/(drawer)/(stack)/ouverture-client/create/visite",
  local: "/(app)/(drawer)/(stack)/ouverture-client/create/local",
  activite: "/(app)/(drawer)/(stack)/ouverture-client/create/activite",
  gerant: "/(app)/(drawer)/(stack)/ouverture-client/create/gerant",
  fournisseurs:
    "/(app)/(drawer)/(stack)/ouverture-client/create/fournisseurs",
  besoin: "/(app)/(drawer)/(stack)/ouverture-client/create/besoin",
  paiement: "/(app)/(drawer)/(stack)/ouverture-client/create/paiement",
};

const RvtDateField = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) => {
  const openPicker = () => {
    DateTimePickerAndroid.open({
      value: value ? parseDateInputValue(value) : new Date(),
      mode: "date",
      display: "default",
      onValueChange: (_event, date) => {
        if (date) onChange(toDateInputValue(date));
      },
    });
  };

  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Pressable onPress={openPicker} style={styles.dateButton}>
        <Text style={[styles.dateText, !value && styles.datePlaceholder]}>
          {value ? formatRapportDate(value) : "Sélectionner une date"}
        </Text>
        <FontAwesome5 name="calendar-alt" size={13} color="#888" solid />
      </Pressable>
    </View>
  );
};

const TwoCol = ({
  left,
  right,
}: {
  left: React.ReactNode;
  right: React.ReactNode;
}) => (
  <View style={styles.twoCol}>
    <View style={styles.col}>{left}</View>
    <View style={styles.col}>{right}</View>
  </View>
);

export default function RapportOuvertureStepScreen({
  step,
}: {
  step: RapportOuvertureStepKey;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useSession();
  const store = useRapportOuvertureStore();

  const canCreate = hasRapportOuverturePermission(user, "CREATE");
  const canUpdate = hasRapportOuverturePermission(user, "UPDATE");
  const isOwner =
    store.createurId != null &&
    Number(store.createurId) === Number(user?.user_id);
  const hasAccess =
    store.mode === "update"
      ? canUpdate && isOwner && isRapportBrouillon(store.statut)
      : canCreate;

  const stepIndex = STEP_ORDER.indexOf(step);

  useEffect(() => {
    const patch: Record<string, string> = {};
    if (user?.name && store.values.visite_par !== user.name) {
      patch.visite_par = user.name;
    }
    if (store.mode === "create" && !store.values.date_visite) {
      patch.date_visite = todayIsoDate();
    }
    if (Object.keys(patch).length > 0) {
      store.setFields(patch);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.name, store.mode]);

  const { mutate, isPending } = useMutation({
    mutationFn: async (action: "draft" | "send") => {
      if (!isRapportBrouillon(store.statut)) {
        throw new Error("Ce rapport est envoyé et verrouillé.");
      }
      if (
        store.mode === "update" &&
        (!isOwner || !canUpdate)
      ) {
        throw new Error("Modification non autorisée pour ce rapport.");
      }
      const payload = buildRapportOuverturePayload(
        store.values,
        store.fournisseurs,
        store.machines,
      );
      let reportId = store.rapportId;
      if (store.mode === "update" && reportId) {
        await updateRapportOuverture({ id: String(reportId), payload });
      } else {
        const created = await createRapportOuverture(payload);
        reportId = created?.id ?? null;
      }
      if (action === "send") {
        if (!reportId) {
          throw new Error("Identifiant du rapport introuvable.");
        }
        await envoyerRapportOuverture({ id: String(reportId) });
      }
      return action;
    },
    onSuccess: (action) => {
      const isEdit = store.mode === "update";
      queryClient.invalidateQueries({ queryKey: ["rapports-ouverture"] });
      Toast.show({
        type: "success",
        text1:
          action === "send"
            ? "Rapport envoyé"
            : isEdit
              ? "Brouillon enregistré"
              : "Brouillon créé",
        text2:
          action === "send"
            ? "Le rapport a été envoyé et verrouillé."
            : "Le rapport a été enregistré comme brouillon.",
      });
      store.reset();
      router.dismissAll();
      router.replace("/ouverture-client" as any);
    },
    onError: (error: any) => {
      Toast.show({
        type: "error",
        text1: "Enregistrement impossible",
        text2: error?.message || "Une erreur est survenue.",
      });
    },
  });

  if (!hasAccess) {
    return (
      <View style={styles.lockScreen}>
        <FontAwesome5 name="lock" size={34} color="#bbb" />
        <Text style={styles.lockText}>
          Vous n'avez pas la permission d'effectuer cette action.
        </Text>
      </View>
    );
  }

  const goNext = () => {
    if (stepIndex < STEP_ORDER.length - 1) {
      router.navigate(STEP_ROUTE[STEP_ORDER[stepIndex + 1]] as any);
    }
  };

  const goPrev = () => {
    if (stepIndex > 0) {
      router.navigate(STEP_ROUTE[STEP_ORDER[stepIndex - 1]] as any);
    }
  };

  const handleSaveDraft = () => {
    if (isPending) return;
    mutate("draft");
  };

  const handleSend = () => {
    if (isPending) return;
    if (!store.values.raison_sociale.trim()) {
      Toast.show({
        type: "error",
        text1: "Raison sociale requise",
        text2: "Renseignez la raison sociale avant d'envoyer le rapport.",
      });
      router.navigate(STEP_ROUTE.visite as any);
      return;
    }
    mutate("send");
  };

  const moyensSelected = store.values.moyens_dechargement
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);

  const renderStep = () => {
    if (step === "visite") {
      return (
        <SectionCard title="Visite et client" icon="store">
          <RvtTextInput
            label="Raison sociale"
            value={store.values.raison_sociale}
            onChangeText={(v) => store.setField("raison_sociale", v)}
            placeholder="Nom du client / société"
            maxLength={250}
            required
          />
          <RvtTextInput
            label="Adresse et ville"
            value={store.values.adresse_ville}
            onChangeText={(v) => store.setField("adresse_ville", v)}
            placeholder="Adresse et ville"
            maxLength={250}
          />
          <TwoCol
            left={
              <RvtTextInput
                label="Gérant"
                value={store.values.gerant}
                onChangeText={(v) => store.setField("gerant", v)}
                placeholder="Nom du gérant"
              />
            }
            right={
              <RvtTextInput
                label="Téléphone du gérant"
                value={store.values.gerant_tel}
                onChangeText={(v) => store.setField("gerant_tel", v)}
                placeholder="06..."
                keyboardType="default"
              />
            }
          />
          <TwoCol
            left={
              <RvtTextInput
                label="Personne rencontrée"
                value={store.values.personne_rencontree}
                onChangeText={(v) => store.setField("personne_rencontree", v)}
                placeholder="Nom et prénom"
              />
            }
            right={
              <RvtTextInput
                label="Fonction"
                value={store.values.personne_fonction}
                onChangeText={(v) => store.setField("personne_fonction", v)}
                placeholder="Fonction"
              />
            }
          />
          <TwoCol
            left={
              <RvtDateField
                label="Date de la visite"
                value={store.values.date_visite}
                onChange={(v) => store.setField("date_visite", v)}
              />
            }
            right={
              <RvtTextInput
                label="Visite effectuée par"
                value={user?.name || store.values.visite_par}
                onChangeText={() => {}}
                placeholder="Commercial"
                editable={false}
              />
            }
          />
          <RvtChipRow
            label="Origine du contact"
            options={RAPPORT_OUVERTURE_ORIGINES}
            selected={store.values.origine || null}
            onSelect={(v) => store.setField("origine", v ?? "")}
          />
        </SectionCard>
      );
    }

    if (step === "local") {
      return (
        <SectionCard title="Local, dépôt et moyens" icon="warehouse">
          <RvtChipRow
            label="Occupation du local"
            options={RAPPORT_OUVERTURE_OCCUPATIONS}
            selected={store.values.occupation || null}
            onSelect={(v) => store.setField("occupation", v ?? "")}
          />
          {store.values.occupation === "Locataire" ? (
            <RvtTextInput
              label="Depuis (années)"
              value={store.values.occupation_depuis}
              onChangeText={(v) => store.setField("occupation_depuis", v)}
              placeholder="Ex. 5"
              keyboardType="decimal-pad"
            />
          ) : null}
          <RvtTextInput
            label="Emplacement (zone, voisinage commercial)"
            value={store.values.emplacement}
            onChangeText={(v) => store.setField("emplacement", v)}
            placeholder="Zone et voisinage commercial"
            multiline
          />
          <TwoCol
            left={
              <RvtTextInput
                label="Surface magasin (m²)"
                value={store.values.surface_magasin}
                onChangeText={(v) => store.setField("surface_magasin", v)}
                placeholder="0"
                keyboardType="decimal-pad"
              />
            }
            right={
              <RvtTextInput
                label="Surface dépôt (m²)"
                value={store.values.surface_depot}
                onChangeText={(v) => store.setField("surface_depot", v)}
                placeholder="0"
                keyboardType="decimal-pad"
              />
            }
          />
          <TwoCol
            left={
              <RvtTextInput
                label="Effectif (personnes)"
                value={store.values.effectif}
                onChangeText={(v) => store.setField("effectif", v)}
                placeholder="0"
                keyboardType="decimal-pad"
              />
            }
            right={
              <RvtTextInput
                label="Capacité de stockage"
                value={store.values.capacite_stockage}
                onChangeText={(v) => store.setField("capacite_stockage", v)}
                placeholder="Capacité de stockage"
              />
            }
          />
          <RvtChipRow
            label="Accès pour les camions"
            options={RAPPORT_OUVERTURE_ACCES_CAMIONS}
            selected={store.values.acces_camions || null}
            onSelect={(v) => store.setField("acces_camions", v ?? "")}
          />
          <RvtChipRow
            label="Rangement du dépôt"
            options={RAPPORT_OUVERTURE_RANGEMENT}
            selected={store.values.rangement || null}
            onSelect={(v) => store.setField("rangement", v ?? "")}
          />
          <RvtChipRow
            label="Sécurité du dépôt"
            options={RAPPORT_OUVERTURE_SECURITE}
            selected={store.values.securite || null}
            onSelect={(v) => store.setField("securite", v ?? "")}
          />
          <RvtChipsMulti
            label="Moyens de déchargement"
            options={RAPPORT_OUVERTURE_MOYENS_DECHARGEMENT}
            selected={moyensSelected}
            onToggle={store.toggleMoyenDechargement}
          />
          <RvtTextInput
            label="Autres points de vente, dépôts ou projets d'extension"
            value={store.values.autres_points}
            onChangeText={(v) => store.setField("autres_points", v)}
            placeholder="Précisez..."
            multiline
          />
        </SectionCard>
      );
    }

    if (step === "activite") {
      return (
        <>
          <SectionCard title="Activité et clientèle" icon="chart-bar">
            <RvtChipRow
              label="Nature de l'activité"
              options={RAPPORT_OUVERTURE_NATURE_ACTIVITE}
              selected={store.values.nature_activite || null}
              onSelect={(v) => store.setField("nature_activite", v ?? "")}
            />
            {store.values.nature_activite === "Autre" ? (
              <RvtTextInput
                label="Précisez l'activité"
                value={store.values.nature_autre}
                onChangeText={(v) => store.setField("nature_autre", v)}
                placeholder="Autre activité"
              />
            ) : null}
            <RvtChipRow
              label="Type de clientèle"
              options={RAPPORT_OUVERTURE_TYPE_CLIENTELE}
              selected={store.values.type_clientele || null}
              onSelect={(v) => store.setField("type_clientele", v ?? "")}
            />
            {store.values.type_clientele === "Autre" ? (
              <RvtTextInput
                label="Précisez le type de clientèle"
                value={store.values.clientele_autre}
                onChangeText={(v) => store.setField("clientele_autre", v)}
                placeholder="Autre clientèle"
              />
            ) : null}
            <RvtChipRow
              label="Zone de vente"
              options={RAPPORT_OUVERTURE_ZONE_VENTE}
              selected={store.values.zone_vente || null}
              onSelect={(v) => store.setField("zone_vente", v ?? "")}
            />
            <RvtChipRow
              label="Niveau du stock"
              options={RAPPORT_OUVERTURE_NIVEAU_STOCK}
              selected={store.values.niveau_stock || null}
              onSelect={(v) => store.setField("niveau_stock", v ?? "")}
            />
            <RvtChipRow
              label="Rotation du stock"
              options={RAPPORT_OUVERTURE_ROTATION_STOCK}
              selected={store.values.rotation_stock || null}
              onSelect={(v) => store.setField("rotation_stock", v ?? "")}
            />
            <TwoCol
              left={
                <RvtTextInput
                  label="Chantiers en cours"
                  value={store.values.chantiers}
                  onChangeText={(v) => store.setField("chantiers", v)}
                  placeholder="Chantiers en cours"
                  multiline
                />
              }
              right={
                <RvtTextInput
                  label="Délai accordé à ses clients (jours)"
                  value={store.values.delai_clients}
                  onChangeText={(v) => store.setField("delai_clients", v)}
                  placeholder="0"
                  keyboardType="decimal-pad"
                />
              }
            />
            <RvtChipRow
              label="Machines"
              options={["Non", "Oui"]}
              selected={store.values.machines || null}
              onSelect={(v) => store.setField("machines", v ?? "")}
            />
            {store.values.machines === "Oui" ? (
              <RvtTextInput
                label="Nombre total de machines"
                value={store.values.machines_total}
                onChangeText={(v) => store.setField("machines_total", v)}
                placeholder="0"
                keyboardType="decimal-pad"
              />
            ) : null}
          </SectionCard>

          {store.values.machines === "Oui" ? (
            <SectionCard title="Détail des machines" icon="cogs">
              {store.machines.map((row, index) => (
                <View key={index} style={styles.dynamicRow}>
                  <View style={styles.dynamicHeader}>
                    <Text style={styles.dynamicTitle}>Machine {index + 1}</Text>
                    <Pressable
                      onPress={() => store.removeMachine(index)}
                      hitSlop={8}
                      style={styles.removeButton}
                    >
                      <FontAwesome5 name="trash" size={12} color="#ff4d4f" />
                    </Pressable>
                  </View>
                  <TwoCol
                    left={
                      <RvtTextInput
                        label="Type de machine"
                        value={row.c1}
                        onChangeText={(v) =>
                          store.updateMachine(index, "c1", v)
                        }
                        placeholder="Ex. Scie à panneaux"
                      />
                    }
                    right={
                      <RvtTextInput
                        label="Nombre"
                        value={row.c2}
                        onChangeText={(v) =>
                          store.updateMachine(index, "c2", v)
                        }
                        placeholder="0"
                        keyboardType="decimal-pad"
                      />
                    }
                  />
                </View>
              ))}
              <Pressable
                onPress={store.addMachine}
                style={styles.addRowButton}
              >
                <FontAwesome5 name="plus" size={12} color={PRIMARY} />
                <Text style={styles.addRowText}>Ajouter une machine</Text>
              </Pressable>
            </SectionCard>
          ) : null}
        </>
      );
    }

    if (step === "gerant") {
      return (
        <SectionCard title="Gérant et gestion" icon="user-tie">
          <RvtTextInput
            label="Expérience du gérant dans le métier (ans)"
            value={store.values.experience_gerant}
            onChangeText={(v) => store.setField("experience_gerant", v)}
            placeholder="0"
            keyboardType="decimal-pad"
          />
          <RvtChipRow
            label="Présence du gérant sur place"
            options={RAPPORT_OUVERTURE_PRESENCE_GERANT}
            selected={store.values.presence_gerant || null}
            onSelect={(v) => store.setField("presence_gerant", v ?? "")}
          />
          <RvtChipRow
            label="Implication dans la gestion quotidienne"
            options={RAPPORT_OUVERTURE_IMPLICATION}
            selected={store.values.implication || null}
            onSelect={(v) => store.setField("implication", v ?? "")}
          />
          <TwoCol
            left={
              <RvtTextInput
                label="Personne qui passe les commandes"
                value={store.values.pers_commandes}
                onChangeText={(v) => store.setField("pers_commandes", v)}
                placeholder="Nom"
              />
            }
            right={
              <RvtTextInput
                label="Personne qui règle les factures"
                value={store.values.pers_factures}
                onChangeText={(v) => store.setField("pers_factures", v)}
                placeholder="Nom"
              />
            }
          />
          <RvtTextInput
            label="Autres sociétés ou activités du gérant"
            value={store.values.autres_societes}
            onChangeText={(v) => store.setField("autres_societes", v)}
            placeholder="Précisez..."
            multiline
          />
          <RvtChipRow
            label="Fait partie d'un groupe"
            options={["Non", "Oui"]}
            selected={store.values.groupe || null}
            onSelect={(v) => store.setField("groupe", v ?? "")}
          />
          {store.values.groupe === "Oui" ? (
            <RvtTextInput
              label="Nom du groupe"
              value={store.values.groupe_nom}
              onChangeText={(v) => store.setField("groupe_nom", v)}
              placeholder="Nom du groupe"
            />
          ) : null}
        </SectionCard>
      );
    }

    if (step === "fournisseurs") {
      return (
        <>
          <SectionCard title="Fournisseurs actuels" icon="truck">
            {store.fournisseurs.map((row, index) => (
              <View key={index} style={styles.dynamicRow}>
                <View style={styles.dynamicHeader}>
                  <Text style={styles.dynamicTitle}>
                    Fournisseur {index + 1}
                  </Text>
                  <Pressable
                    onPress={() => store.removeFournisseur(index)}
                    hitSlop={8}
                    style={styles.removeButton}
                  >
                    <FontAwesome5 name="trash" size={12} color="#ff4d4f" />
                  </Pressable>
                </View>
                <RvtTextInput
                  label="Fournisseur"
                  value={row.c1}
                  onChangeText={(v) =>
                    store.updateFournisseur(index, "c1", v)
                  }
                  placeholder="Nom du fournisseur"
                />
                <TwoCol
                  left={
                    <RvtTextInput
                      label="Ancienneté"
                      value={row.c2}
                      onChangeText={(v) =>
                        store.updateFournisseur(index, "c2", v)
                      }
                      placeholder="Ex. 3 ans"
                    />
                  }
                  right={
                    <RvtTextInput
                      label="Délai accordé"
                      value={row.c3}
                      onChangeText={(v) =>
                        store.updateFournisseur(index, "c3", v)
                      }
                      placeholder="Ex. 30 jours"
                    />
                  }
                />
                <TwoCol
                  left={
                    <RvtTextInput
                      label="Plafond (DH)"
                      value={row.c4}
                      onChangeText={(v) =>
                        store.updateFournisseur(index, "c4", v)
                      }
                      placeholder="0"
                      keyboardType="decimal-pad"
                    />
                  }
                  right={
                    <RvtTextInput
                      label="Mode de règlement"
                      value={row.c5}
                      onChangeText={(v) =>
                        store.updateFournisseur(index, "c5", v)
                      }
                      placeholder="Espèces, chèque..."
                    />
                  }
                />
              </View>
            ))}
            <Pressable onPress={store.addFournisseur} style={styles.addRowButton}>
              <FontAwesome5 name="plus" size={12} color={PRIMARY} />
              <Text style={styles.addRowText}>Ajouter un fournisseur</Text>
            </Pressable>
          </SectionCard>

          <SectionCard title="Changement de fournisseur" icon="exchange-alt">
            <RvtTextInput
              label="Raison du changement ou de l'ajout d'un fournisseur"
              value={store.values.raison_fournisseur}
              onChangeText={(v) => store.setField("raison_fournisseur", v)}
              placeholder="Précisez..."
              multiline
            />
          </SectionCard>
        </>
      );
    }

    if (step === "besoin") {
      return (
        <SectionCard title="Besoin et potentiel" icon="chart-line">
          <RvtTextInput
            label="Produits demandés"
            value={store.values.produits_demandes}
            onChangeText={(v) => store.setField("produits_demandes", v)}
            placeholder="Produits demandés"
            multiline
          />
          <TwoCol
            left={
              <RvtTextInput
                label="Volume mensuel prévu"
                value={store.values.volume_mensuel}
                onChangeText={(v) => store.setField("volume_mensuel", v)}
                placeholder="Ex. 20 m³"
              />
            }
            right={
              <RvtTextInput
                label="Volume réel par commande"
                value={store.values.volume_commande}
                onChangeText={(v) => store.setField("volume_commande", v)}
                placeholder="Ex. 5 m³"
              />
            }
          />
          <RvtTextInput
            label="Première commande — Produits"
            value={store.values.premiere_cmd_produits}
            onChangeText={(v) => store.setField("premiere_cmd_produits", v)}
            placeholder="Produits de la première commande"
            multiline
          />
          <TwoCol
            left={
              <RvtTextInput
                label="Première commande — Montant (DH)"
                value={store.values.premiere_cmd_montant}
                onChangeText={(v) => store.setField("premiere_cmd_montant", v)}
                placeholder="0"
                keyboardType="decimal-pad"
              />
            }
            right={
              <RvtTextInput
                label="CA annuel possible avec nous (DH)"
                value={store.values.ca_annuel}
                onChangeText={(v) => store.setField("ca_annuel", v)}
                placeholder="0"
                keyboardType="decimal-pad"
              />
            }
          />
          <RvtChipRow
            label="Livraison"
            options={RAPPORT_OUVERTURE_LIVRAISON}
            selected={store.values.livraison || null}
            onSelect={(v) => store.setField("livraison", v ?? "")}
          />
        </SectionCard>
      );
    }

    return (
      <SectionCard title="Conditions de paiement" icon="money-check-alt">
        <RvtChipRow
          label="Mode de paiement souhaité"
          options={RAPPORT_OUVERTURE_MODE_PAIEMENT}
          selected={store.values.mode_paiement || null}
          onSelect={(v) => store.setField("mode_paiement", v ?? "")}
        />
        <TwoCol
          left={
            <RvtTextInput
              label="Délai de paiement souhaité (jours)"
              value={store.values.delai_paiement}
              onChangeText={(v) => store.setField("delai_paiement", v)}
              placeholder="0"
              keyboardType="decimal-pad"
            />
          }
          right={
            <RvtTextInput
              label="Plafond demandé (DH)"
              value={store.values.plafond_demande}
              onChangeText={(v) => store.setField("plafond_demande", v)}
              placeholder="0"
              keyboardType="decimal-pad"
            />
          }
        />
        <RvtTextInput
          label="Banque 1"
          value={store.values.banque1}
          onChangeText={(v) => store.setField("banque1", v)}
          placeholder="Banque avec laquelle le client travaille"
        />
        <RvtTextInput
          label="Banque 2"
          value={store.values.banque2}
          onChangeText={(v) => store.setField("banque2", v)}
          placeholder="Banque (optionnel)"
        />
        <RvtTextInput
          label="Banque 3"
          value={store.values.banque3}
          onChangeText={(v) => store.setField("banque3", v)}
          placeholder="Banque (optionnel)"
        />
        <RvtChipRow
          label="Garantie proposée"
          options={["Aucune", "Oui"]}
          selected={store.values.garantie || null}
          onSelect={(v) => store.setField("garantie", v ?? "")}
        />
        {store.values.garantie === "Oui" ? (
          <RvtTextInput
            label="Laquelle ?"
            value={store.values.garantie_detail}
            onChangeText={(v) => store.setField("garantie_detail", v)}
            placeholder="Type de garantie"
          />
        ) : null}
        <RvtChipRow
          label="Comptant accepté pour les premières commandes"
          options={["Oui", "Non"]}
          selected={store.values.comptant || null}
          onSelect={(v) => store.setField("comptant", v ?? "")}
        />
      </SectionCard>
    );
  };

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
        >
          <View style={styles.scrollContent}>{renderStep()}</View>
        </ScrollView>

        <View style={styles.footer}>
          {stepIndex === STEP_ORDER.length - 1 ? (
            <>
              <Pressable onPress={goPrev} style={styles.prevLink}>
                <Text style={styles.prevLinkText}>← Précédent</Text>
              </Pressable>
              <View style={styles.footerRow}>
              <Pressable
                onPress={handleSaveDraft}
                disabled={isPending}
                style={[
                  styles.secondaryButton,
                  isPending && styles.buttonDisabled,
                ]}
              >
                <Text style={styles.secondaryButtonText}>
                  Brouillon
                </Text>
              </Pressable>
              <Pressable
                onPress={handleSend}
                disabled={isPending}
                style={[
                  styles.primaryButton,
                  isPending && styles.buttonDisabled,
                ]}
              >
                <Text style={styles.primaryButtonText}>
                  {isPending ? "Enregistrement..." : "ENVOYER"}
                </Text>
              </Pressable>
              </View>
            </>
          ) : (
            <View style={styles.footerRow}>
              {stepIndex > 0 ? (
                <Pressable onPress={goPrev} style={styles.secondaryButton}>
                  <Text style={styles.secondaryButtonText}>Précédent</Text>
                </Pressable>
              ) : null}
              <Pressable onPress={goNext} style={styles.primaryButton}>
                <Text style={styles.primaryButtonText}>Suivant</Text>
              </Pressable>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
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
  twoCol: {
    flexDirection: "row",
    gap: 10,
  },
  col: {
    flex: 1,
  },
  fieldWrap: {
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 13,
    color: "#666",
    marginBottom: 6,
  },
  dateButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e8e8e8",
    backgroundColor: "#fff",
    minHeight: 44,
  },
  dateText: {
    fontSize: 14,
    color: "#222",
  },
  datePlaceholder: {
    color: "#bbb",
  },
  dynamicRow: {
    borderWidth: 1,
    borderColor: "#f0f0f0",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    backgroundColor: "#fafbfc",
  },
  dynamicHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  dynamicTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#333",
  },
  removeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff1f2",
  },
  addRowButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: PRIMARY,
    borderStyle: "dashed",
    backgroundColor: "#fff",
  },
  addRowText: {
    color: PRIMARY,
    fontWeight: "700",
    fontSize: 13,
  },
  footer: {
    paddingBottom: 14,
    paddingTop: 6,
  },
  footerRow: {
    flexDirection: "row",
    gap: 10,
  },
  prevLink: {
    alignSelf: "flex-start",
    paddingVertical: 6,
    marginBottom: 6,
  },
  prevLinkText: {
    color: PRIMARY,
    fontWeight: "700",
    fontSize: 13,
  },
  primaryButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: PRIMARY,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
  secondaryButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#ddd",
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    color: "#555",
    fontWeight: "700",
    fontSize: 15,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
