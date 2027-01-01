import { TestPage } from "~/components/screens/print/TestPage";
import { loadTricks } from "~/lib/site/pageData";

import type { GenerateMetadataFunction } from "expo-router/server";

/** Runs on the server. `app/+html.tsx` then writes the page with links to the topics. */
export const generateMetadata: GenerateMetadataFunction = async () => {
  await loadTricks();
  return null;
};

export default function NumberSenseTestScreen() {
  return <TestPage subject="number_sense" />;
}
