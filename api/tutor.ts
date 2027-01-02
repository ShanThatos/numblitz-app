import {
  QueryClient,
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useSession, useUser } from "~/components/contexts/session";
import { isUnnamed } from "~/lib/tutorChats";
import { askTutor, TournamentRefusal } from "./tournaments";

import type { Figure } from "~/lib/figure";
import type { Photo } from "~/lib/photo";

export interface Drawing {
  width: number;
  height: number;
  about: string;
  shapes: {
    kind: "line" | "polygon" | "circle" | "dot" | "text";
    look: "plain" | "dashed" | "filled" | "strong";
    points: number[];
    radius?: number;
    text?: string;
  }[];
}

export interface TutorMessage {
  who: "student" | "tutor";
  text: string;
  has_photo?: boolean;
  photo?: string;
  figure?: Figure;
  drawing?: Drawing;
  page?: { name: string; title: string; category_name: string };
  new_chat?: { text: string; has_photo?: boolean; photo?: string };
  waiting?: boolean;
  failed?: boolean;
}

export interface TutorChat {
  id: string;
  title: string;
  messages: TutorMessage[];
}

type Tutor =
  | OpenTutor
  | { access: "member" }
  | {
      access: "permission";
      parent_email: string | null;
      name: string | null;
      is_off?: boolean;
    };

export type TutorAccess = Tutor["access"];

interface OpenTutor {
  access: "open";
  is_ready: boolean;
  chat: TutorChat | null;
}

const SAY = ["tutor-say"];

export const isWaiting = (chat: TutorChat | null | undefined) =>
  !!chat?.messages.at(-1)?.waiting;

const isWorthRepeating = (count: number, error: Error) =>
  count < 1 && !(error instanceof TournamentRefusal);

export const useTutor = (chat?: string, { enabled = true } = {}) => {
  const { session, loading } = useSession();
  const isSaying = useIsMutating({ mutationKey: SAY }) > 0;
  return useQuery({
    queryKey: ["tutor", session?.user.id, chat ?? "latest"],
    queryFn: () => askTutor<Tutor>(chat ? `?chat=${chat}` : ""),
    enabled: enabled && !loading,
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

export const useTutorChats = () => {
  const { session } = useSession();
  return useQuery({
    queryKey: ["tutor-chats", session?.user.id],
    queryFn: () => askTutor<ChatName[]>("/chats"),
    enabled: !!session,
    refetchInterval: ({ state: { data } }) =>
      !!data?.some((chat) => isUnnamed(chat)) && 5000,
    retry: isWorthRepeating,
  });
};

export const sendClearCode = () =>
  askTutor<{ id: string; email: string }>("/clear/code", {});

export const enterClearCode = async (id: string, code: string) => {
  await askTutor("/clear/enter", { id, code });
  return null;
};

export const forgetTutor = (client: QueryClient) => {
  client.removeQueries({ queryKey: ["tutor-photo"] });
  void client.resetQueries({ queryKey: ["tutor-chats"] });
  void client.resetQueries({ queryKey: ["tutor"] });
};

const photoKey = (user: string | undefined, id: string | undefined) => [
  "tutor-photo",
  user,
  id,
];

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

export const useSay = (onStart: (chat: string) => void) => {
  const user = useUser()?.id;
  const client = useQueryClient();
  const names = ["tutor-chats", user];
  const keyOf = (id: string) => ["tutor", user, id];
  const known = (id: string) => {
    const tutor = client.getQueryData<Tutor>(keyOf(id));
    return tutor?.access === "open" ? tutor.chat : null;
  };
  const saved = async (id: string) => {
    const tutor = await askTutor<Tutor>(`?chat=${id}`).catch(() => null);
    return tutor?.access === "open" ? tutor.chat : undefined;
  };
  const keep = (key: string, chat: TutorChat | null) =>
    client.setQueryData(keyOf(key), {
      access: "open",
      is_ready: true,
      chat,
    } satisfies OpenTutor);
  const keepPhoto = (chat: TutorChat, photo: Photo | null) => {
    const kept = chat.messages.findLast((x) => x.who === "student")?.photo;
    if (!kept || !photo) return;
    client.setQueryData(photoKey(user, kept), photo);
  };
  const say = useMutation({
    mutationKey: SAY,
    mutationFn: ({ id, isNew, text, photo }: Saying) =>
      askTutor<TutorChat>("/say", {
        ...(isNew ? { id } : { chat: id }),
        text,
        photo,
      }).catch(async (error: unknown) => {
        const chat =
          error instanceof TournamentRefusal ? null : await saved(id);
        const count = known(id)?.messages.length ?? 0;
        if (!chat || chat.messages.length < count) throw error;
        if (chat.messages.at(-1)?.failed) throw error;
        return chat;
      }),
    onMutate: ({ id, text, photo }) => {
      const before = known(id);
      const messages = before?.messages ?? [];
      const last = messages.at(-1);
      const isAgain = last?.failed && last.text === text;
      const photoId = photo && `${id}-${messages.length.toString()}`;
      if (photoId) client.setQueryData(photoKey(user, photoId), photo);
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
      const now = await saved(id);
      const chat = now === undefined ? before : now;
      if (chat?.messages.at(-1)?.failed) keepPhoto(chat, photo);
      keep(id, chat ?? null);
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey: names });
    },
  });
  return {
    ...say,
    isKept: (id: string) => {
      const last = known(id)?.messages.at(-1);
      return !!last?.waiting || !!last?.failed;
    },
  };
};

interface Saying {
  id: string;
  isNew: boolean;
  text: string;
  photo: Photo | null;
}
