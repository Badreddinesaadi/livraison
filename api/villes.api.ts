import { client } from "@/constants/client";

export type Ville = {
  id: number;
  designation: string; //name
};

export const ListVilles = async ({
  cleanName = true,
}: {
  cleanName?: boolean;
} = {}): Promise<Ville[] | null> => {
  const data = await client.request<Ville[]>({
    pathname: "/api/ville/ville.php",
    method: "GET",
    searchParams: {
      cleanName: cleanName ? "1" : "0",
    },
  });
  return data;
};
