import {
  RapportOuverture,
  RapportOuvertureFormValues,
  RapportOuvertureFournisseur,
  RapportOuvertureLigne,
  RapportOuvertureMachine,
  RapportOuverturePayload,
} from "@/types/rapport-ouverture.types";

export const RAPPORT_OUVERTURE_NUMERIC_FIELDS = [
  "occupation_depuis",
  "surface_magasin",
  "surface_depot",
  "effectif",
  "delai_clients",
  "machines_total",
  "experience_gerant",
  "premiere_cmd_montant",
  "ca_annuel",
  "delai_paiement",
  "plafond_demande",
] as const;

export const todayIsoDate = () => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

export const formatRapportDate = (value?: string | null) => {
  if (!value) return "—";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(parsed.getDate())}/${pad(parsed.getMonth() + 1)}/${parsed.getFullYear()}`;
};

export const toNullableNumber = (value: string): number | null => {
  const normalized = value.trim().replace(",", ".");
  if (!normalized) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
};

export const toDateInputValue = (date: Date) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export const parseDateInputValue = (value: string): Date => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
};

export const buildRapportOuverturePayload = (
  values: RapportOuvertureFormValues,
  fournisseurs: RapportOuvertureFournisseur[],
  machines: RapportOuvertureMachine[],
): RapportOuverturePayload => {
  const numericFields = new Set<string>(RAPPORT_OUVERTURE_NUMERIC_FIELDS);
  const payload: Record<string, unknown> = {};

  (Object.keys(values) as (keyof RapportOuvertureFormValues)[]).forEach(
    (key) => {
      const raw = values[key] ?? "";
      if (numericFields.has(key)) {
        payload[key] = toNullableNumber(raw);
      } else {
        payload[key] = raw.trim();
      }
    },
  );

  const lignes: RapportOuvertureLigne[] = [];

  fournisseurs.forEach((row) => {
    const c1 = row.c1.trim();
    const c2 = row.c2.trim();
    const c3 = row.c3.trim();
    const c4 = row.c4.trim();
    const c5 = row.c5.trim();
    if (!c1 && !c2 && !c3 && !c4 && !c5) return;
    lignes.push({
      type: "fournisseur",
      rang: lignes.filter((l) => l.type === "fournisseur").length + 1,
      c1,
      c2,
      c3,
      c4,
      c5,
    });
  });

  machines.forEach((row) => {
    const c1 = row.c1.trim();
    const c2 = row.c2.trim();
    if (!c1 && !c2) return;
    lignes.push({
      type: "machine",
      rang: lignes.filter((l) => l.type === "machine").length + 1,
      c1,
      c2,
    });
  });

  return { ...(payload as RapportOuverturePayload), lignes };
};

export const formValuesFromReport = (
  report: RapportOuverture,
): RapportOuvertureFormValues => {
  const str = (v: string | number | null | undefined) =>
    v === null || v === undefined ? "" : String(v);
  return {
    raison_sociale: str(report.raison_sociale),
    adresse_ville: str(report.adresse_ville),
    gerant: str(report.gerant),
    gerant_tel: str(report.gerant_tel),
    personne_rencontree: str(report.personne_rencontree),
    personne_fonction: str(report.personne_fonction),
    date_visite: str(report.date_visite).slice(0, 10),
    visite_par: str(report.visite_par),
    origine: str(report.origine),
    occupation: str(report.occupation),
    occupation_depuis: str(report.occupation_depuis),
    emplacement: str(report.emplacement),
    surface_magasin: str(report.surface_magasin),
    surface_depot: str(report.surface_depot),
    effectif: str(report.effectif),
    acces_camions: str(report.acces_camions),
    capacite_stockage: str(report.capacite_stockage),
    rangement: str(report.rangement),
    securite: str(report.securite),
    moyens_dechargement: str(report.moyens_dechargement),
    autres_points: str(report.autres_points),
    nature_activite: str(report.nature_activite),
    nature_autre: str(report.nature_autre),
    type_clientele: str(report.type_clientele),
    clientele_autre: str(report.clientele_autre),
    zone_vente: str(report.zone_vente),
    niveau_stock: str(report.niveau_stock),
    rotation_stock: str(report.rotation_stock),
    chantiers: str(report.chantiers),
    delai_clients: str(report.delai_clients),
    machines: str(report.machines),
    machines_total: str(report.machines_total),
    experience_gerant: str(report.experience_gerant),
    presence_gerant: str(report.presence_gerant),
    implication: str(report.implication),
    pers_commandes: str(report.pers_commandes),
    pers_factures: str(report.pers_factures),
    autres_societes: str(report.autres_societes),
    groupe: str(report.groupe),
    groupe_nom: str(report.groupe_nom),
    raison_fournisseur: str(report.raison_fournisseur),
    produits_demandes: str(report.produits_demandes),
    volume_mensuel: str(report.volume_mensuel),
    volume_commande: str(report.volume_commande),
    premiere_cmd_produits: str(report.premiere_cmd_produits),
    premiere_cmd_montant: str(report.premiere_cmd_montant),
    ca_annuel: str(report.ca_annuel),
    livraison: str(report.livraison),
    mode_paiement: str(report.mode_paiement),
    delai_paiement: str(report.delai_paiement),
    plafond_demande: str(report.plafond_demande),
    banque1: str(report.banque1),
    banque2: str(report.banque2),
    banque3: str(report.banque3),
    garantie: str(report.garantie),
    garantie_detail: str(report.garantie_detail),
    comptant: str(report.comptant),
  };
};
