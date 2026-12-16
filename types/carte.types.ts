import { GPSStatus, Round, SyncStatus, VisitResult } from "@/types/rvt.types";

export type LocationLevel = "adresse" | "ville" | "manuel" | "introuvable";

export type GeoClient = {
  id: number;
  type: "client" | "prospect";
  societe: string;
  ville: string;
  telephone: string;
  adresse: string;
  commercial_nom?: string;
  categorie_client?: string;
  activite_nom?: string;
  latitude: number | null;
  longitude: number | null;
  locationLevel: LocationLevel | null;
  coordinatesStale: boolean;
  locationUpdatedAt: string | null;
};

export type GeocodeClientsBatch = {
  totalATraiter: number;
  limit: number;
  log: string;
};

export type RoundMapPoint = {
  visitId: string;
  clientId: string;
  clientName: string;
  city: string | null;
  startedAt: string;
  completedAt?: string | null;
  locationStatus: GPSStatus;
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  cityFromGps?: string | null;
  results?: VisitResult[];
};

export type UnlocatedVisit = {
  visitId: string;
  clientId: string;
  clientName: string;
  city?: string | null;
  startedAt: string;
  locationStatus: GPSStatus;
  reason: "missing_coordinates" | "invalid_coordinates" | "gps_unavailable";
};

export type RoundMapData = {
  round: Round & {
    nom?: string | null;
    closedAt?: string | null;
  };
  points: RoundMapPoint[];
  unlocated: UnlocatedVisit[];
};

export type VisitMapPoint = {
  visitId: string;
  roundId: string;
  clientId: string;
  clientName: string;
  city?: string | null;
  commercialId?: string | null;
  commercialName?: string | null;
  visitedAt: string;
  locationStatus: GPSStatus;
  latitude: number | null;
  longitude: number | null;
  results?: VisitResult[];
};

export type { GPSStatus, Round, SyncStatus, VisitResult };
