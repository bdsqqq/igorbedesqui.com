import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/route-catalog";
import { PortalsPageContent } from "./-content";
import source from "./-portal.tsx?raw";

const page = {
  name: "Portals",
  description: "Portal helpers, examples, and source.",
};

export const Route = createFileRoute("/library/portals")({
  component: PortalsRoute,
  staticData: { page },
  head: () => pageHead(page, "Library"),
});

function PortalsRoute() {
  return <PortalsPageContent source={source} />;
}
