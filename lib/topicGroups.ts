import { TrickSummary } from "~/api/tricks";

export const labelOf = ({
  title,
  short,
}: Pick<TrickSummary, "title" | "short">) => short ?? title;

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

export const areNumbers = (topics: Pick<TrickSummary, "title" | "short">[]) =>
  topics.every((topic) => /^\d+((, | & )\d+)*$/.test(labelOf(topic)));
