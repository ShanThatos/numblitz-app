import { ReactNode, useState } from "react";
import {
  ParentsChange,
  ParentsPage,
  ParentsStudent,
  useParentsChange,
} from "~/api/parent";
import { messageFor } from "~/api/tournaments";
import { APPLE_KEEPS_CHARGING } from "~/components/screens/profile/AppleKeepsCharging";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { PlainPage } from "~/components/ui/PlainPage";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Switch } from "~/components/ui/Switch";
import { Tabs } from "~/components/ui/Tabs";
import { Text } from "~/components/ui/Text";
import { cn } from "~/lib/utils";
import { Pressable, View } from "react-native";

const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <View className="gap-2.5">
    <Text role="heading" aria-level={2} className="text-xl font-bold">
      {title}
    </Text>
    {children}
  </View>
);

const Card = ({ children }: { children: ReactNode }) => (
  <View className="rounded-[18px] border border-line bg-card px-4">
    {children}
  </View>
);

const Row = ({
  title,
  note,
  isFirst,
  children,
}: {
  title: string;
  note: string;
  isFirst?: boolean;
  children?: ReactNode;
}) => (
  <View
    className={cn(
      "min-h-16 flex-row items-center gap-4 py-3",
      !isFirst && "border-t border-line",
    )}
  >
    <View className="flex-1">
      <Text className="text-[17px] font-semibold">{title}</Text>
      <Text className="text-[15px] leading-[21px] text-soft">{note}</Text>
    </View>
    {children}
  </View>
);

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric" });

/** What can't be undone, so it asks once more in the same place. */
const Danger = ({
  action,
  question,
  confirm,
  keep,
  isBusy,
  onConfirm,
}: {
  action: string;
  question: string;
  confirm: string;
  keep: string;
  isBusy: boolean;
  onConfirm: () => void;
}) => {
  const [isAsking, setIsAsking] = useState(false);
  if (!isAsking) {
    return (
      <Pressable
        role="button"
        className="min-h-11 justify-center self-start active:opacity-60"
        onPress={() => {
          setIsAsking(true);
        }}
      >
        <Text className="text-alert font-semibold">{action}</Text>
      </Pressable>
    );
  }
  return (
    <View role="alert" className="gap-3 py-3">
      <Text className="leading-6">{question}</Text>
      <View className="flex-row gap-2.5">
        <Button
          small
          look="outline"
          className="flex-1"
          disabled={isBusy}
          onPress={() => {
            setIsAsking(false);
          }}
        >
          {keep}
        </Button>
        <Button
          small
          look="danger"
          className="flex-1"
          loading={isBusy}
          onPress={onConfirm}
        >
          {confirm}
        </Button>
      </View>
    </View>
  );
};

const Student = ({
  link,
  student: { id, name, topics, tests, tutor, mails, pays_apple: paysApple },
  onDeleted,
}: {
  link: string;
  student: ParentsStudent;
  onDeleted: () => void;
}) => {
  const [firstName] = name.split(" ");
  const change = useParentsChange(link, id);
  const isBusy = (key: string) =>
    change.isPending && key in (change.variables as object);
  const save = (what: ParentsChange) => {
    change.mutate(what);
  };
  return (
    <>
      <Part title="Progress">
        <Card>
          <Row
            isFirst
            title={`${topics.done.toString()} ${topics.done === 1 ? "topic" : "topics"} done`}
            note={`Of ${topics.all.toString()} for ${firstName}’s level`}
          />
          {tests.map(({ title, taken_at: date, score }) => (
            <Row
              key={date}
              title={title}
              note={`${day(date)}, ${score.toString()} points`}
            />
          ))}
        </Card>
      </Part>
      <Part title="What’s Allowed">
        <Card>
          <Row
            isFirst
            title="AI Math Tutor"
            note={
              tutor.needs_yes
                ? `Off. It needs your permission first. We’ll ask when ${firstName} next opens NumBlitz.`
                : "Guides students to the answer. It is an AI, not a person."
            }
          >
            {!tutor.needs_yes && (
              <Switch
                label="AI math tutor"
                isOn={tutor.is_on}
                disabled={change.isPending}
                onChange={(tutor) => {
                  save({ tutor });
                }}
              />
            )}
          </Row>
          {mails !== null && (
            <Row
              title="Emails About Competitions"
              note="A reminder before one, and a note when results are out."
            >
              <Switch
                label="Emails about competitions"
                isOn={mails}
                disabled={change.isPending}
                onChange={(mails) => {
                  save({ mails });
                }}
              />
            </Row>
          )}
        </Card>
      </Part>
      <Part title="Delete">
        <Card>
          {tutor.has_data && (
            <View className="py-1">
              <Danger
                action="Delete All Tutor Chats"
                question={`This deletes all chats with the tutor, their photos, and its note about how ${firstName} learns. You can’t undo this.`}
                confirm="Delete Chats"
                keep="Keep Chats"
                isBusy={isBusy("clear_tutor")}
                onConfirm={() => {
                  save({ clear_tutor: true });
                }}
              />
            </View>
          )}
          <View
            className={cn("py-1", tutor.has_data && "border-t border-line")}
          >
            <Danger
              action={`Delete ${firstName}’s Account`}
              question={`This takes back your permission and deletes everything we have: name, scores, tests and tutor chats. You can’t undo this.${paysApple ? ` ${APPLE_KEEPS_CHARGING}` : ""}`}
              confirm="Delete Account"
              keep="Keep Account"
              isBusy={isBusy("delete_account")}
              onConfirm={() => {
                change.mutate(
                  { delete_account: true },
                  { onSuccess: onDeleted },
                );
              }}
            />
          </View>
        </Card>
        <Problem>{change.error ? messageFor(change.error) : ""}</Problem>
      </Part>
    </>
  );
};

/** What a parent can see and decide, without an account. */
export function ParentPage({
  link,
  page: { until, students },
}: {
  link: string;
  page: ParentsPage;
}) {
  const [picked, setPicked] = useState(students[0]?.id);
  const [isDeleted, setIsDeleted] = useState(false);
  const student = students.find(({ id }) => id === picked) ?? students.at(0);
  if (!student) {
    return (
      <PlainPage title={isDeleted ? "Deleted" : "Your Parent Page"} parent="/">
        <Text className="text-lg leading-7">
          {isDeleted
            ? "The account is gone, with everything in it and your email address."
            : "No student has this email address as their parent’s."}
        </Text>
      </PlainPage>
    );
  }
  return (
    <PlainPage
      title={`${student.is_adult ? "" : "For "}${student.name.split(" ")[0]}’s ${student.is_adult ? "Account" : "Parent"}`}
      parent="/"
    >
      <View className="gap-7">
        {students.length > 1 && (
          <Tabs
            tabs={students.map(({ id, name }) => ({
              key: id,
              label: name.split(" ")[0],
            }))}
            active={student.id}
            onPress={setPicked}
          />
        )}
        <Student
          key={student.id}
          link={link}
          student={student}
          onDeleted={() => {
            setIsDeleted(true);
          }}
        />
        <View className="gap-2">
          <Text className="text-[15px] leading-[21px] text-soft">
            This link works until{" "}
            {new Date(until).toLocaleString("en-US", {
              weekday: "long",
              hour: "numeric",
              minute: "2-digit",
            })}
            . After that, it can email you a new one.
          </Text>
          <PrivacyLink />
        </View>
      </View>
    </PlainPage>
  );
}
