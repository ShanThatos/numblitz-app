import { useQuery } from "@tanstack/react-query";
import { supabase } from "~/lib/clients";

/** It is kept in the database, so that it can change without an app release. */
export const useContact = () =>
  useQuery({
    queryKey: ["contact"],
    queryFn: async () =>
      (
        await supabase
          .from("contact")
          .select("name, company, address, phone, email")
          .single()
          .throwOnError()
      ).data,
  });
