import {
  RapportOuverture,
  RapportOuvertureFormValues,
  RapportOuvertureFournisseur,
  RapportOuvertureMachine,
  RapportOuvertureStatut,
} from "@/types/rapport-ouverture.types";
import {
  formValuesFromReport,
  todayIsoDate,
} from "@/utils/rapport-ouverture";
import { create } from "zustand";

const emptyValues = (): RapportOuvertureFormValues => ({
  raison_sociale: "",
  adresse_ville: "",
  gerant: "",
  gerant_tel: "",
  personne_rencontree: "",
  personne_fonction: "",
  date_visite: todayIsoDate(),
  visite_par: "",
  origine: "",
  occupation: "",
  occupation_depuis: "",
  emplacement: "",
  surface_magasin: "",
  surface_depot: "",
  effectif: "",
  acces_camions: "",
  capacite_stockage: "",
  rangement: "",
  securite: "",
  moyens_dechargement: "",
  autres_points: "",
  nature_activite: "",
  nature_autre: "",
  type_clientele: "",
  clientele_autre: "",
  zone_vente: "",
  niveau_stock: "",
  rotation_stock: "",
  chantiers: "",
  delai_clients: "",
  machines: "",
  machines_total: "",
  experience_gerant: "",
  presence_gerant: "",
  implication: "",
  pers_commandes: "",
  pers_factures: "",
  autres_societes: "",
  groupe: "",
  groupe_nom: "",
  raison_fournisseur: "",
  produits_demandes: "",
  volume_mensuel: "",
  volume_commande: "",
  premiere_cmd_produits: "",
  premiere_cmd_montant: "",
  ca_annuel: "",
  livraison: "",
  mode_paiement: "",
  delai_paiement: "",
  plafond_demande: "",
  banque1: "",
  banque2: "",
  banque3: "",
  garantie: "",
  garantie_detail: "",
  comptant: "",
});

const emptyFournisseurs = (): RapportOuvertureFournisseur[] =>
  Array.from({ length: 3 }, () => ({ c1: "", c2: "", c3: "", c4: "", c5: "" }));

const emptyMachines = (): RapportOuvertureMachine[] =>
  Array.from({ length: 4 }, () => ({ c1: "", c2: "" }));

type RapportOuvertureStoreState = {
  mode: "create" | "update";
  rapportId: number | null;
  createurId: number | null;
  statut: RapportOuvertureStatut;
  values: RapportOuvertureFormValues;
  fournisseurs: RapportOuvertureFournisseur[];
  machines: RapportOuvertureMachine[];

  setField: (key: keyof RapportOuvertureFormValues, value: string) => void;
  setFields: (patch: Partial<RapportOuvertureFormValues>) => void;
  setMoyensDechargement: (value: string) => void;
  toggleMoyenDechargement: (option: string) => void;

  addFournisseur: () => void;
  updateFournisseur: (
    index: number,
    key: keyof RapportOuvertureFournisseur,
    value: string,
  ) => void;
  removeFournisseur: (index: number) => void;

  addMachine: () => void;
  updateMachine: (
    index: number,
    key: keyof RapportOuvertureMachine,
    value: string,
  ) => void;
  removeMachine: (index: number) => void;

  hydrateFromReport: (report: RapportOuverture) => void;
  reset: () => void;
};

export const useRapportOuvertureStore = create<RapportOuvertureStoreState>(
  (set) => ({
    mode: "create",
    rapportId: null,
    createurId: null,
    statut: "Brouillon",
    values: emptyValues(),
    fournisseurs: emptyFournisseurs(),
    machines: emptyMachines(),

    setField: (key, value) =>
      set((state) => ({ values: { ...state.values, [key]: value } })),
    setFields: (patch) =>
      set((state) => ({ values: { ...state.values, ...patch } })),
    setMoyensDechargement: (value) =>
      set((state) => ({
        values: { ...state.values, moyens_dechargement: value },
      })),
    toggleMoyenDechargement: (option) =>
      set((state) => {
        const current = state.values.moyens_dechargement
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        const next = current.includes(option)
          ? current.filter((v) => v !== option)
          : [...current, option];
        return {
          values: {
            ...state.values,
            moyens_dechargement: next.join(","),
          },
        };
      }),

    addFournisseur: () =>
      set((state) => ({
        fournisseurs: [
          ...state.fournisseurs,
          { c1: "", c2: "", c3: "", c4: "", c5: "" },
        ],
      })),
    updateFournisseur: (index, key, value) =>
      set((state) => ({
        fournisseurs: state.fournisseurs.map((row, i) =>
          i === index ? { ...row, [key]: value } : row,
        ),
      })),
    removeFournisseur: (index) =>
      set((state) => ({
        fournisseurs: state.fournisseurs.filter((_, i) => i !== index),
      })),

    addMachine: () =>
      set((state) => ({
        machines: [...state.machines, { c1: "", c2: "" }],
      })),
    updateMachine: (index, key, value) =>
      set((state) => ({
        machines: state.machines.map((row, i) =>
          i === index ? { ...row, [key]: value } : row,
        ),
      })),
    removeMachine: (index) =>
      set((state) => ({
        machines: state.machines.filter((_, i) => i !== index),
      })),

    hydrateFromReport: (report) => {
      const values = formValuesFromReport(report);
      const lignes = report.lignes ?? [];
      const fournisseurs: RapportOuvertureFournisseur[] = lignes
        .filter((l) => l.type === "fournisseur")
        .sort((a, b) => a.rang - b.rang)
        .map((l) => ({
          c1: l.c1 ?? "",
          c2: l.c2 ?? "",
          c3: l.c3 ?? "",
          c4: l.c4 ?? "",
          c5: l.c5 ?? "",
        }));
      const machines: RapportOuvertureMachine[] = lignes
        .filter((l) => l.type === "machine")
        .sort((a, b) => a.rang - b.rang)
        .map((l) => ({
          c1: l.c1 ?? "",
          c2: l.c2 ?? "",
        }));

      set({
        mode: "update",
        rapportId: report.id,
        createurId: report.idCreateur,
        statut: report.statut,
        values,
        fournisseurs: fournisseurs.length ? fournisseurs : emptyFournisseurs(),
        machines: machines.length ? machines : emptyMachines(),
      });
    },

    reset: () =>
      set({
        mode: "create",
        rapportId: null,
        createurId: null,
        statut: "Brouillon",
        values: emptyValues(),
        fournisseurs: emptyFournisseurs(),
        machines: emptyMachines(),
      }),
  }),
);
