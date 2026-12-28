import {
  NewClientDraft,
  NewClientInput,
  NewClientReport,
} from "@/types/rvt.types";

export const DEFAULT_PHONE_PREFIX = "+212";

export const EMPTY_NEW_CLIENT_DRAFT: NewClientDraft = {
  typeClient: null,
  raisonSociale: "",
  civilite: null,
  nom: "",
  prenom: "",
  plafond: "",
  villeId: null,
  ville: "",
  telephone: DEFAULT_PHONE_PREFIX,
};

export const createEmptyNewClientDraft = (): NewClientDraft => ({
  ...EMPTY_NEW_CLIENT_DRAFT,
});

export const toNewClientDraft = (
  report: NewClientReport,
): NewClientDraft => ({
  typeClient: report.typeClient,
  raisonSociale: report.raisonSociale ?? "",
  civilite: report.civilite ?? null,
  nom: report.nom ?? "",
  prenom: report.prenom ?? "",
  plafond: report.plafond != null ? String(report.plafond) : "",
  villeId: report.villeId ?? null,
  ville: report.ville ?? "",
  telephone: report.telephone || DEFAULT_PHONE_PREFIX,
});

const E164_REGEX = /^\+[1-9]\d{7,14}$/;

export const normalizePhone = (value: string) => {
  let cleaned = value.trim().replace(/[\s().-]/g, "");
  if (cleaned.startsWith("00")) {
    cleaned = `+${cleaned.slice(2)}`;
  }
  return cleaned;
};

export const parsePlafond = (value: string): number | null => {
  const cleaned = value.trim().replace(/\s/g, "").replace(",", ".");
  if (!cleaned || !/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return parsed;
};

export const validateNewClientDraft = (
  draft: NewClientDraft,
): string | null => {
  if (!draft.typeClient) {
    return "Sélectionnez le type de client (Entreprise ou Particulier).";
  }

  if (draft.typeClient === "entreprise") {
    if (!draft.raisonSociale.trim()) {
      return "La raison sociale est requise.";
    }
  } else {
    if (!draft.civilite) {
      return "La civilité (M ou Mme) est requise.";
    }
    if (!draft.nom.trim()) {
      return "Le nom est requis.";
    }
    if (!draft.prenom.trim()) {
      return "Le prénom est requis.";
    }
  }

  if (draft.plafond.trim() && parsePlafond(draft.plafond) === null) {
    return "Saisissez un plafond valide (0 ou plus).";
  }

  if (draft.villeId == null) {
    return "Sélectionnez une ville.";
  }

  const telephone = normalizePhone(draft.telephone);
  if (!telephone || telephone === DEFAULT_PHONE_PREFIX) {
    return "Le numéro de téléphone est requis.";
  }
  if (!E164_REGEX.test(telephone)) {
    return "Numéro de téléphone invalide. Utilisez le format international (ex. +212612345678).";
  }

  return null;
};

export const toNewClientInput = (draft: NewClientDraft): NewClientInput => {
  const plafond = parsePlafond(draft.plafond);
  const common = {
    ...(plafond !== null ? { plafond } : {}),
    villeId: draft.villeId ?? 0,
    telephone: normalizePhone(draft.telephone),
  };

  if (draft.typeClient === "entreprise") {
    return {
      typeClient: "entreprise",
      raisonSociale: draft.raisonSociale.trim(),
      ...common,
    };
  }

  return {
    typeClient: "particulier",
    civilite: draft.civilite ?? undefined,
    nom: draft.nom.trim(),
    prenom: draft.prenom.trim(),
    ...common,
  };
};

export const getNewClientDisplayName = (draft: NewClientDraft) => {
  if (draft.typeClient === "entreprise") return draft.raisonSociale.trim();
  return [draft.civilite, draft.nom.trim(), draft.prenom.trim()]
    .filter(Boolean)
    .join(" ");
};

export const formatPlafond = (plafond: number) =>
  `${plafond.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} DH`;
