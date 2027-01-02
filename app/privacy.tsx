import { ReactNode } from "react";
import { ContactDetails } from "~/components/ui/ContactDetails";
import { PlainPage } from "~/components/ui/PlainPage";
import { Text } from "~/components/ui/Text";
import { COMPANY } from "~/lib/company";
import { View } from "react-native";

const Paragraph = ({ children }: { children: ReactNode }) => (
  <Text className="leading-6">{children}</Text>
);

const Section = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <View className="gap-3">
    <Text
      role="heading"
      aria-level={2}
      className="text-xl leading-7 font-semibold"
    >
      {title}
    </Text>
    {children}
  </View>
);

/** A row is a short name and what there is to say about it. */
const Rows = ({ rows }: { rows: [name: string, ...texts: string[]][] }) => (
  <View className="border-t border-line">
    {rows.map(([name, ...texts]) => (
      <View key={name} className="gap-1 border-b border-line py-3">
        <Text className="leading-6 font-semibold">{name}</Text>
        {texts.map((text) => (
          <Paragraph key={text}>{text}</Paragraph>
        ))}
      </View>
    ))}
  </View>
);

/**
 * The law asks for this page, so it must stay true. Change it, with its date,
 * whenever we save, share or delete something in another way.
 */
export default function PrivacyScreen() {
  return (
    <PlainPage title="Privacy Policy" parent="/" isText>
      <View className="gap-3">
        <Text className="text-soft">Last updated: January 2, 2027</Text>
        <Paragraph>
          NumBlitz teaches competition math, such as number sense and mental
          math tricks, on numblitz.app and in the NumBlitz app for iPhone and
          iPad. Many of our students are under 13. Explanations and many quizzes
          need no account.
        </Paragraph>
        <Paragraph>
          We don’t show ads, sell information or use tracking tools.
        </Paragraph>
        <Paragraph>
          We follow COPPA, the US children’s privacy law: we ask a parent before
          we save anything for a student, collect only what we need, and delete
          it when the parent asks.
        </Paragraph>
      </View>

      <Section title="Who We Are">
        <Paragraph>
          {COMPANY} runs NumBlitz. Shanth Koka answers all questions about
          privacy.
        </Paragraph>
        <ContactDetails />
      </Section>

      <Section title="A Parent’s Permission">
        <Paragraph>
          Right after an account is made, we ask for a parent’s email address
          and write to it. The email says what we save, how we use it and who
          receives it. The parent agrees with the code or the link in it, and so
          says that they are the parent or guardian. If the parent just signed
          in with that same address, they need no code. One permission is for
          everything in NumBlitz: learning, tests, competitions and the math
          tutor, which is an AI and not a person. A parent can turn the tutor
          off and keep the rest.
        </Paragraph>
        <Paragraph>
          Before the permission, we save only the two email addresses and the
          details of the sign-in. Scores stay on the device, and we don’t ask
          for a name or grade. If no parent agrees within 7 days, we delete the
          new account and both addresses. An adult who uses the account alone
          can say so and confirm it with a code to their own email. We save and
          protect the same things for them.
        </Paragraph>
        <Paragraph>
          A day after the permission, we email the parent a link to their parent
          page. It shows the student’s progress and latest test scores. There,
          parents can turn the tutor or our emails off, and delete the tutor’s
          chats or the whole account. The link works for 48 hours. We send a new
          one only to the parent’s own address.
        </Paragraph>
        <Paragraph>
          Accounts from before this rule, and those made in older versions of
          the iPhone app, go on without a new permission until they ask for one.
          In those, a parent agrees to competitions and to the tutor separately,
          by email. If your child has such an account and you don’t want that,
          contact us, and we will delete it.
        </Paragraph>
        <Paragraph>
          We may email the parent before a competition and when its results are
          out. These emails have the child’s first name, but no score. Each has
          a link that stops them.
        </Paragraph>
      </Section>

      <Section title="What We Save, and Why">
        <Rows
          rows={[
            [
              "You open a public page of the website",
              "A count of the visit: the page, the website you came from, your country, and the type of browser and device, with how fast the page loaded. It has no name, account or internet address, puts nothing on your device, and can’t tell who you are or whether you came before.",
              "Why: to see how many people visit, and how they find us.",
            ],
            [
              "You use NumBlitz without an account",
              "Nothing under your name. Your color choice, whether you look at elementary or middle school tricks, and your best score for each trick stay on your device. The scores are sent to us only when you sign in there and a parent has agreed, and we keep them only if the account is new. On the website, a quiz you just finished also waits there for up to 30 minutes, in case you sign in or load the page again.",
              "Why: to show which tricks are done. Others who use the same device without an account see them too.",
            ],
            [
              "You sign in",
              "Your email address. For each sign-in: the time, internet address, and type of browser or device. Google and Apple can also send us a name and picture, which we don’t save.",
              "If the account is new, also the best score for each trick from this device, once a parent agrees.",
              "Why: to sign you in, keep the account safe and keep your progress.",
            ],
            [
              "You tell us about your student",
              "The student’s name and grade.",
              "Why: to show whose account it is and choose the right topics and tests.",
            ],
            [
              "We ask a parent, and they agree",
              "The parent’s email address, when we asked and when they agreed, whether an adult said that they use the account alone, whether the tutor is off, which emails about competitions we sent, and whether the parent stopped them.",
              "Why: to show that a parent agreed, to reach them, and to do what they decide.",
            ],
            [
              "You finish a quiz while signed in",
              "The problems, answers, score and time taken. Without a connection, they wait on your device for up to 7 days and are sent once you are back online.",
              "Why: to show your scores and what to practice.",
            ],
            [
              "You solve five problems in practice as a member",
              "Which trick, and when.",
              "Why: to update the list of tricks to practice.",
            ],
            [
              "You open a trick in version 1.1.0 of the iPhone app while signed in",
              "Which tricks you opened last. Newer versions don’t save this.",
              "Why: that version showed them again on its first page.",
            ],
            [
              "A student takes a competition test",
              "The questions, answers, time spent on each question, score, the student’s grade, and start and end times.",
              "Why: to grade and rank the test, and show what to practice.",
            ],
            [
              "A member takes a practice test",
              "The questions, answers, time spent on each question, score, and start and end times. Only the member’s account can see them.",
              "Why: to grade the test, and show progress and what to practice.",
            ],
            [
              "A member makes or takes a custom quiz",
              "The topics, and each time it is taken the questions, answers, score, and start and end times. Only the member’s account can see them.",
              "Why: to take the quiz again, grade it, and show what to practice.",
            ],
            [
              "A member uses the math tutor",
              "What the student writes, the tutor’s answers, a copy of each photo, how many messages were sent each day and what they cost us. A photo can show whatever is in front of the camera, so please send only the math problem.",
              "The tutor also keeps a short note about how the student does in math: what they know, what is hard for them and what helps them learn. It writes the note itself from the chats and reads it in later ones. NumBlitz doesn’t show the note, but parents can ask us for a copy.",
              "Why: to answer, to teach in a way that fits the student, to go on with a problem later, and to make the tutor better, for which we may read some of the chats.",
            ],
            [
              "We give you the membership for free",
              "Your email address and the last day, or the membership code you used.",
              "Why: to open it for you when you sign in.",
            ],
            [
              "You buy the membership in the iPhone app",
              "Apple’s number of the purchase, whether it is paid, and until when. Apple keeps your account’s number here with it. We never see how you pay.",
              "Why: to open the membership for the right account.",
            ],
            [
              "You email us",
              "Your email address, what you write and our answer.",
              "Why: to help you.",
            ],
            [
              "You send feedback",
              "What you write, the page you were on, the date, and whether you use the website or the iPhone app. We don’t save who sent it, and our server takes out email addresses and phone numbers. Please leave out names.",
              "Why: to fix problems and make NumBlitz better.",
            ],
            [
              "Something breaks on the website",
              "What went wrong in our code, the page, the date, and the kind of browser and device, such as Safari on an iPhone. We don’t save who it happened to, or anything they typed.",
              "Why: to find the mistake and fix it.",
            ],
            [
              "You print a new test or quiz while signed in",
              "Its questions, answers and PDF files, which topics or school level you picked, and when you made it.",
              "Why: so that you can print it again, and to stop misuse.",
            ],
          ]}
        />
        <Paragraph>
          Problems typed into search go to our server to find the tricks that
          fit. We don’t save them with an account.
        </Paragraph>
        <Paragraph>
          Like any website, our servers receive the internet address of each
          visitor and the page they ask for. We use this only to run NumBlitz,
          fix problems and keep it safe. We don’t use it to contact anyone or to
          build a profile.
        </Paragraph>
      </Section>

      <Section title="What Others Can See">
        <Paragraph>
          After a competition ends, people who are signed in can see the
          results: the child’s first name and last initial, such as “Maya P.”,
          with grade, place and score. Other families never see the full name,
          email or answers.
        </Paragraph>
        <Paragraph>
          Nobody else can see chats with the tutor. Students can’t write to each
          other on NumBlitz, and there are no comments or public profiles.
        </Paragraph>
      </Section>

      <Section title="Companies That Help Us">
        <Paragraph>
          They receive only what they need to do this work for us. This is the
          full list.
        </Paragraph>
        <Rows
          rows={[
            [
              "Supabase",
              "Our database, sign-in and problem server. It holds everything in the list above, and receives internet addresses.",
            ],
            [
              "Resend",
              "Sends our emails, such as sign-in codes. It receives the parent’s and the student’s email addresses and, in emails to the parent, the child’s first name. Older versions of the iPhone app also send the full name and grade in the email that asks a parent.",
            ],
            [
              "Cloudflare and Expo",
              "Deliver the website. They receive internet addresses and the pages asked for.",
              "Cloudflare also counts visits to the website for us. It doesn’t keep the internet address with the count.",
              "Cloudflare also passes on emails that you send to our address.",
              "Expo also sends improvements to the iPhone app, in versions after 1.2.0. When the app opens, Expo receives its internet address, its version and a random number for that copy of the app. The number is not linked to an account.",
            ],
            [
              "Google or Apple",
              "Sign you in, if you choose it. They learn that you use NumBlitz, and your internet address.",
              "Google’s Gmail also holds the emails that you send us, and our answers.",
            ],
            [
              "UI Avatars",
              "Only in iPhone app versions 1.1.0 and 1.2.0: draws a picture with your initials after your first sign-in with Apple. It receives your name and internet address.",
            ],
            [
              "Anthropic",
              "Its AI, Claude, builds and looks after NumBlitz for us. It can reach our database when a task needs it, and read and answer emails that you send us.",
              "Claude is also the math tutor. For that, Anthropic receives the messages and photos of each chat and the tutor’s note about the student, but no name, grade or email from us. It doesn’t train its AI with them. It deletes them within 30 days, but may keep what its safety checks flag for up to 2 years.",
            ],
          ]}
        />
        <Paragraph>
          We give information to others only if the law requires it.
        </Paragraph>
      </Section>

      <Section title="What Parents Can Do">
        <Rows
          rows={[
            [
              "See it",
              "Open your parent page at numblitz.app/parent for progress and test scores, or sign in to the account to see everything else. Contact us for a copy of everything we have about your child, with the tutor’s note.",
            ],
            [
              "Change your email",
              "Use “Change Parent’s Email” in the account. We email a code to the current address and one to the new address.",
            ],
            [
              "Delete it",
              "On your parent page, delete the account with everything in it, or only what the tutor has: all its chats, photos and note.",
              "“Delete Account” in NumBlitz does the same as the first. If you gave us your email address, it takes a code that we send there, on our website and in newer versions of the app. “Clear tutor data” below the past chats does the second, also with a code from your email.",
            ],
            [
              "Stop it",
              "Turn off the tutor or our emails about competitions on your parent page. Each of those emails also has a link that stops them.",
              "To take back your permission, delete the account there. We then delete what we have and collect nothing more. Explanations and many quizzes still work without an account.",
            ],
          ]}
        />
        <Paragraph>
          You can also email, call or write to us. We first check that the
          request comes from the parent, for example from the address that you
          gave us as the parent. We do what you ask within 7 days.
        </Paragraph>
      </Section>

      <Section title="Keeping It Safe">
        <Paragraph>
          Information travels encrypted and is stored encrypted. Each account
          can read only its own scores. Children’s competition names and tests
          can be read only by our server and by us, with the help named above.
          No website is perfectly safe. If something goes wrong with your
          child’s information, we will tell you.
        </Paragraph>
      </Section>

      <Section title="How Long We Keep It">
        <Paragraph>
          This is our written retention policy. We keep a child’s information
          only while it is needed for the reason given here, and never forever.
        </Paragraph>
        <Rows
          rows={[
            [
              "Our question to a parent, and a new account that waits for the answer",
              "Kept to wait for the answer. Deleted within 7 days without one, with both email addresses. An account with a membership stays.",
            ],
            [
              "Links to the parent page",
              "Kept so that an old link can email you a new one. Deleted after 30 days, or within a day after the account.",
            ],
            [
              "Other codes we emailed",
              "Kept to wait for the answer. Deleted within 2 days. On the website, your browser tab also keeps it for up to 15 minutes, in case the page loads again.",
            ],
            [
              "Account: email, the student’s name and grade, and sign-in details",
              "Kept to sign in and find the scores again. Deleted when you delete the account, or after 12 months without use.",
            ],
            [
              "Best scores on your device, without an account",
              "Kept to show which tricks are done. When someone signs in there, they move to the account if it is new, and are deleted from the device. You can also delete them by clearing the website’s data in your browser, or by deleting the app.",
            ],
            [
              "A quiz you finished without a connection, on your device",
              "Kept to send it to your account. Deleted from the device once it is sent or when you delete the account there, and otherwise when NumBlitz is opened after 7 days.",
            ],
            [
              "Quiz scores, practice and tricks opened",
              "Kept to show progress and what to practice. Deleted with the account.",
            ],
            [
              "Child’s name, grade, parent’s email and permission, and which emails we sent",
              "Kept to show that a parent agreed, and to reach them. Deleted with the account.",
            ],
            [
              "Competition tests and results",
              "Kept to show results and solutions, and compare over a school year. Deleted with the account.",
            ],
            [
              "Practice tests",
              "Kept to show solutions and progress. We keep the latest 10 of each student in each subject. When a new one replaces the oldest, we keep only that one’s date and score, to show progress over time. All are deleted with the account.",
            ],
            [
              "Custom quizzes",
              "Kept so that students can take them again and see their scores. Deleted when you delete the quiz, or with the account.",
            ],
            [
              "Photos sent to the tutor",
              "Kept to read the problem again. Deleted after 30 days.",
            ],
            [
              "Chats with the tutor",
              "Kept so that the student can go back to a problem. Deleted with the account, or when a parent clears the tutor’s data.",
            ],
            [
              "The tutor’s note about how the student does in math",
              "Kept so that the tutor can teach in a way that fits the student. Deleted together with the chats.",
            ],
            [
              "A note that a parent had the tutor turned off",
              "Kept so that it stays off. Deleted with the account, or when the parent turns it on again.",
            ],
            [
              "Tests and quizzes made to print",
              "Kept with their PDF files, so that you can print them again. Deleted when you delete them on the page for printing, or with the account.",
            ],
            [
              "Free memberships",
              "Kept to open the membership. The email address is deleted within a month after the last day, and everything with the account.",
            ],
            [
              "Purchases in the iPhone app",
              "Kept to open the membership. Deleted with the account.",
            ],
            [
              "Emails you send us, and our answers",
              "Kept to help you, also if you write again. Deleted a year after the last one, or sooner if you ask.",
            ],
            ["Feedback", "Kept to act on it. Deleted after 90 days."],
            [
              "Reports of what broke on the website",
              "Kept to fix it. Deleted after 30 days.",
            ],
            [
              "Counts of visits to the website",
              "Kept to compare over time. We can see them for 6 months, and Cloudflare follows its own rules after that.",
            ],
            [
              "Copies of emails we sent",
              "Kept to find out why an email didn’t arrive. Deleted by Resend after 30 days.",
            ],
            [
              "Request records with internet addresses",
              "Kept to fix problems and stop misuse. Deleted by Supabase after 7 days. Cloudflare and Expo follow their own rules.",
            ],
            [
              "Database backups",
              "Kept to recover after a failure. Deleted after 7 days.",
            ],
            [
              "Safety copies before a big change",
              "Kept to undo a mistake. Deleted within 30 days.",
            ],
          ]}
        />
        <Paragraph>
          An account counts as used when someone signs in, opens NumBlitz while
          signed in, or saves a quiz, practice or test. Deleted information can
          stay in backups for up to 7 days more. We use backups and safety
          copies only to repair a failure or mistake, and then delete it again.
        </Paragraph>
      </Section>

      <Section title="Changes">
        <Paragraph>
          We post changes here with a new date. If we want to collect more about
          a child, or use or share it differently, we first ask the parent for
          permission again.
        </Paragraph>
      </Section>
    </PlainPage>
  );
}
