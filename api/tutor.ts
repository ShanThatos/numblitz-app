import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession, useUser } from "~/components/contexts/session";
import { askTutor, TournamentRefusal } from "./tournaments";

import type { Figure } from "~/lib/figure";
import type { ChosenPhoto, Photo } from "~/lib/photo";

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
  has_photo?: boolean;
  /** The id of its small copy. Older photos have none. */
  photo?: string;
  figure?: Figure;
  drawing?: Drawing;
  page?: { name: string; title: string; category_name: string };
  /** What to ask in a new conversation, because this one is about something else. */
  new_chat?: { text: string; has_photo?: boolean; photo?: string };
}

export interface TutorChat {
  id: string;
  title: string;
  messages: TutorMessage[];
}

interface Tutor {
  /** Whether the server has a key for its AI model. */
  is_ready: boolean;
  chat: TutorChat | null;
}

const isWorthRepeating = (count: number, error: Error) =>
  count < 1 && !(error instanceof TournamentRefusal);

/**
 * The conversation with this id, or the latest. An error for everyone who
 * doesn't have the tutor, as if there were none.
 */
export const useTutor = (chat?: string) => {
  const { session } = useSession();
  return useQuery({
    queryKey: ["tutor", session?.user.id, chat ?? "latest"],
    queryFn: () => askTutor<Tutor>(chat ? `?chat=${chat}` : ""),
    enabled: !!session,
    // The conversation on the screen is always the newest.
    staleTime: Infinity,
    retry: isWorthRepeating,
  });
};

/** The names of all conversations, the newest first. */
export const useTutorChats = () => {
  const { session } = useSession();
  return useQuery({
    queryKey: ["tutor-chats", session?.user.id],
    queryFn: () =>
      askTutor<{ id: string; title: string; updated_at: string }[]>("/chats"),
    enabled: !!session,
    retry: isWorthRepeating,
  });
};

const photoKey = (user: string | undefined, id: string | undefined) => [
  "tutor-photo",
  user,
  id,
];

/** The small copy of a photo in a conversation. */
export const useTutorPhoto = (id: string | undefined) => {
  const user = useUser()?.id;
  return useQuery({
    queryKey: photoKey(user, id),
    queryFn: () => askTutor<Photo>(`/photo?id=${id ?? ""}`),
    enabled: !!id && !!user,
    staleTime: Infinity,
    retry: isWorthRepeating,
  });
};

/** Without a chat it starts a new one. */
export const useSay = () => {
  const user = useUser()?.id;
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      photo,
      ...order
    }: {
      chat: string | null;
      text: string;
      photo: ChosenPhoto | null;
    }) =>
      askTutor<TutorChat>("/say", {
        ...order,
        photo: photo && { type: photo.type, data: photo.data },
        small: photo?.small,
      }),
    onSuccess: (chat, { photo }) => {
      const kept = chat.messages.findLast((x) => x.who === "student")?.photo;
      if (kept && photo) client.setQueryData(photoKey(user, kept), photo.small);
      for (const key of [chat.id, "latest"])
        client.setQueryData(["tutor", user, key], { is_ready: true, chat });
      void client.invalidateQueries({ queryKey: ["tutor-chats", user] });
    },
  });
};
