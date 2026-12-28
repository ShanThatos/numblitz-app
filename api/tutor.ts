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

/** What this account may do. `member` is for everyone without the membership. */
type Tutor =
  | OpenTutor
  | { access: "member" }
  | {
      access: "permission";
      /** The address of the parent who signed up the student. */
      parent_email: string | null;
      name: string | null;
    };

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
export const useTutor = (chat?: string, { enabled = true } = {}) => {
  const { session, loading } = useSession();
  return useQuery({
    queryKey: ["tutor", session?.user.id, chat ?? "latest"],
    queryFn: () => askTutor<Tutor>(chat ? `?chat=${chat}` : ""),
    enabled: enabled && !loading,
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

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The server never works longer than this on an answer. */
const MOST_MS = 150_000;

interface Order {
  chat: string | null;
  text: string;
  photo: ChosenPhoto | null;
}

/**
 * The conversation with the answer to a message whose connection broke, as when an iPhone puts the app
 * to sleep. The server goes on without us and saves the answer, so sending it again would ask twice.
 * Undefined if it never got the message.
 */
const findAnswer = async (
  order: Order,
  /** From before the message. */
  known: TutorChat | null | undefined,
  sentAt: number,
) => {
  const brokeAfter = Date.now() - sentAt;
  // Without internet it breaks at once, and then nothing is on its way.
  const end = sentAt + (brokeAfter > 5000 ? MOST_MS : brokeAfter + 6000);
  for (;;) {
    const isLast = Date.now() >= end;
    const now = await askTutor<Tutor>(
      order.chat ? `?chat=${order.chat}` : "",
    ).catch(() => null);
    const chat = now?.access === "open" ? now.chat : null;
    const isNew = order.chat
      ? (chat?.messages.length ?? 0) > (known?.messages.length ?? Infinity)
      : !!chat && chat.id !== known?.id;
    const said = chat?.messages.findLast((x) => x.who === "student");
    if (
      chat &&
      isNew &&
      said?.text === order.text &&
      !!said.has_photo === !!order.photo
    )
      return chat;
    if (isLast) return undefined;
    await wait(3000);
  }
};

/** Without a chat it starts a new one. */
export const useSay = () => {
  const user = useUser()?.id;
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (order: Order) => {
      const { photo, ...rest } = order;
      const before = client.getQueryData<Tutor>([
        "tutor",
        user,
        order.chat ?? "latest",
      ]);
      const known = before?.access === "open" ? before.chat : undefined;
      const sentAt = Date.now();
      try {
        return await askTutor<TutorChat>("/say", {
          ...rest,
          photo: photo && { type: photo.type, data: photo.data },
          small: photo?.small,
        });
      } catch (error) {
        if (error instanceof TournamentRefusal) throw error;
        const answered = await findAnswer(order, known, sentAt);
        if (!answered) throw error;
        return answered;
      }
    },
    onSuccess: (chat, { photo }) => {
      const kept = chat.messages.findLast((x) => x.who === "student")?.photo;
      if (kept && photo) client.setQueryData(photoKey(user, kept), photo.small);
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
