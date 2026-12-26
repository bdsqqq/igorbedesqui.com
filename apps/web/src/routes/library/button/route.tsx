import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/route-catalog";
import { ButtonPageContent } from "./-content";
import source from "./-client-button.tsx?raw";

const page = {
  name: "Button",
  description: "Button primitive permutations, composition, and source.",
};

export const Route = createFileRoute("/library/button")({
  component: ButtonRoute,
  staticData: { page },
  head: () => pageHead(page, "Library"),
});

function ButtonRoute() {
  return <ButtonPageContent source={source} />;
}
