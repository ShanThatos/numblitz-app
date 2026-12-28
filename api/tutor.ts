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
  /** The tutor waits for the student to choose one of several questions. */
  asks_which?: boolean;
  /** What to ask in a new conversation, because this one is about something else. */
  new_chat?: { text: string; has_photo?: boolean; photo?: string };
}

export interface TutorChat {
  id: string;
  title: string;
  messages: TutorMessage[];
}

/** What this account may do. `member` is for everyone without the membership. */
type Tutor =
  | OpenTutor
  | { access: "member" }
  | {
      access: "permission";
      /** The address of the parent who signed up the student. */
      parent_email: string | null;
      name: string | null;
      /** A parent asked us to turn the tutor off, so no code opens it. */
      is_off?: boolean;
    };

export type TutorAccess = Tutor["access"];

interface OpenTutor {
  access: "open";
  /** Whether the server has a key for its AI model. */
  is_ready: boolean;
  chat: TutorChat | null;
}

const isWorthRepeating = (count: number, error: Error) =>
  count < 1 && !(error instanceof TournamentRefusal);

/**
 * The conversation with this id, or the latest. An error while there is no
 * tutor for this account.
 */
export const useTutor = (chat?: string) => {
  const { session, loading } = useSession();
  return useQuery({
    queryKey: ["tutor", session?.user.id, chat ?? "latest"],
    queryFn: () => askTutor<Tutor>(chat ? `?chat=${chat}` : ""),
    enabled: !loading,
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

/** Emails a parent the code that says yes to the tutor. */
export const sendTutorCode = (email: string) =>
  askTutor<{ id: string }>("/permission/code", { email });

export const enterTutorCode = async (id: string, code: string) => {
  await askTutor("/permission/enter", { id, code });
  return null;
};

/** These two are for the parent, whose email has the token. */
export const useTutorPermission = (token: string) =>
  useQuery({
    queryKey: ["tutor-permission", token],
    queryFn: () =>
      askTutor<{ name: string | null }>(`/permission?token=${token}`),
    retry: isWorthRepeating,
  });

export const useStopTutor = (token: string) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => askTutor("/permission/stop", { token }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["tutor"] }),
  });
};

/** Of the photos sent since the page was opened, by the id of their small copy, which is all that the server keeps. */
const largePhotos = new Map<string, ChosenPhoto>();
export const largePhoto = (id: string | undefined) =>
  id ? largePhotos.get(id) : undefined;

/** For a question that the student chooses only now, the server needs its photo once more. */
const photoAgain = (chat: TutorChat | null | undefined) => {
  if (!chat?.messages.at(-1)?.asks_which) return undefined;
  const photo = largePhoto(chat.messages.findLast((x) => x.photo)?.photo);
  return photo && { type: photo.type, data: photo.data };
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
        again: photo
          ? undefined
          : photoAgain(
              client.getQueryData<OpenTutor>(["tutor", user, order.chat])?.chat,
            ),
      }),
    onSuccess: (chat, { photo }) => {
      const kept = chat.messages.findLast((x) => x.who === "student")?.photo;
      if (kept && photo) {
        largePhotos.set(kept, photo);
        client.setQueryData(photoKey(user, kept), photo.small);
      }
      for (const key of [chat.id, "latest"])
        client.setQueryData(["tutor", user, key], {
          access: "open",
          is_ready: true,
          chat,
        } satisfies OpenTutor);
      void client.invalidateQueries({ queryKey: ["tutor-chats", user] });
    },
  });
};
