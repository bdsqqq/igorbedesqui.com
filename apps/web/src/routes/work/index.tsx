import { createFileRoute } from "@tanstack/react-router";
import { ContentList } from "@/components/ContentList";
import Container from "@/components/Container";
import { grid } from "@/components/ui/Grid";
import Band from "@/components/Band";
import HeroBand from "@/components/HeroBand";

import { pageHead } from "@/lib/route-catalog";
import { WorkRow, useWorkEntries } from "./-entries";

const page = {
  name: "Work",
  description: "Selected work by Igor Bedesqui.",
};

function WorkIndexPage() {
  const work = useWorkEntries();
  return (
    <Container backable>
      <HeroBand>
        <span className="font-semibold">Work</span>
      </HeroBand>
      <Band gridless id="01">
        <div className={grid()}>
          <div className="col-span-full">
            <ContentList className="-mx-3 -my-3 grid grid-cols-4 md:grid-cols-8 lg:grid-cols-16">
              {work.map((entry) => (
                <li className="col-span-4 lg:col-span-8" key={entry.name}>
                  <WorkRow entry={entry} heading="h2" className="px-3" />
                </li>
              ))}
            </ContentList>
          </div>
        </div>
      </Band>
    </Container>
  );
}

export const Route = createFileRoute("/work/")({
  component: WorkIndexPage,
  staticData: { page },
  head: () => pageHead(page),
});
