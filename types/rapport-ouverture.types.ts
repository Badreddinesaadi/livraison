export const RAPPORT_OUVERTURE_STATUTS = ["Brouillon", "Envoye"] as const;

export type RapportOuvertureStatut =
  (typeof RAPPORT_OUVERTURE_STATUTS)[number];

export const isRapportBrouillon = (
  statut: RapportOuvertureStatut | string | null | undefined,
): boolean => statut === "Brouillon";

export const isRapportEnvoye = (
  statut: RapportOuvertureStatut | string | null | undefined,
): boolean => statut === "Envoye";

export type RapportOuvertureLigneType = "fournisseur" | "machine";

export type RapportOuvertureLigne = {
  id?: number;
  idRapport?: number;
  type: RapportOuvertureLigneType;
  rang: number;
  c1?: string | null;
  c2?: string | null;
  c3?: string | null;
  c4?: string | null;
  c5?: string | null;
};

export type RapportOuverture = {
  id: number;
  raison_sociale: string | null;
  adresse_ville: string | null;
  gerant: string | null;
  gerant_tel: string | null;
  personne_rencontree: string | null;
  personne_fonction: string | null;
  date_visite: string | null;
  visite_par: string | null;
  origine: string;
  occupation: string;
  occupation_depuis: number | null;
  emplacement: string | null;
  surface_magasin: number | null;
  surface_depot: number | null;
  effectif: number | null;
  acces_camions: string;
  capacite_stockage: string | null;
  rangement: string;
  securite: string;
  moyens_dechargement: string;
  autres_points: string | null;
  nature_activite: string;
  nature_autre: string | null;
  type_clientele: string;
  clientele_autre: string | null;
  zone_vente: string;
  niveau_stock: string;
  rotation_stock: string;
  chantiers: string | null;
  delai_clients: number | null;
  machines: string;
  machines_total: number | null;
  experience_gerant: number | null;
  presence_gerant: string;
  implication: string;
  pers_commandes: string | null;
  pers_factures: string | null;
  autres_societes: string | null;
  groupe: string;
  groupe_nom: string | null;
  raison_fournisseur: string | null;
  produits_demandes: string | null;
  volume_mensuel: string | null;
  volume_commande: string | null;
  premiere_cmd_produits: string | null;
  premiere_cmd_montant: number | null;
  ca_annuel: number | null;
  livraison: string;
  mode_paiement: string;
  delai_paiement: number | null;
  plafond_demande: number | null;
  banque1: string | null;
  banque2: string | null;
  banque3: string | null;
  garantie: string;
  garantie_detail: string | null;
  comptant: string;
  statut: RapportOuvertureStatut;
  dateEnvoi: string | null;
  idCreateur: number;
  dateCreation: string;
  idModif: number | null;
  dateModif: string | null;
  createur_nom?: string | null;
  lignes?: RapportOuvertureLigne[];
};

export type RapportOuvertureFormValues = {
  raison_sociale: string;
  adresse_ville: string;
  gerant: string;
  gerant_tel: string;
  personne_rencontree: string;
  personne_fonction: string;
  date_visite: string;
  visite_par: string;
  origine: string;
  occupation: string;
  occupation_depuis: string;
  emplacement: string;
  surface_magasin: string;
  surface_depot: string;
  effectif: string;
  acces_camions: string;
  capacite_stockage: string;
  rangement: string;
  securite: string;
  moyens_dechargement: string;
  autres_points: string;
  nature_activite: string;
  nature_autre: string;
  type_clientele: string;
  clientele_autre: string;
  zone_vente: string;
  niveau_stock: string;
  rotation_stock: string;
  chantiers: string;
  delai_clients: string;
  machines: string;
  machines_total: string;
  experience_gerant: string;
  presence_gerant: string;
  implication: string;
  pers_commandes: string;
  pers_factures: string;
  autres_societes: string;
  groupe: string;
  groupe_nom: string;
  raison_fournisseur: string;
  produits_demandes: string;
  volume_mensuel: string;
  volume_commande: string;
  premiere_cmd_produits: string;
  premiere_cmd_montant: string;
  ca_annuel: string;
  livraison: string;
  mode_paiement: string;
  delai_paiement: string;
  plafond_demande: string;
  banque1: string;
  banque2: string;
  banque3: string;
  garantie: string;
  garantie_detail: string;
  comptant: string;
};

export type RapportOuvertureFournisseur = {
  c1: string;
  c2: string;
  c3: string;
  c4: string;
  c5: string;
};

export type RapportOuvertureMachine = {
  c1: string;
  c2: string;
};

export type RapportOuverturePayload = RapportOuvertureFormValues extends infer F
  ? {
      [K in keyof F]: K extends
        | "occupation_depuis"
        | "surface_magasin"
        | "surface_depot"
        | "effectif"
        | "delai_clients"
        | "machines_total"
        | "experience_gerant"
        | "premiere_cmd_montant"
        | "ca_annuel"
        | "delai_paiement"
        | "plafond_demande"
        ? number | null
        : string;
    } & {
      lignes: RapportOuvertureLigne[];
    }
  : never;

export type RapportOuvertureFilters = {
  statut?: RapportOuvertureStatut;
  dateFrom?: string;
  dateTo?: string;
};

export const RAPPORT_OUVERTURE_STATUT_LABELS: Record<
  RapportOuvertureStatut,
  string
> = {
  Brouillon: "Brouillon",
  Envoye: "Envoyé",
};

export const RAPPORT_OUVERTURE_ORIGINES = [
  "Commercial",
  "Recommandation",
  "Démarche du client",
];

export const RAPPORT_OUVERTURE_OCCUPATIONS = ["Propriétaire", "Locataire"];

export const RAPPORT_OUVERTURE_ACCES_CAMIONS = ["Facile", "Difficile"];

export const RAPPORT_OUVERTURE_RANGEMENT = ["Bon", "Moyen", "Mauvais"];

export const RAPPORT_OUVERTURE_SECURITE = ["Bonne", "Moyenne", "Mauvaise"];

export const RAPPORT_OUVERTURE_MOYENS_DECHARGEMENT = [
  "Chariot",
  "Quai",
  "Main-d'œuvre",
];

export const RAPPORT_OUVERTURE_NATURE_ACTIVITE = [
  "Revendeur",
  "Menuisier",
  "Promoteur",
  "Entreprise de construction",
  "Autre",
];

export const RAPPORT_OUVERTURE_TYPE_CLIENTELE = [
  "Particuliers",
  "Artisans",
  "Promoteurs",
  "Marchés publics",
  "Autre",
];

export const RAPPORT_OUVERTURE_ZONE_VENTE = ["Quartier", "Ville", "Région"];

export const RAPPORT_OUVERTURE_NIVEAU_STOCK = ["Élevé", "Moyen", "Faible"];

export const RAPPORT_OUVERTURE_ROTATION_STOCK = [
  "Rapide",
  "Moyenne",
  "Lente",
];

export const RAPPORT_OUVERTURE_PRESENCE_GERANT = [
  "Tous les jours",
  "Parfois",
  "Rarement",
];

export const RAPPORT_OUVERTURE_IMPLICATION = ["Forte", "Moyenne", "Faible"];

export const RAPPORT_OUVERTURE_LIVRAISON = [
  "Dépôt",
  "Chantier",
  "Enlèvement par ses moyens",
];

export const RAPPORT_OUVERTURE_MODE_PAIEMENT = [
  "Espèces",
  "Virement",
  "Chèque",
  "Effet",
];
