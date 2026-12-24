import { client, Pagination } from "@/constants/client";
import {
  RapportOuverture,
  RapportOuvertureFilters,
  RapportOuverturePayload,
} from "@/types/rapport-ouverture.types";

const PATH = "/api/homescreen/rapport_visite.php";

export const listRapportsOuverture = async ({
  page,
  perPage = 20,
  search,
  filters,
}: {
  page: number;
  perPage?: number;
  search?: string;
  filters?: RapportOuvertureFilters;
}) => {
  const result = await client.request<RapportOuverture[]>({
    pathname: PATH,
    method: "GET",
    searchParams: {
      page,
      perPage,
      search,
      statut: filters?.statut,
      dateFrom: filters?.dateFrom,
      dateTo: filters?.dateTo,
    },
    isDebug: false,
    withPagination: true,
  });

  return {
    data: result.data,
    pagination: result.pagination as Pagination | null,
  };
};

export const getRapportOuvertureById = async ({ id }: { id: string }) => {
  return client.request<RapportOuverture>({
    pathname: PATH,
    method: "GET",
    searchParams: { id },
    isDebug: false,
  });
};

export const createRapportOuverture = async (
  payload: RapportOuverturePayload,
) => {
  return client.request<RapportOuverture>({
    pathname: PATH,
    method: "POST",
    body: { ...payload, statut: "Brouillon" as const },
    isDebug: true,
  });
};

export const updateRapportOuverture = async ({
  id,
  payload,
}: {
  id: string;
  payload: RapportOuverturePayload;
}) => {
  return client.request<RapportOuverture>({
    pathname: PATH,
    method: "PUT",
    searchParams: { id },
    body: payload,
    isDebug: true,
  });
};

export const deleteRapportOuverture = async ({ id }: { id: string }) => {
  return client.request<null>({
    pathname: PATH,
    method: "DELETE",
    searchParams: { id },
    isDebug: true,
  });
};

export const envoyerRapportOuverture = async ({ id }: { id: string }) => {
  return client.request<RapportOuverture>({
    pathname: PATH,
    method: "POST",
    searchParams: { id, action: "envoyer" },
    isDebug: true,
  });
};
