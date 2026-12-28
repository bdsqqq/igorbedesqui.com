import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { pageHead } from "@/lib/route-catalog";
import Container from "@/components/Container";
import { Stage } from "@/components/Stage";
import { Button } from "~/routes/library/button/-button";
import { CVAWithPerms } from "@/lib/CVAPermutations";
import { ArrowRightIcon, PlusIcon } from "@radix-ui/react-icons";
import { cn } from "@/lib/styling";
import { Border } from "@/components/ui/Border";
import { Image } from "@/components/ui/Image";
import Band from "@/components/Band";
import Link from "@/components/ui/StyledLink";
import { Lock } from "@/components/ui/Lock";

import reading_progress_webm from "../work/the-manual/-reading_progress.webm";
import reading_progress_mp4 from "../work/the-manual/-reading_progress.mp4";
import manual_2 from "../work/the-manual/-2.jpg?as=img";

function replaceLeafValuesWithDots(
  obj: Record<string, unknown>,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const key in obj) {
    if (
      typeof obj[key] === "object" &&
      obj[key] !== null &&
      Array.isArray(obj[key]) === false
    ) {
      result[key] = replaceLeafValuesWithDots(
        obj[key] as Record<string, unknown>,
      );
    } else {
      result[key] = "...";
    }
  }

  return result;
}

const cvaConfig = {
  variants: {
    size: {
      sm: "text-sm",
      md: "text-base",
      lg: "text-xl",
    },
    intent: {
      primary: [
        "ak-frame-border edge-lit shadow-lg shadow-canvas/50",
        "hover:ak-state-8",
        "focus-visible:ak-outline focus-visible:outline-2",
      ],
    },
  },
};

const [, permutations] = CVAWithPerms(
  cn(
    "select-none appearance-none",
    "relative ak-layer ak-frame ak-frame-field/1 px-2 inline-flex items-center gap-2 align-middle",
    "motion-safe:duration-fast-01 motion-safe:ease-expressive-standard transition-all",
    "active:scale-95",
  ),
  cvaConfig,
);

const variantsPlaceholder = replaceLeafValuesWithDots(cvaConfig);

const demoGrid = "grid min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-3";

function Permutations() {
  return (
    <div className={cn(demoGrid, "lg:items-center")}>
      <div className="min-w-0 overflow-x-auto">
        <pre>{JSON.stringify(variantsPlaceholder, null, 2)}</pre>
      </div>
      <div className="relative min-w-0">
        <ArrowRightIcon className="absolute -top-5 left-0 size-4 rotate-90 lg:top-1/2 lg:-left-7 lg:-translate-y-1/2 lg:rotate-0" />
        <pre className="overflow-x-auto">
          {JSON.stringify(permutations, null, 2)}
        </pre>
      </div>
      <div className="relative flex flex-wrap gap-x-3 gap-y-6 max-lg:pt-6">
        <ArrowRightIcon className="absolute -top-2 left-0 size-4 rotate-90 lg:top-1/2 lg:-left-10 lg:-translate-y-1/2 lg:rotate-0" />
        {permutations &&
          permutations.map((permutation) => (
            <Stage
              key={`${Object.values(permutation).join(" ")}`}
              title={`${Object.values(permutation).join(" ")}`}
            >
              <Button {...permutation} className="max-h-8 leading-8">
                Hej do
              </Button>
            </Stage>
          ))}
      </div>
    </div>
  );
}

function BorderExamples() {
  return (
    <div className="-mx-peek grid snap-h-6 grid-cols-1 items-start gap-6 md:grid-cols-7 lg:grid-cols-15">
      <Border>
        <div className="ak-layer ak-layer-8 ak-frame ak-frame-card/0 h-44 md:col-span-2 lg:col-span-3 bg-gradient-to-l from-(--ak-edge) to-(--ak-layer)" />
      </Border>
      <Border asWrapper media={{ w: 1920, h: 1080 }} className="md:col-span-5">
        <video
          width={1920}
          height={1080}
          className="ak-frame ak-frame-cover ak-frame-start ak-frame-end w-full"
          autoPlay={false}
          controls={true}
          loop={true}
          muted={true}
        >
          <source src={reading_progress_webm} type="video/webm" />
          <source src={reading_progress_mp4} type="video/mp4" />
        </video>
      </Border>
      <Border asWrapper media={manual_2} className="md:col-span-7">
        <Image
          className="ak-frame ak-frame-cover ak-frame-start ak-frame-end w-full"
          alt=""
          src={manual_2}
        />
      </Border>
    </div>
  );
}

function PlayIndexPage() {
  const [count, setCount] = useState(0);
  const [walled, setWalled] = useState(false);
  const toggleWalled = () => setWalled((prev) => !prev);
  const increment = () => setCount((prev) => prev + 1);

  return (
    <Container>
      <div className="flex flex-col gap-12 md:gap-18">
        <Band headline={{ bold: "01", thin: "Permutations" }}>
          <Permutations />
        </Band>
        <Band headline={{ bold: "02", thin: "Border" }}>
          <BorderExamples />
        </Band>
        <Band headline={{ bold: "03", thin: "Composition" }}>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <Stage>
              <Button
                className="leading-8"
                aria-pressed={walled}
                onClick={toggleWalled}
              >
                Toggle lock
              </Button>
            </Stage>
            <Stage title={`${!walled ? "unlocked" : "locked"}`}>
              <Lock
                locked={walled}
                lockedFeedback={
                  <>
                    You reached the team limit in your license,{" "}
                    <Link href="/">Upgrade</Link>
                    to add more
                  </>
                }
              >
                <Button
                  loading={count % 2 === 0}
                  className="font-normal leading-8"
                  onClick={increment}
                  icon={<PlusIcon />}
                >
                  add
                </Button>
              </Lock>
            </Stage>
            <Stage title={"count"}>
              <span className="block w-12 text-center leading-8">{count}</span>
            </Stage>
          </div>
        </Band>
      </div>
    </Container>
  );
}

const page = {
  name: "Play",
  description: "Interactive experiments and component explorations.",
};

export const Route = createFileRoute("/play/")({
  component: PlayIndexPage,
  staticData: { page },
  head: () => pageHead(page),
});
