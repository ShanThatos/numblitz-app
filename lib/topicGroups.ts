import { TrickSummary } from "~/api/tricks";

/** What a topic is called where its heading stands above it. */
export const labelOf = ({
  title,
  short,
}: Pick<TrickSummary, "title" | "short">) => short ?? title;

/** The topics of a drawer under their headings, both in their own order. */
export const groupTopics = <T extends Pick<TrickSummary, "section">>(
  topics: T[],
) => {
  const groups = new Map<string | null, T[]>();
  for (const topic of topics) {
    const group = groups.get(topic.section);
    if (group) group.push(topic);
    else groups.set(topic.section, [topic]);
  }
  return [...groups].map(([section, topics]) => ({ section, topics }));
};

/** Topics such as 5, 25 and "11, 101 & 111" are buttons with only the number. */
export const areNumbers = (topics: Pick<TrickSummary, "title" | "short">[]) =>
  topics.every((topic) => /^\d+((, | & )\d+)*$/.test(labelOf(topic)));
