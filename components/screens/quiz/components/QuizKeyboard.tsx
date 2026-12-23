import { ReactNode } from "react";
import { MathProblem } from "~/api/types";
import { Button } from "~/components/ui/button";
import { Text } from "~/components/ui/text";
import ChevronsLeft from "~/lib/icons/ChevronsLeft";
import ChevronsRight from "~/lib/icons/ChevronsRight";
import Delete from "~/lib/icons/Delete";
import RotateCw from "~/lib/icons/RotateCw";
import { View } from "react-native";
import useInstantPress from "../hooks/use-instant-press";
import QuizAnswerChoice from "./QuizAnswerChoice";
import { QuizInputEvent } from "./QuizInputEvent";
import QuizKeyboardKey, { QuizKeySize } from "./QuizKeyboardKey";

const KeyboardRow = ({ children }: { children?: ReactNode }) => {
  return (
    <View className="flex flex-row items-stretch justify-center gap-2">
      {children}
    </View>
  );
};

interface QuizKeyboardProps {
  problem: MathProblem;
  currentAnswerChoice?: string | null;
  onPress?: (event: QuizInputEvent) => void;
  /** Shorter keys also use one row fewer. */
  keySize?: QuizKeySize;
}

export default function QuizKeyboard({
  problem,
  currentAnswerChoice,
  onPress,
  keySize = "full",
}: QuizKeyboardProps) {
  const submitProps = useInstantPress(
    () => onPress?.({ type: "submit" }),
    "onPress",
  );
  const compact = keySize !== "full";
  const key = { onPress, size: keySize };

  const cursorKeys = (
    <>
      <QuizKeyboardKey {...key} type="cursor-start">
        <ChevronsLeft className="text-black" size={30} />
      </QuizKeyboardKey>
      <QuizKeyboardKey {...key} type="cursor-end">
        <ChevronsRight className="text-black" size={30} />
      </QuizKeyboardKey>
    </>
  );

  return (
    <View className="pb-safe w-full border-t-hairline border-t-gray-400 bg-gray-300">
      <View className="flex flex-col gap-2 p-2">
        <View className={compact ? "" : "pb-2"}>
          <KeyboardRow>
            <Button
              size="lg"
              className="flex-1 border-none bg-red-700 shadow-sm"
              onPress={() => onPress?.({ type: "exit" })}
            >
              <Text>Exit</Text>
            </Button>
            <Button
              size="lg"
              className="flex-1 border-none bg-green-700 shadow-sm"
              {...submitProps}
            >
              <Text>Submit</Text>
            </Button>
          </KeyboardRow>
        </View>
        {problem.format === "multiplechoice" ? (
          problem.choices?.map((choice, index) => (
            <View key={`${choice}-${index.toString()}`}>
              <QuizAnswerChoice
                type="choice"
                choice={choice}
                value={"ABCDEFG".at(index)}
                onPress={onPress}
                selected={currentAnswerChoice === "ABCDEFG".at(index)}
              />
            </View>
          ))
        ) : (
          <>
            <KeyboardRow>
              {compact && cursorKeys}
              <QuizKeyboardKey {...key} type="clear" value="C" />
              <QuizKeyboardKey
                {...key}
                type="sign"
                value="+/−"
                className={compact ? "text-xl font-bold" : "pb-0.5 font-bold"}
              />
              <QuizKeyboardKey {...key} type="backspace">
                <Delete className="text-black" size={30} />
              </QuizKeyboardKey>
            </KeyboardRow>
            {[1, 4, 7].map((i) => (
              <KeyboardRow key={i.toString()}>
                {[i, i + 1, i + 2].map((digit) => (
                  <QuizKeyboardKey
                    {...key}
                    key={digit.toString()}
                    type="number"
                    value={digit.toString()}
                  />
                ))}
              </KeyboardRow>
            ))}
            <KeyboardRow>
              <QuizKeyboardKey
                {...key}
                type="decimal"
                value="."
                disabled={!["decimal", "money"].includes(problem.format)}
              />
              <QuizKeyboardKey {...key} type="number" value="0" />
              <QuizKeyboardKey {...key} type="next">
                <RotateCw className="text-black" size={30} />
              </QuizKeyboardKey>
            </KeyboardRow>
            {!compact && <KeyboardRow>{cursorKeys}</KeyboardRow>}
          </>
        )}
      </View>
    </View>
  );
}
