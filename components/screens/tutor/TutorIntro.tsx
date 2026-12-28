import { useMaySell, useMembership } from "~/api/membership";
import { useSession } from "~/components/contexts/session";
import { SectionBar } from "~/components/screens/sections/SectionBar";
import { SectionPage } from "~/components/screens/sections/SectionPage";
import { Button } from "~/components/ui/Button";
import { Text } from "~/components/ui/Text";
import useWideScreen from "~/hooks/use-wide-screen";
import { useRouter } from "expo-router";
import { Platform, View } from "react-native";
import { Said, TutorSaid } from "./Message";

import type { TutorMessage } from "~/api/tutor";
import type { Figure } from "~/lib/figure";

/** A rectangle, with its length cut into three pieces like its width. */
const RECTANGLE: Figure = {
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
      type: "line" as const,
      look: "dashed" as const,
      points: [
        [x, 0],
        [x, 1],
      ] as [number, number][],
      color: "gray" as const,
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
      type: "side" as const,
      points: [
        [x, 0],
        [x + 1, 0],
      ] as [number, number][],
      text: "$w$",
      color: "blue" as const,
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

/** Made up for this page. It shows how the tutor teaches, with the parts that a real chat has. */
const EXAMPLE: TutorMessage[] = [
  {
    who: "student",
    text: "A rectangle is 3 times as long as it is wide. Its perimeter is 48. What is its area?",
  },
  {
    who: "tutor",
    text: "Call the width $w$. Then the length is three of them.\nHow many $w$’s go all the way around?",
    figure: RECTANGLE,
  },
  { who: "student", text: "8" },
  {
    who: "tutor",
    text: "Yes! That turns the words into an equation.\n$8w = 48$\n$w = 6$\nNow, how long is the rectangle?",
  },
  { who: "student", text: "18, so the area is 6 × 18 = 108" },
  {
    who: "tutor",
    text: "Right, **108**. One letter for what you don’t know, and the rest was algebra.",
  },
];

const nothing = () => undefined;

const ExampleChat = () => (
  <View
    role="figure"
    aria-label="An example chat with the tutor"
    className="gap-5 rounded-[22px] border border-line bg-page p-4"
  >
    <Text className="text-[15px] text-soft font-semibold">Example</Text>
    {EXAMPLE.map((message, i) =>
      message.who === "student" ? (
        <Said key={i} text={message.text} />
      ) : (
        <TutorSaid key={i} message={message} onNewChat={nothing} />
      ),
    )}
  </View>
);

/** The only way in while nobody can pay is a code. Later the same button leads to the price. */
const GetMembership = () => {
  const router = useRouter();
  const { session } = useSession();
  const { data: membership } = useMembership();
  const maySell = useMaySell();
  return (
    <View className="gap-3">
      <Text className="text-lg leading-7">
        The tutor comes with a NumBlitz membership.
      </Text>
      {/* An iPhone app that can't sell it can't say how to get one either. */}
      {maySell && (
        <Button
          onPress={() => {
            router.push("/membership");
          }}
        >
          {membership?.is_on || Platform.OS !== "web"
            ? "See the membership"
            : "Enter a membership code"}
        </Button>
      )}
      {!session && (
        <Button
          look="outline"
          onPress={() => {
            router.push("/profile");
          }}
        >
          I’m a member. Sign in
        </Button>
      )}
    </View>
  );
};

/** What everyone but members sees. */
export function TutorIntro() {
  const wide = useWideScreen();
  const words = (
    <View className="gap-4">
      <Text className="text-[19px] leading-7">
        An AI tutor that guides you to the answer, and explains the ideas along
        the way.
      </Text>
      <Text className="leading-6 text-soft">
        Type any competition math problem, or add a photo of it. The tutor asks
        small questions and draws pictures. It won’t just hand you the answer.
      </Text>
    </View>
  );
  const more = (
    <>
      <GetMembership />
      <Text className="text-[15px] leading-[21px] text-soft">
        A parent gives permission before a student starts. The tutor is an AI
        and can be wrong.
      </Text>
    </>
  );
  const page = (
    <SectionPage title="Math tutor">
      {wide ? (
        <View className="flex-row items-start gap-11">
          <View className="max-w-[440px] flex-1 gap-6">
            {words}
            {more}
          </View>
          <View className="max-w-[640px] flex-1">
            <ExampleChat />
          </View>
        </View>
      ) : (
        <View className="gap-6">
          {words}
          <ExampleChat />
          {more}
        </View>
      )}
    </SectionPage>
  );
  return (
    <View className="flex-1 bg-page">
      {wide && <SectionBar />}
      {page}
      {!wide && <SectionBar />}
    </View>
  );
}
