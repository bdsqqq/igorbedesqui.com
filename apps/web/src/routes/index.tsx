import { createFileRoute } from "@tanstack/react-router";
import { ContentList, contentListRow } from "@/components/ContentList";
import Container from "@/components/Container";
import Band from "@/components/Band";
import { UnstyledLink } from "@/ui/primitives/";
import EmailLink from "@/components/ui/EmailLink";
import { grid, subGrid } from "@/components/ui/Grid";
import { Blur } from "@/components/ui/Blur";
import StyledLink from "@/components/ui/StyledLink";
import { cn } from "@/lib/styling";

import { useSectionPages } from "@/lib/use-section-pages";
import { WorkRow, useWorkEntries } from "./work/-entries";

export const Route = createFileRoute("/")({
  component: Home,
});

/**
 * Home page — MDX-heavy sections inlined as JSX (tanstack routes are client components).
 *
 * The Next.js version uses an async `MDX` server component to compile
 * inline mdx strings. TanStack Start routes are client components, so
 * the small prose blocks are rendered as equivalent JSX here instead.
 * When the MDX component gets a client-safe variant, these can converge.
 */
function Home() {
  const writingPieces = useSectionPages("/writing");
  const work = useWorkEntries().slice(0, 4);
  return (
    <Container key="index">
      <div className="flex flex-col gap-20">
        <Band gridless id="">
          <div className={cn(grid({ mode: "narrow" }), "mt-32")}>
            <div className="col-span-full md:col-start-2 md:col-end-7 lg:col-start-5 lg:col-end-12">
              <br />
              <h1 className="text-2xl ink-strong">
                <span className="col-span-full text-base ink-base">
                  Igor Bedesqui
                </span>
                <p>
                  Crafting web experiences with care. Exploring design, UX, and
                  interactivity.
                </p>
              </h1>

              <p>
                Get in touch via{" "}
                <StyledLink href="https://www.twitter.com/bedesqui">
                  Twitter
                </StyledLink>{" "}
                or <EmailLink>email</EmailLink>, see my code on{" "}
                <StyledLink href="https://www.github.com/bdsqqq/">
                  Github
                </StyledLink>
                ,{" "}
                <Blur focusable={false} className="ink-muted">
                  or find me on{" "}
                  <StyledLink href="https://www.linkedin.com/in/igor-bedesqui/">
                    platforms I don&apos;t like using
                  </StyledLink>
                  .
                </Blur>
              </p>
            </div>
          </div>
        </Band>

        <Band
          headline={{ bold: "01", thin: "Work" }}
          options={{
            narrow: true,
          }}
        >
          <div className={subGrid()({ mode: "narrow" })}>
            <div className="col-span-full md:col-span-5 lg:col-span-6">
              <ContentList className="-mx-2 -mt-4">
                {work.map((entry) => (
                  <li key={entry.name}>
                    <WorkRow entry={entry} heading="h3" />
                  </li>
                ))}
              </ContentList>
              <p>
                <StyledLink href="/work">More work</StyledLink>
              </p>
            </div>

            <div className="col-span-full lg:col-start-8 lg:col-end-12">
              <h2 className="mt-6 font-bold md:mt-10 lg:mt-0">Writing</h2>
              <div className="mt-2">
                <ContentList className="-m-2">
                  {writingPieces.map((piece) => (
                    <li key={piece.href} className="leading-none">
                      <UnstyledLink
                        className={cn(contentListRow, "py-2 leading-none")}
                        href={piece.href}
                      >
                        <h3 className="inline">{piece.name}</h3>
                        {piece.description.length > 0 && (
                          <>
                            <span>{" — "}</span>
                            <p className="inline text-xs leading-none">
                              {piece.description}
                            </p>
                          </>
                        )}
                      </UnstyledLink>
                    </li>
                  ))}
                </ContentList>
              </div>
            </div>
          </div>
        </Band>

        <Band
          headline={{ bold: "02", thin: "Now" }}
          options={{
            narrow: true,
          }}
        >
          <div className={subGrid()({ mode: "narrow" })}>
            <div className="col-span-4 col-start-1 row-start-1 -mt-6 snap-baseline">
              <span className="text-xs font-bold tracking-tighter ink-faint">
                Last updated on <time>06 Oct 2023</time>
              </span>
            </div>
            <div className="col-span-6 col-start-1 row-start-1 flex flex-col gap-y-4 lg:col-end-10">
              <p>
                <Blur className="[&_strong]:ink-faint [&_strong]:transition-colors [&_strong]:duration-moderate-02 [&_strong]:ease-productive-standard">
                  Trying my hardest to heal my declining mental health,{" "}
                  <strong className="font-normal ink-strong group-hover/blur:ink-strong group-focus/blur:ink-strong">
                    one
                  </strong>{" "}
                  <del>small</del>{" "}
                  <strong className="font-normal ink-strong group-hover/blur:ink-strong group-focus/blur:ink-strong">
                    win at a time
                  </strong>
                  ,{" "}
                  <strong className="font-normal ink-strong group-hover/blur:ink-strong group-focus/blur:ink-strong">
                    every single day
                  </strong>
                  .
                </Blur>{" "}
                Figuring out how to balance all the aspects of my life without
                neglecting any of them.{" "}
                <Blur className="[&_strong]:ink-faint [&_strong]:transition-colors [&_strong]:duration-moderate-02 [&_strong]:ease-productive-standard">
                  Instead of hyper-focusing on a single one and neglecting
                  everything else as I usually do...
                </Blur>
              </p>

              <p>
                Now,{" "}
                <strong className="font-bold ink-strong">
                  I&apos;m focusing on the basics of my craft. The fine and
                  detailed polish I strive for will come as I build{" "}
                  <UnstyledLink
                    className="underline"
                    href="/writing/not-just-the-basics"
                  >
                    &ldquo;Just&rdquo; the basics
                  </UnstyledLink>{" "}
                  with care
                </strong>
                .{" "}
                <Blur className="[&_strong]:ink-faint [&_strong]:transition-colors [&_strong]:duration-moderate-02 [&_strong]:ease-productive-standard">
                  I hope…
                </Blur>
              </p>

              <p>
                Collaborating with amazing people,{" "}
                <Blur className="[&_strong]:ink-faint [&_strong]:transition-colors [&_strong]:duration-moderate-02 [&_strong]:ease-productive-standard">
                  convincing myself I belong among them.{" "}
                </Blur>{" "}
                Trying to make something worth stealing.{" "}
                <Blur className="[&_strong]:ink-faint [&_strong]:transition-colors [&_strong]:duration-moderate-02 [&_strong]:ease-productive-standard">
                  Naively trying to raise the bar for an industry, knowing that
                  I myself am below the current one.{" "}
                  <strong className="font-normal ink-strong group-hover/blur:ink-strong group-focus/blur:ink-strong">
                    I&apos;ll get there.
                  </strong>
                </Blur>
              </p>
            </div>
          </div>
        </Band>
      </div>
    </Container>
  );
}
