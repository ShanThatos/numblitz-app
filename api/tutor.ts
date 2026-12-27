import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession, useUser } from "~/components/contexts/session";
import { askTutor, TournamentRefusal } from "./tournaments";

import type { Figure } from "~/lib/figure";
import type { Photo } from "~/lib/photo";

/** The first kind of drawing, which older conversations still have. */
export interface Drawing {
  width: number;
  height: number;
  /** What it shows, for screen readers. */
  about: string;
  shapes: {
    kind: "line" | "polygon" | "circle" | "dot" | "text";
    look: "plain" | "dashed" | "filled" | "strong";
    /** x and y in turn, from the top left. */
    points: number[];
    radius?: number;
    text?: string;
  }[];
}

export interface TutorMessage {
  who: "student" | "tutor";
  text: string;
  /** The photo itself isn't kept. */
  has_photo?: boolean;
  figure?: Figure;
  drawing?: Drawing;
  page?: { name: string; title: string; category_name: string };
  /** What the owner would have said instead. */
  note?: string;
}

export interface TutorChat {
  id: string;
  messages: TutorMessage[];
}

interface Tutor {
  /** Whether the server has a key for its AI model. */
  is_ready: boolean;
  chat: TutorChat | null;
}

/** An error for everyone who doesn't have the tutor, as if there were none. */
export const useTutor = () => {
  const { session } = useSession();
  return useQuery({
    queryKey: ["tutor", session?.user.id],
    queryFn: () => askTutor<Tutor>(""),
    enabled: !!session,
    // The conversation on the screen is always the newest.
    staleTime: Infinity,
    retry: (count, error) => count < 1 && !(error instanceof TournamentRefusal),
  });
};

const useChangeTutor = <Order>(path: string) => {
  const user = useUser()?.id;
  const client = useQueryClient();
  return useMutation({
    mutationFn: (order: Order) => askTutor<TutorChat>(path, order),
    onSuccess: (chat) => {
      client.setQueryData(["tutor", user], { is_ready: true, chat });
    },
  });
};

/** Without a chat it starts a new one. */
export const useSay = () =>
  useChangeTutor<{ chat: string | null; text: string; photo: Photo | null }>(
    "/say",
  );

export const useNote = () =>
  useChangeTutor<{ chat: string; index: number; note: string }>("/note");
