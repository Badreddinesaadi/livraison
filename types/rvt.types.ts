export type GPSStatus = "GPS_VALIDATED" | "GPS_APPROXIMATE" | "GPS_UNAVAILABLE";

export type SyncStatus = "draft" | "pending_sync" | "synced" | "sync_error";

export type RoundStatus = "open" | "closed";

export type ActivityType =
  | "Menuiserie"
  | "Usine Meuble"
  | "Chantier BTP"
  | "Négoce";

export type ParkSize = "Petite" | "Moyenne" | "Grande";

export type MainCategory =
  | "BOIS"
  | "BOIS DUR"
  | "PANNEAUX"
  | "BTP"
  | "ACCESSOIRES";

export type ContactRole =
  | "Gérant"
  | "Acheteur"
  | "Commercial"
  | "Responsable production"
  | "Responsable chantier"
  | "Autre";

export type ObservedActivity = {
  id: number;
  designation: string;
  domaineId?: number;
};

export type CompetitorRef = {
  id: number;
  designation: string;
  domaineId?: number;
};

export type EquipementRef = {
  id: number;
  libelle: string;
};

export type ChantierRef = {
  id: number;
  libelle: string;
};

export type ActiviteIndustrielleRef = {
  id: number;
  libelle: string;
  estAutre?: boolean;
};

export type ActiviteObserveeCode =
  | "menuisier"
  | "revendeur"
  | "chantier"
  | "industriel";

export type ActiviteObserveeV2 = {
  id: number;
  code: ActiviteObserveeCode;
  libelle: string;
  equipements: EquipementRef[];
  serviceDecoupe?: boolean;
  chantierTypes?: ChantierRef[];
  chantierPhases?: ChantierRef[];
  activitesIndustrielles?: ActiviteIndustrielleRef[];
};

export type CategorieRef = {
  id: number;
  designation?: string | null;
};

export type ActivityLevel = "Faible" | "Moyen" | "Fort";

export type PresenceLevel = "Faible" | "Moyen" | "Important";

export type SDKPosition =
  | "Absent"
  | "Faible"
  | "Moyen"
  | "Important"
  | "Dominant";

export type OpportunityPotential =
  | "Petit"
  | "Moyen"
  | "Important"
  | "Très important";

export type OpportunityHorizon =
  | "Immédiat"
  | "< 1 mois"
  | "1 à 3 mois"
  | "> 3 mois";

export type VisitResult =
  | "Commande"
  | "Devis"
  | "Échantillon"
  | "Tarif"
  | "Relance"
  | "Prospection"
  | "Réclamation"
  | "RAS";

export type NextAction =
  | "Appeler"
  | "Envoyer prix"
  | "Envoyer devis"
  | "Envoyer échantillon"
  | "Faire offre"
  | "Revisiter"
  | "Aucune";

export type ClientType = "entreprise" | "particulier";

export type Civilite = "M" | "Mme";

export type NewClientInput = {
  typeClient: ClientType;
  raisonSociale?: string;
  civilite?: Civilite;
  nom?: string;
  prenom?: string;
  plafond?: number;
  villeId: number;
  telephone: string;
};

export type NewClientDraft = {
  typeClient: ClientType | null;
  raisonSociale: string;
  civilite: Civilite | null;
  nom: string;
  prenom: string;
  plafond: string;
  villeId: number | null;
  ville: string;
  telephone: string;
};

export type ErpClient = {
  id: number;
  societe: string;
  ville: string;
  telephone: string;
  adresse: string;
  commercial_nom?: string;
  categorie_client?: string;
  activite_nom?: string;
};

export type NewClientReport = {
  typeClient: ClientType;
  raisonSociale?: string | null;
  civilite?: Civilite | null;
  nom?: string | null;
  prenom?: string | null;
  plafond?: number | null;
  villeId: number;
  ville: string;
  telephone: string;
};

export type Client = {
  id: string | null;
  code?: string | null;
  name: string;
  city?: string | null;
  cityId?: number | null;
  phone?: string | null;
  commercialId?: string | null;
  commercialName?: string | null;
  category?: string | null;
  activity?: ActivityType | null;
  parkSize?: ParkSize | null;
  active: boolean;
  isNew?: boolean;
};

export type Location = {
  status: GPSStatus;
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  capturedAt?: string;
  address?: string;
  city?: string;
  region?: string;
};

export type ActionDateOption = {
  id: string;
  label: string;
  days: number;
};

export type Marque = {
  id: number;
  designation: string;
  domaineId?: number;
};

export type ProductCategory1 = {
  id: number;
  designation: string;
  categorie3?: { id: number; designation: string }[];
};

export type ProductCategory2 = {
  id: number;
  designation: string;
  idCategorie1?: number | null;
  domaineId?: number;
  categorie3: { id: number; designation: string }[];
};

export type ProductCategory3 = {
  id: number;
  designation: string;
  idCategorie2: number;
  domaineId?: number;
};

export type ProductCategoriesJson = {
  categorie2: number;
  categorie3: number;
};

export type ReferenceData = {
  contactRoles: ContactRole[];
  activityLevels: ActivityLevel[];
  observedActivities: ObservedActivity[];
  activite_observee_v2: ActiviteObserveeV2[];
  marques: Marque[];
  siteSizes: ParkSize[];
  presenceLevels: PresenceLevel[];
  sdkPositions: SDKPosition[];
  opportunityPotentials: OpportunityPotential[];
  opportunityHorizons: OpportunityHorizon[];
  visitResults: VisitResult[];
  nextActions: NextAction[];
  actionDateOptions: ActionDateOption[];
  productCategories: ProductCategory1[];
  productCategorieJson: ProductCategoriesJson[];
  productCategoriesLevel2?: ProductCategory2[];
  productCategoriesLevel3?: ProductCategory3[];
  productSuggestions: Record<string, string[]>;
  qualityTags: string[];
  allQualityOptions: string[];
  panelThicknesses: string[];
  panelDimensions: string[];
  panelDecors: string[];
  panelFinitions: string[];
  hardwoodEssences: string[];
  boisSections: string[];
  poutreH20Lengths: string[];
  madrierLengths: string[];
  madrierThicknesses: string[];
  btpCraneOptions: string[];
  constructionTypes: string[];
  constructionPhases: string[];
  industrialActivities: string[];
  equipmentByActivity: Record<string, string[]>;
  suppliersByCategory: Record<string, string[]>;
  competitors: CompetitorRef[];
  catalogueProduits: produitConcerne[];
};

export type ProductDetails = {
  quality?: string;
  essence?: string;
  decor?: string;
  finish?: string;
  thickness?: string;
  section?: string;
  quantity?: string;
  price?: string;
  dimensions?: string;
};

export type ObservedProductInput = {
  lineId: string;
  productId: string;
  category2?: number;
  presence?: PresenceLevel;
  details?: ProductDetails;
};

export type ObservedProduct = {
  lineId?: string;
  productId?: string;
  label?: string;
  categoryId?: number | null;
  categoryLabel?: string | null;
  presence?: PresenceLevel | null;
  details?: ProductDetails;
};

export type ObservedBrandInput = {
  brandId: number;
  presence?: PresenceLevel;
};

export type ObservedBrand = {
  brandId: number;
  label: string;
  categoryId?: MainCategory;
  presence?: PresenceLevel;
};

export type ObservedCompetitorInput = {
  competitorId: number;
  presence?: PresenceLevel;
};

export type ObservedCompetitor = {
  competitorId: number;
  label: string;
  presence?: PresenceLevel;
};

export type OpportunityInput = {
  detected: boolean | null;
  productId?: string;
  potential?: OpportunityPotential;
  horizon?: OpportunityHorizon;
  estimatedAmount?: number;
  competitorId?: number;
};

export type Opportunity = OpportunityInput & {
  productLabel?: string;
  categoryId?: MainCategory;
  competitor?: string;
};

export type ConstructionSite = {
  type?: ChantierRef | null;
  progressPhase?: ChantierRef | null;
  signPhoto?: VisitPhoto | null;
} | null;

export type IndustrialSite = {
  activities: ActiviteIndustrielleRef[];
  otherActivity?: string | null;
} | null;

export type ResellerSite = {
  offersCutting: boolean | null;
};

export type OrderQuantities = {
  solo: number;
  semiCombined: number;
};

export type VisitPhoto = {
  id: string;
  name: string;
  contentType: string;
  size: number;
  capturedAt: string;
  remoteUrl?: string;
  thumbnailUrl?: string;
  processingStatus: "processing" | "ready" | "failed";
  errorMessage?: string;
};

export type VisitFields = {
  clientId?: number;
  newClient?: NewClientInput;
  startedAt?: string;
  completedAt?: string;
  location?: Location;
  contactRole?: ContactRole;
  contactOther?: string;
  contactNom?: string;
  activityLevel?: ActivityLevel;
  niveauPresence?: PresenceLevel;
  activiteObserveeId?: number;
  equipementIds?: number[];
  equipementQuantites?: Record<string, number>;
  serviceDecoupe?: boolean | null;
  chantierTypeId?: number | null;
  chantierPhaseId?: number | null;
  activitesIndustriellesIds?: number[];
  autreActiviteIndustrielle?: string | null;
  siteSize?: ParkSize;
  categorie1?: number;
  categorie2?: number;
  categorie3?: number;
  categories?: ProductCategoriesJson[];
  products?: ObservedProductInput[];
  otherProduct?: string;
  qualite?: string;
  brands?: ObservedBrandInput[];
  fournisseur?: string;
  competitors?: ObservedCompetitorInput[];
  specsTechniques?: string;
  sdkPosition?: SDKPosition;
  opportunity?: OpportunityInput;
  results?: VisitResult[];
  orderQuantities?: OrderQuantities;
  nextAction?: NextAction;
  nextActionDueAt?: string;
  note?: string;
};

export type VisitCreate = VisitFields & {
  roundId: number;
  startedAt: string;
  location: Location;
  opportunity: OpportunityInput;
  results: VisitResult[];
  produit_concerne?: produitConcerne[];
};

export type VisitPatch = VisitFields;

export type VisitReport = {
  id: string;
  visitId: string;
  version: number;
  roundId: string;
  commercialId: string;
  createdAt: string;
  updatedAt?: string;
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  syncStatus: SyncStatus;
  idempotencyKey: string;
  client: Client;
  newClient?: NewClientReport | null;
  location: Location;
  contactRole?: ContactRole;
  contactOther?: string;
  activityLevel?: ActivityLevel;
  activiteObservee?: {
    id: number;
    code: ActiviteObserveeCode;
    libelle: string;
  } | null;
  equipment: EquipementRef[];
  equipmentQuantities: Record<string, number>;
  constructionSite?: ConstructionSite;
  industrialSite?: IndustrialSite;
  resellerSite?: ResellerSite;
  siteSize?: ParkSize;
  categorie1?: CategorieRef | null;
  categorie2?: CategorieRef | null;
  categorie3?: CategorieRef | null;
  categories?: { categorie2: number; categorie3: number }[] | null;
  products: ObservedProduct[];
  otherProduct?: string;
  brands: ObservedBrand[];
  competitors: ObservedCompetitor[];
  sdkPosition?: SDKPosition;
  opportunity: Opportunity;
  results: VisitResult[];
  orderQuantities?: OrderQuantities;
  nextAction?: NextAction;
  nextActionDueAt?: string;
  note?: string;
  photos: VisitPhoto[];
  produitConcerne?: produitConcerne[] | null;
};

export type Round = {
  id: string;
  commercialId: string;
  nom: string | null;
  startedAt: string;
  closedAt?: string;
  status: RoundStatus;
  visitCount: number;
  syncStatus: SyncStatus;
};

export type DashboardRanking = {
  label: string;
  value: number;
};

export type DashboardData = {
  totalReports: number;
  uniqueClients: number;
  orders: number;
  opportunities: number;
  pendingSync: number;
  soloQuantity: number;
  semiCombinedQuantity: number;
  orderRate: number;
  opportunityRate: number;
  averageDurationSeconds: number;
  activityCounts: Record<string, number>;
  resultRanking: DashboardRanking[];
  sdkPositionRanking: DashboardRanking[];
  productRanking: DashboardRanking[];
  competitorRanking: DashboardRanking[];
  cityRanking: DashboardRanking[];
};

export const GPS_STATUS_LABELS: Record<GPSStatus, string> = {
  GPS_VALIDATED: "Validée",
  GPS_APPROXIMATE: "Approximative",
  GPS_UNAVAILABLE: "Indisponible",
};

export type produitConcerne = {
  categ: string;
  scateg: string;
  categ2: string;
  marque: string;
  couleur: string;
  finition: string;
};
