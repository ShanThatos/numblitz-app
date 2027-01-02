import { useQuery } from "@tanstack/react-query";
import { supabase } from "~/lib/clients";

export const useContact = () =>
  useQuery({
    queryKey: ["contact"],
    staleTime: 60 * 60_000,
    queryFn: async () =>
      (
        await supabase
          .from("contact")
          .select("name, company, address, phone, email")
          .single()
          .throwOnError()
      ).data,
  });
