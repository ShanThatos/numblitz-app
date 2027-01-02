import { TestPage } from "~/components/screens/print/TestPage";
import { loadTricks } from "~/lib/site/pageData";

import type { GenerateMetadataFunction } from "expo-router/server";

export const generateMetadata: GenerateMetadataFunction = async () => {
  await loadTricks();
  return null;
};

export default function NumberSenseTestScreen() {
  return <TestPage subject="number_sense" />;
}
