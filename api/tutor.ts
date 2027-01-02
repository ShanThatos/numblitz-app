import {
  QueryClient,
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useSession, useUser } from "~/components/contexts/session";
import { Figure } from "~/lib/figure";
import { Refusal } from "~/lib/requests";
import { isUnnamed } from "~/lib/tutorChats";
import * as z from "zod/mini";
import { askTutor } from "./tournaments";

const Drawing = z.object({
  width: z.number(),
  height: z.number(),
  about: z.string(),
  shapes: z.array(
    z.object({
      kind: z.enum(["line", "polygon", "circle", "dot", "text"]),
      look: z.enum(["plain", "dashed", "filled", "strong"]),
      points: z.array(z.number()),
      radius: z.optional(z.number()),
      text: z.optional(z.string()),
    }),
  ),
});
export type Drawing = z.infer<typeof Drawing>;

const TutorMessage = z.object({
  who: z.enum(["student", "tutor"]),
  text: z.string(),
  has_photo: z.optional(z.boolean()),
  photo: z.optional(z.string()),
  figure: z.optional(Figure),
  drawing: z.optional(Drawing),
  page: z.optional(
    z.object({
      name: z.string(),
      title: z.string(),
      category_name: z.string(),
    }),
  ),
  new_chat: z.optional(
    z.object({
      text: z.string(),
      has_photo: z.optional(z.boolean()),
      photo: z.optional(z.string()),
    }),
  ),
  waiting: z.optional(z.boolean()),
  failed: z.optional(z.boolean()),
});
export type TutorMessage = z.infer<typeof TutorMessage>;

const TutorChat = z.object({
  id: z.string(),
  title: z.string(),
  messages: z.array(TutorMessage),
});
export type TutorChat = z.infer<typeof TutorChat>;

const OpenTutor = z.object({
  access: z.literal("open"),
  is_ready: z.boolean(),
  chat: z.nullable(TutorChat),
});
type OpenTutor = z.infer<typeof OpenTutor>;

const Tutor = z.discriminatedUnion("access", [
  OpenTutor,
  z.object({ access: z.literal("member") }),
  z.object({
    access: z.literal("permission"),
    parent_email: z.nullable(z.string()),
    name: z.nullable(z.string()),
    is_off: z.optional(z.boolean()),
  }),
]);
type Tutor = z.infer<typeof Tutor>;

export const TutorAccess = z.enum(["open", "member", "permission"]);
export type TutorAccess = z.infer<typeof TutorAccess>;

const SAY = ["tutor-say"];

export const isWaiting = (chat: TutorChat | null | undefined) =>
  !!chat?.messages.at(-1)?.waiting;

export const useTutor = (chat?: string, { enabled = true } = {}) => {
  const { session, loading } = useSession();
  const isSaying = useIsMutating({ mutationKey: SAY }) > 0;
  return useQuery({
    queryKey: ["tutor", session?.user.id, chat ?? "latest"],
    queryFn: () => askTutor(chat ? `?chat=${chat}` : "", Tutor),
    enabled: enabled && !loading,
    staleTime: Infinity,
    refetchInterval: ({ state: { data } }) =>
      !isSaying && data?.access === "open" && isWaiting(data.chat) && 3000,
  });
};

const ChatName = z.object({
  id: z.string(),
  title: z.string(),
  updated_at: z.string(),
});
type ChatName = z.infer<typeof ChatName>;

const Photo = z.object({ type: z.string(), data: z.string() });
type Photo = z.infer<typeof Photo>;

export const useTutorChats = () => {
  const { session } = useSession();
  return useQuery({
    queryKey: ["tutor-chats", session?.user.id],
    queryFn: () => askTutor("/chats", z.array(ChatName)),
    enabled: !!session,
    refetchInterval: ({ state: { data } }) =>
      !!data?.some((chat) => isUnnamed(chat)) && 5000,
  });
};

export const sendClearCode = () =>
  askTutor("/clear/code", z.object({ id: z.string(), email: z.string() }), {});

export const enterClearCode = async (id: string, code: string) => {
  await askTutor("/clear/enter", z.unknown(), { id, code });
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
    queryFn: () => askTutor(`/photo?id=${id ?? ""}`, Photo),
    enabled: !!id && !!user,
    staleTime: Infinity,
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
    const tutor = await client
      .query({
        queryKey: ["tutor-saved", id],
        queryFn: () => askTutor(`?chat=${id}`, Tutor),
        staleTime: 0,
        gcTime: 0,
      })
      .catch(() => null);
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
      askTutor("/say", TutorChat, {
        ...(isNew ? { id } : { chat: id }),
        text,
        photo,
      }).catch(async (error: unknown) => {
        const chat = error instanceof Refusal ? null : await saved(id);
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
