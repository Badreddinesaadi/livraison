import { client } from "@/constants/client";
import {
  GeoClient,
  GeocodeClientsBatch,
  RoundMapData,
  VisitMapPoint,
} from "@/types/carte.types";

export const listGeoClients = async (): Promise<GeoClient[]> => {
  const data = await client.request<GeoClient[]>({
    pathname: "/api/users/clients.php",
    method: "GET",
    searchParams: { withGeography: "true" },
    isDebug: true,
  });
  return data ?? [];
};

export const geocodeClients = async ({
  limit = 50,
  retry,
}: {
  limit?: number;
  retry?: boolean;
} = {}): Promise<GeocodeClientsBatch | null> => {
  return client.request<GeocodeClientsBatch>({
    pathname: "/api/users/geocode_clients.php",
    method: "GET",
    searchParams: {
      limit,
      ...(retry ? { retry: 1 } : {}),
    },
    isDebug: true,
  });
};

export const getRoundMap = async ({
  roundId,
}: {
  roundId: string;
}): Promise<RoundMapData | null> => {
  return client.request<RoundMapData>({
    pathname: "/api/rounds/map.php",
    method: "GET",
    searchParams: { roundId },
    isDebug: true,
  });
};

export const getVisitsMap = async ({
  from,
  to,
  clientId,
  city,
  commercialId,
}: {
  from: string;
  to: string;
  clientId?: string;
  city?: string;
  commercialId?: string;
}): Promise<VisitMapPoint[]> => {
  const data = await client.request<VisitMapPoint[]>({
    pathname: "/api/rounds/visits_map.php",
    method: "GET",
    searchParams: { from, to, clientId, city, commercialId },
    isDebug: true,
  });
  return data ?? [];
};
