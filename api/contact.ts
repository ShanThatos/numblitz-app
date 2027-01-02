import { useQuery } from "@tanstack/react-query";
import { supabase } from "~/lib/clients";

export const useContact = () =>
  useQuery({
    queryKey: ["contact"],
    // It hardly ever changes, and the footer of every section asks for it.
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
