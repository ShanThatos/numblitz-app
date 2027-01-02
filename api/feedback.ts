import { useMutation } from "@tanstack/react-query";
import { supabase } from "~/lib/clients";
import Constants from "expo-constants";
import { Platform } from "react-native";

export const MOST_LETTERS = 1000;

export const useSendFeedback = () =>
  useMutation({
    mutationFn: async ({
      message,
      page,
    }: {
      message: string;
      page: string;
    }) => {
      const version = Constants.expoConfig?.version ?? "";
      await supabase
        .rpc("send_feedback", {
          message,
          page,
          app: `${Platform.OS} ${version}`.trim(),
        })
        .throwOnError();
    },
  });
