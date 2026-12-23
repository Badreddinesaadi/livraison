import { User } from "@/types/auth.types";

export type PermissionAction =
  | "CREATE"
  | "UPDATE"
  | "LIST"
  | "DELETE"
  | "CLOSE_BL"
  | "ACHEVER_BL";
export type PermissionModule = keyof User["permission"];

const VOYAGE_ACTIONS: PermissionAction[] = [
  "CREATE",
  "UPDATE",
  "LIST",
  "DELETE",
  "CLOSE_BL",
  "ACHEVER_BL",
];

const RETOUR_ACTIONS: PermissionAction[] = [
  "CREATE",
  "UPDATE",
  "LIST",
  "DELETE",
  "ACHEVER_BL",
];

const PROJET_ACTIONS: PermissionAction[] = [
  "CREATE",
  "UPDATE",
  "LIST",
  "DELETE",
];

const ROTATION_ACTIONS: PermissionAction[] = [
  "CREATE",
  "UPDATE",
  "LIST",
  "DELETE",
];

const RAPPORT_QUALITE_ACTIONS: PermissionAction[] = [
  "CREATE",
  "UPDATE",
  "LIST",
  "DELETE",
];

export const hasModulePermission = (
  user: User | null | undefined,
  module: PermissionModule,
  action: PermissionAction,
) => {
  return user?.permission?.[module]?.includes(action) === true;
};

export const hasAnyModulePermission = (
  user: User | null | undefined,
  module: PermissionModule,
  actions: PermissionAction[],
) => {
  return actions.some((action) => hasModulePermission(user, module, action));
};

export const hasVoyagePermission = (
  user: User | null | undefined,
  action: PermissionAction,
) => {
  return hasModulePermission(user, "voyage", action);
};

export const canAccessVoyageModule = (user: User | null | undefined) => {
  return hasAnyModulePermission(user, "voyage", VOYAGE_ACTIONS);
};

export const hasRetourPermission = (
  user: User | null | undefined,
  action: PermissionAction,
) => {
  return hasModulePermission(user, "retour", action);
};

export const canAccessRetourModule = (user: User | null | undefined) => {
  return hasAnyModulePermission(user, "retour", RETOUR_ACTIONS);
};

export const hasProjetPermission = (
  user: User | null | undefined,
  action: PermissionAction,
) => {
  return hasModulePermission(user, "projet", action);
};

export const canAccessProjetModule = (user: User | null | undefined) => {
  return hasAnyModulePermission(user, "projet", PROJET_ACTIONS);
};

export const hasRotationPermission = (
  user: User | null | undefined,
  action: PermissionAction,
) => {
  return hasModulePermission(user, "rotation", action);
};

export const canAccessRotationModule = (user: User | null | undefined) => {
  return hasAnyModulePermission(user, "rotation", ROTATION_ACTIONS);
};

export const hasRapportQualitePermission = (
  user: User | null | undefined,
  action: PermissionAction,
) => {
  return hasModulePermission(user, "rapport qualite", action);
};

export const canAccessRapportQualiteModule = (
  user: User | null | undefined,
) => {
  return hasAnyModulePermission(
    user,
    "rapport qualite",
    RAPPORT_QUALITE_ACTIONS,
  );
};

const DEMANDE_TRANSFERT_ACTIONS: PermissionAction[] = [
  "CREATE",
  "UPDATE",
  "LIST",
  "DELETE",
];

export const hasDemandeTransfertPermission = (
  user: User | null | undefined,
  action: PermissionAction,
) => {
  return hasModulePermission(user, "demande de transfert", action);
};

export const canAccessDemandeTransfertModule = (
  user: User | null | undefined,
) => {
  return hasAnyModulePermission(
    user,
    "demande de transfert",
    DEMANDE_TRANSFERT_ACTIONS,
  );
};

const PREPARATION_DEVIS_ACTIONS: PermissionAction[] = ["LIST", "UPDATE"];

export const hasPreparationDevisPermission = (
  user: User | null | undefined,
  action: PermissionAction,
) => {
  return hasModulePermission(user, "preparation devis", action);
};

export const canAccessPreparationDevisModule = (
  user: User | null | undefined,
) => {
  return hasAnyModulePermission(
    user,
    "preparation devis",
    PREPARATION_DEVIS_ACTIONS,
  );
};

const RAPPORT_VISITE_ACTIONS: PermissionAction[] = [
  "CREATE",
  "UPDATE",
  "LIST",
  "DELETE",
  "ACHEVER_BL",
];

export const hasRapportVisitePermission = (
  user: User | null | undefined,
  action: PermissionAction,
) => {
  return hasModulePermission(user, "rapport terrain", action);
};

export const canAccessRapportVisiteModule = (user: User | null | undefined) => {
  return hasAnyModulePermission(
    user,
    "rapport terrain",
    RAPPORT_VISITE_ACTIONS,
  );
};

const RAPPORT_OUVERTURE_ACTIONS: PermissionAction[] = [
  "CREATE",
  "UPDATE",
  "LIST",
  "DELETE",
];

export const hasRapportOuverturePermission = (
  user: User | null | undefined,
  action: PermissionAction,
) => {
  return hasModulePermission(user, "rapport_ouverture_client", action);
};

export const canAccessRapportOuvertureModule = (
  user: User | null | undefined,
) => {
  return hasAnyModulePermission(
    user,
    "rapport_ouverture_client",
    RAPPORT_OUVERTURE_ACTIONS,
  );
};

export const isRapportOuvertureAdmin = (user: User | null | undefined) => {
  return user?.role === "admin";
};
