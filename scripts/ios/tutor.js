// The math tutor for the app under test, in the shapes that the function `tutor`
// in numblitz-server gives. Its words are made up here, so no AI is asked.
const crypto = require("node:crypto");

const { CODE } = require("./contest");

const RECTANGLE = {
  about:
    "A rectangle. Its width is w. Its length is cut into three pieces, and each is w.",
  items: [
    {
      type: "shaded",
      loops: [
        [
          [0, 0],
          [3, 0],
          [3, 1],
          [0, 1],
        ],
      ],
    },
    ...[1, 2].map((x) => ({
      type: "line",
      look: "dashed",
      points: [
        [x, 0],
        [x, 1],
      ],
      color: "gray",
    })),
    {
      type: "outline",
      points: [
        [0, 0],
        [3, 0],
        [3, 1],
        [0, 1],
      ],
    },
    ...[0, 1, 2].map((x) => ({
      type: "side",
      points: [
        [x, 0],
        [x + 1, 0],
      ],
      text: "$w$",
      color: "blue",
    })),
    {
      type: "side",
      points: [
        [0, 1],
        [0, 0],
      ],
      text: "$w$",
      color: "red",
    },
  ],
};

const state = {
  // Newest first.
  chats: [],
  photos: {},
  // About the newest photo that the app sent.
  sentPhoto: null,
  // Set to true to save the next answer but never send it, as when an iPhone
  // puts the app to sleep.
  loseNextAnswer: false,
};

/** The size in a JPEG, and whether it still says where it was taken. */
const readJpeg = ({ type, data }) => {
  const bytes = Buffer.from(data, "base64");
  let at = 2;
  while (at < bytes.length) {
    const kind = bytes[at + 1];
    if (kind >= 0xc0 && kind <= 0xc2) break;
    at += 2 + bytes.readUInt16BE(at + 2);
  }
  return {
    type,
    kilobytes: Math.round(bytes.length / 1024),
    height: bytes.readUInt16BE(at + 5),
    width: bytes.readUInt16BE(at + 7),
    isPrivate: bytes.includes("Exif") || bytes.includes("Test camera"),
  };
};

const NEW = "That’s something new, so it needs its own chat.";

const answerTo = (chat, text) => {
  if (/prime/.test(text) && chat.messages.length > 1) {
    return { text: NEW, new_chat: { text } };
  }
  const told = chat.messages.filter(({ who }) => who === "tutor").length;
  return [
    {
      text: "Call the width $w$. Then the length is three of them.\nHow many $w$’s go all the way around?",
      figure: RECTANGLE,
    },
    {
      text: "Yes! That turns the words into an equation.\n$2(3w + w) = 48$\n$8w = 48$\n$w = \\underline{\\quad}$\nWhat goes in the blank?",
      page: {
        name: "area_perimeter_volume",
        title: "Area, Perimeter & Volume",
        category_name: "misc",
      },
    },
    { text: "Right, **6**. Now, how long is the rectangle?" },
  ][Math.min(told, 2)];
};

// The app chooses the id of a new chat.
const say = ({ chat: id, id: newId, text, photo }) => {
  let chat = state.chats.find((x) => x.id === id);
  if (!chat) {
    chat = {
      id: newId,
      title: text.slice(0, 80) || "Area of a rectangle",
      messages: [],
    };
  }
  const said = { who: "student", text };
  if (photo) {
    state.sentPhoto = readJpeg(photo);
    said.has_photo = true;
    said.photo = crypto.randomUUID();
    state.photos[said.photo] = photo;
  }
  const messages = [...chat.messages, said];
  const answer = answerTo({ messages }, text);
  chat.messages = [...messages, { who: "tutor", ...answer }];
  chat.updated_at = new Date().toISOString();
  state.chats = [chat, ...state.chats.filter((x) => x !== chat)];
  return chat;
};

/** Undefined for a request that it doesn't know. */
const handle = async (
  route,
  { params, body, signedIn, isMember, hasPermission, parentEmail },
) => {
  const access =
    !signedIn || !isMember ? "member" : hasPermission ? "open" : "permission";
  if (route === "GET " && access !== "open") {
    return {
      json: {
        access,
        ...(access === "permission" && {
          parent_email: "parent@example.com",
          name: "Maya",
        }),
      },
    };
  }
  // For every account whose parent gave an address, also without the tutor.
  if (signedIn && parentEmail) {
    if (route === "POST /delete/code")
      return { json: { id: "code-1", email: parentEmail } };
    if (route === "POST /delete/enter")
      return body.code === CODE
        ? { json: {} }
        : { status: 422, json: { detail: "This code isn't right" } };
  }
  if (access !== "open") return undefined;
  switch (route) {
    case "GET ": {
      const id = params.get("chat");
      const chat = id ? state.chats.find((x) => x.id === id) : state.chats[0];
      return { json: { access, is_ready: true, chat: chat ?? null } };
    }
    case "GET /chats":
      return {
        json: state.chats.map(({ id, title, updated_at }) => ({
          id,
          title,
          updated_at,
        })),
      };
    case "GET /photo":
      return { json: state.photos[params.get("id")] };
    case "POST /say": {
      const chat = say(body);
      await new Promise((resolve) => setTimeout(resolve, 2500));
      if (state.loseNextAnswer) {
        state.loseNextAnswer = false;
        return { lost: true };
      }
      return { json: chat };
    }
  }
  return undefined;
};

module.exports = { state, handle, RECTANGLE };
