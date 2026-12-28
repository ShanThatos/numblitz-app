import {
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useSession, useUser } from "~/components/contexts/session";
import { isUnnamed } from "~/lib/tutorChats";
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
  /** On the last one, while the tutor thinks about it. */
  waiting?: boolean;
  /** On the last one, when no answer came. */
  failed?: boolean;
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

const SAY = ["tutor-say"];

/** Whether an answer is on its way, also if someone left the page meanwhile. */
export const isWaiting = (chat: TutorChat | null | undefined) =>
  !!chat?.messages.at(-1)?.waiting;

const isWorthRepeating = (count: number, error: Error) =>
  count < 1 && !(error instanceof TournamentRefusal);

/**
 * The conversation with this id, or the latest. An error while there is no
 * tutor for this account.
 */
export const useTutor = (chat?: string) => {
  const { session, loading } = useSession();
  // This page gets the answer by itself, unless it was loaded again meanwhile.
  const isSaying = useIsMutating({ mutationKey: SAY }) > 0;
  return useQuery({
    queryKey: ["tutor", session?.user.id, chat ?? "latest"],
    queryFn: () => askTutor<Tutor>(chat ? `?chat=${chat}` : ""),
    enabled: !loading,
    // The conversation on the screen is always the newest.
    staleTime: Infinity,
    refetchInterval: ({ state: { data } }) =>
      !isSaying && data?.access === "open" && isWaiting(data.chat) && 3000,
    retry: isWorthRepeating,
  });
};

interface ChatName {
  id: string;
  title: string;
  updated_at: string;
}

/** The names of all conversations, the newest first. */
export const useTutorChats = () => {
  const { session } = useSession();
  return useQuery({
    queryKey: ["tutor-chats", session?.user.id],
    queryFn: () => askTutor<ChatName[]>("/chats"),
    enabled: !!session,
    // One gets its name with the tutor's first answer.
    refetchInterval: ({ state: { data } }) =>
      !!data?.some((chat) => isUnnamed(chat)) && 5000,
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
  if (!chat?.messages.findLast((x) => x.who === "tutor")?.asks_which)
    return undefined;
  const photo = largePhoto(chat.messages.findLast((x) => x.photo)?.photo);
  return photo && { type: photo.type, data: photo.data };
};

/**
 * The message is in the conversation at once, and stays there if someone leaves
 * before the answer comes. If it fails, the conversation is as the server has it.
 */
export const useSay = (onStart: (chat: string) => void) => {
  const user = useUser()?.id;
  const client = useQueryClient();
  const names = ["tutor-chats", user];
  const keyOf = (id: string) => ["tutor", user, id];
  const known = (id: string) => {
    const tutor = client.getQueryData<Tutor>(keyOf(id));
    return tutor?.access === "open" ? tutor.chat : null;
  };
  const keep = (key: string, chat: TutorChat | null) =>
    client.setQueryData(keyOf(key), {
      access: "open",
      is_ready: true,
      chat,
    } satisfies OpenTutor);
  const keepPhoto = (chat: TutorChat, photo: ChosenPhoto | null) => {
    const kept = chat.messages.findLast((x) => x.who === "student")?.photo;
    if (!kept || !photo) return;
    largePhotos.set(kept, photo);
    client.setQueryData(photoKey(user, kept), photo.small);
  };
  const say = useMutation({
    mutationKey: SAY,
    mutationFn: ({ id, isNew, text, photo }: Saying) =>
      askTutor<TutorChat>("/say", {
        ...(isNew ? { id } : { chat: id }),
        text,
        photo: photo && { type: photo.type, data: photo.data },
        small: photo?.small,
        again: photo ? undefined : photoAgain(known(id)),
      }),
    onMutate: ({ id, text, photo }) => {
      const before = known(id);
      const messages = before?.messages ?? [];
      const last = messages.at(-1);
      const isAgain = last?.failed && last.text === text;
      const photoId = photo && `${id}-${messages.length.toString()}`;
      if (photoId) client.setQueryData(photoKey(user, photoId), photo.small);
      keep(id, {
        id,
        title: before?.title ?? "",
        messages: [
          ...(isAgain ? messages.slice(0, -1) : messages),
          {
            who: "student",
            text,
            ...(photoId && { has_photo: true, photo: photoId }),
            waiting: true,
          },
        ],
      });
      if (!before)
        client.setQueryData<ChatName[]>(
          names,
          (all) =>
            all && [
              { id, title: "", updated_at: new Date().toISOString() },
              ...all,
            ],
        );
      onStart(id);
      return before;
    },
    onSuccess: (chat, { photo }) => {
      keepPhoto(chat, photo);
      keep(chat.id, chat);
      keep("latest", chat);
    },
    onError: async (_error, { id, photo }, before) => {
      const saved = await askTutor<Tutor>(`?chat=${id}`).catch(() => null);
      const chat = saved?.access === "open" ? saved.chat : before;
      if (chat?.messages.at(-1)?.failed) keepPhoto(chat, photo);
      // Without a chat, it is as if it never began.
      keep(id, chat ?? null);
    },
    onSettled: () => {
      // Nobody has to wait for the names.
      void client.invalidateQueries({ queryKey: names });
    },
  });
  return {
    ...say,
    /** Whether the conversation has a message that wasn't answered, so that nobody types it again. */
    isKept: (id: string) => {
      const last = known(id)?.messages.at(-1);
      return !!last?.waiting || !!last?.failed;
    },
  };
};

interface Saying {
  /** The conversation, or what a new one is to be called by. */
  id: string;
  isNew: boolean;
  text: string;
  photo: ChosenPhoto | null;
}
