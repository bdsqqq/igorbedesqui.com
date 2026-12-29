import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/route-catalog";
import HeroBand from "@/components/HeroBand";
import CodeAndDemoButtons from "@/components/ProjectStuff/CodeAndDemoButtons";
import Container from "@/components/Container";
import Tooltip from "@/components/ui/Tooltip";
import type { Meta } from "@/components/ProjectStuff/Projects";
import { MDX } from "@/components/MDX";
import { Image } from "@/components/ui/Image";
import {
  Popover,
  PopoverContent,
  StyledPopoverTrigger,
} from "@/components/ui/Popover";
import StyledLink from "@/components/ui/StyledLink";
import Band from "@/components/Band";
import { grid } from "@/components/ui/Grid";
import { SidebarContent } from "@/components/ProjectStuff/ProjectLayout";
import { Separator } from "@/ui/Separator";
import { cn } from "@/lib/styling";
import { Border } from "@/components/ui/Border";
import { mediaRatio } from "@/lib/media-ratio";

import { QuestionMarkCircledIcon } from "@radix-ui/react-icons";

import cat_webm from "./-cat.webm";
import cat_mp4 from "./-cat.mp4";
import reading_progress_webm from "./-reading_progress.webm";
import reading_progress_mp4 from "./-reading_progress.mp4";
import manual_1 from "./-1.jpg?as=img";
import manual_2 from "./-2.jpg?as=img";
import manual_3 from "./-3.jpg?as=img";
import manual_4 from "./-4.jpg?as=img";
import manual_5 from "./-5.jpg?as=img";
import manual_kindle from "./-kindle.jpg?as=img";

export const psykipMeta: Meta = {
  shortName: "the-manual",
  name: "The manual",
  description: "The best way to read The Enchiridion from Epictetus.",
  roles: ["FrontEnd Developer", "UX/UI Designer"],
  type: "Personal",
  tools: [
    "Typescript",
    "Astro",
    "SolidJS",
    "TailwindCSS",
    "Partytown",
    "Golang",
    "Vercel",
  ],
  date: "2022",
  urlSlug: "the-manual",
};

const g = grid({ mode: "narrow" });
const slottedInMiddleWide =
  "col-start-1 col-end-5 md:col-start-1 md:col-end-9 lg:col-start-4 lg:col-end-14";
const slottedInMiddle =
  "col-start-1 col-end-5 md:col-start-2 md:col-end-8 lg:col-start-5 lg:col-end-13";

function TheManualWorkPage() {
  return (
    <Container
      backAnchor="/work"
      key="the-manual"
      backable
      backMessage={psykipMeta.backMessage}
    >
      <HeroBand
        heroVideo={{ webm: cat_webm, mp4: cat_mp4 }}
        actions={
          <CodeAndDemoButtons
            codeUrl="https://github.com/bdsqqq/psykip"
            demoUrl="https://psykip.vercel.app/"
          />
        }
      >
        <span className="ink-strong">
          The best way to read the Enchiridion.
        </span>
      </HeroBand>

      <div className="flex flex-col gap-12 md:gap-18">
        <Band gridless id="why">
          <div className={cn(g)}>
            <div className="prose col-span-4 mb-6 mt-12 md:mt-18 type-flow lg:col-span-8 lg:col-start-2">
              <MDX
                components={{
                  strong: (props) => <span className="ink-strong" {...props} />,
                }}
              >
                {`
               The Enchiridion is a fascinating, easy read filled with valuable insights. Unfortunately—even with multiple public domain translations—reading it is often a bad experience.
               
               Between old and sometimes confusing language, hard to find and even harder to download files, and outdated websites, there are too many barriers between an interested reader and the book.         
               
               [**The Manual**](https://psykip.vercel.app) addresses these issues trough a **carefully crafted** web experience, enabling frictionless reading of a variety of translations.
               `}
              </MDX>
            </div>
          </div>
        </Band>
        <Band gridless id="direction">
          <div className={cn(g, "gap-y-6")}>
            <div className={cn(slottedInMiddle, "type-flow")}>
              <MDX
                components={{
                  h2: (props) => (
                    <h2 className="block text-2xl font-bold" {...props} />
                  ),
                  strong: (props) => <span className="ink-strong" {...props} />,
                }}
              >
                {`
                ## Design direction

                While the content is the focal point of the site, its presentation is how we solved the problems listed above. **Balancing the tension between the simplicity of “just text on a page” and the limitless possibilities of the web, I choose to take inspiration from print and offer an *almost* “Just text” experience**, where **interactive elements fade in as you reach for them but don’t disturb your reading**.

                The “Reading progress” flow best exemplifies these interactive elements; Nothing is said as the user reads a translation, but when they visit the homepage again, a subtle text indicates their reading progress. If they choose to read the same translation, an option to continue from where they left off appears. **My goal was to make this a “wow moment” inspired by video games that sets the tone of the site, “things will work without getting in your way”**.
              `}
              </MDX>
            </div>
            <div className="relative col-span-full lg:col-start-1 lg:col-end-14">
              <Border
                asWrapper
                media={{ w: 1920, h: 1080 }}
                className="peek lg:mr-0 lg:[--media-width:calc(100%+var(--spacing-peek))]"
              >
                <video
                  width={1920}
                  height={1080}
                  className="ak-frame w-full"
                  autoPlay={false}
                  controls={true}
                  loop={true}
                  muted={true}
                >
                  <source src={reading_progress_webm} type="video/webm" />
                  <source src={reading_progress_mp4} type="video/mp4" />
                </video>
              </Border>
            </div>
            <div className="col-span-3 -col-end-1 flex items-end md:col-end-9 lg:col-start-14 lg:col-end-17">
              <div className="ak-layer ak-frame ak-frame-card/[calc(var(--spacing-peek)-1px)] ak-frame-border ak-edge-5 edge-lit [--lit-from:8%] [--lit-to:4%] peek h-fit ink-muted">
                <div className="py-[calc(--spacing(6)-var(--spacing-peek))]">
                  <MDX>
                    {`
                      *The recent dark theme update follows the same “show, don’t tell” pattern by choosing a theme based purely on system preferences, and a “highlights” feature is planned in the [public roadmap](https://psykip-git-next-bdsq.vercel.app/roadmap).*
                    `}
                  </MDX>
                </div>
              </div>
            </div>
          </div>
        </Band>
        <Band gridless id="visual">
          <div className={cn(g, "gap-y-6")}>
            <h2
              className={cn(
                slottedInMiddle,
                "type-heading block text-2xl font-bold",
              )}
            >
              Visual design
            </h2>
            <div className={cn(slottedInMiddle)}>
              <MDX
                components={{
                  strong: (props) => <span className="ink-strong" {...props} />,
                }}
              >
                {`**The visual design of the site exaggerates the print aesthetic and feel by heavily borrowing defining characteristics and working within carefully built constraints**:`}
              </MDX>
            </div>
            <MDX
              components={{
                ol: (props) => (
                  <ol
                    className={cn(
                      slottedInMiddleWide,
                      "grid list-inside list-decimal gap-6 marker:ink-faint md:grid-cols-2",
                    )}
                    {...props}
                  />
                ),
                li: (props) => <li {...props} />,
                strong: (props) => <span className="ink-strong" {...props} />,
              }}
            >
              {`
              1. **Links have directional arrows**, going to translations is represented by pointing to the right, and going towards the landing page is represented by pointing to the left, **mimicking the turn of pages in a book, forward to the content, and back to the index**.
              1. **No “HUD-y” menu**, the site needs navigation but it felt right to put links along the body of the document, contextualizing them and **allowing users to explore “paths” through the book**.
              1. **No “button-y” buttons**, clickable elements with clearly defined borders and backgrounds felt out of place in a book. Instead, I made deliberate use of **underlined text for links** and **icons for various interactions**.
              1. **No pure black or white**, **shades of tinted gray feel more real**, and **with a grainy overlay achieve a paper-like look**.
              `}
            </MDX>

            <div
              className={cn("col-span-4 flex flex-col gap-y-6 lg:col-span-8")}
            >
              <figure className="-mx-peek md:mr-0" style={mediaRatio(manual_1)}>
                <Border asWrapper>
                  <Image className="ak-frame w-full" alt="" src={manual_1} />
                </Border>
                <figcaption className="px-peek md:pr-0 text-sm/5 italic tracking-wide ink-muted">
                  The landing page mimics a book cover.
                </figcaption>
              </figure>

              <figure className="-mx-peek md:mr-0" style={mediaRatio(manual_2)}>
                <Border asWrapper>
                  <Image className="ak-frame w-full" alt="" src={manual_2} />
                </Border>
                <figcaption className="px-peek md:pr-0 text-sm/5 italic tracking-wide ink-muted">
                  The chapters borrow from actual books with generous line
                  heights, chapter numbers and drop caps.
                </figcaption>
              </figure>
            </div>

            <div
              className={cn("col-span-4 flex flex-col gap-y-6 lg:col-span-8")}
            >
              <figure className="-mx-peek md:ml-0" style={mediaRatio(manual_5)}>
                <Border asWrapper>
                  <Image className="w-full " alt="" src={manual_5} />
                </Border>
                <figcaption className="px-peek md:pl-0 text-sm/5 italic tracking-wide ink-muted">
                  The “compare” pages were inspired by newspapers’s approach to
                  dense information in using columns, adapted to the infinite
                  scrollable canvas of the web to include more whitespace and
                  wider columns.
                </figcaption>
              </figure>

              <figure className="-mx-peek md:ml-0" style={mediaRatio(manual_4)}>
                <div className="flex flex-col gap-6">
                  <Border asWrapper media={manual_3}>
                    <Image className="w-full" alt="" src={manual_3} />
                  </Border>
                  <Border asWrapper>
                    <Image className="w-full" alt="" src={manual_4} />
                  </Border>
                </div>
                <figcaption className="px-peek md:pl-0 text-sm/5 italic tracking-wide ink-muted">
                  The About and Sources pages use layouts inspired by magazines
                  with their horizontal spread and use of whitespace.
                </figcaption>
              </figure>
            </div>
          </div>
        </Band>
        <Band gridless id="nerds">
          <div className={cn(g, "gap-y-6")}>
            <div className={cn(slottedInMiddle, "prose type-flow")}>
              <MDX
                components={{
                  h2: (props) => (
                    <h2 className="text-2xl font-bold" {...props} />
                  ),
                  Popover: (props) => (
                    <Popover {...props}>
                      <StyledPopoverTrigger>
                        {props.children}
                        <QuestionMarkCircledIcon />
                      </StyledPopoverTrigger>
                      <PopoverContent
                        className="overflow-hidden"
                        options={{
                          padding: "none",
                        }}
                      >
                        <figure>
                          <Image alt="" src={manual_kindle} />
                          <figcaption className="text-center">
                            <MDX>{`[More pics on Twitter](https://twitter.com/bedesqui/status/1579608624514871296?s=20)`}</MDX>
                          </figcaption>
                        </figure>
                      </PopoverContent>
                    </Popover>
                  ),
                  strong: (props) => <span className="ink-strong" {...props} />,
                }}
              >
                {`
                ## Technical details for nerds

                Before writing any user-facing code, I spent some time [playing with golang to transform 8 translations into 424 markdown files](https://twitter.com/bedesqui/status/1557388112032137218?s=20). Then, [wrote other scripts to bulk-edit these files and their metadata as needed](https://twitter.com/bedesqui/status/1560750830302760965?s=20).
                
                **I approached development from a static-first angle**, the site is usable with javascript disabled and on pretty much any device, *it even* <Popover>*ran on my kindle*</Popover>. Leveraging [Astro](astro.build/) I **generated hundreds of pages for translations, chapters, and comparisons using data from the markdown files** to populate a few templates. 
                
                For the interactive bits, I used islands of [Solid.js](https://www.solidjs.com/) and scripts with no framework. Deploying on [Vercel](vercel.com/) meant **sub-minute build times even with 490 pages, including the monstrous [“compare all translations” page](psykip.vercel.app/compare/all) with 13200 DOM elements**. Additionally, **[tailwindcss](https://tailwindcss.com/) allowed me to colocate styles and markup without sacrificing functionality**. 
                
                Other relevant technical details include: Prefetching of next pages based on user interaction, resulting in snappy navigation for an Multi Page Application, relocation of analytics script to web workers via [Partytown](https://partytown.builder.io/), and build time image optimization to speed up the site.

                <br />
                For further details, refer to [the source code available on GitHub](https://github.com/bdsqqq/psykip/).
                `}
              </MDX>
            </div>
          </div>
        </Band>
        <Band gridless id="meta">
          <div className={cn(g)}>
            <div
              className={cn(slottedInMiddle, "grid grid-cols-subgrid gap-6")}
            >
              <SidebarContent projMeta={psykipMeta} />
              <div className="type-stack col-span-full mt-12">
                <h3 className="font-bold ink-muted">Next project</h3>
                <p>
                  <StyledLink href="/work/bebop">
                    Cowboy Bebop web poster
                  </StyledLink>
                </p>
              </div>
            </div>
          </div>
        </Band>
        {/* <Band gridless id="results">
          <div className="flex justify-center">
            <figure className="w-fit">
              <blockquote
                className="text-2xl"
                cite="https://clips.twitch.tv/PuzzledCredulousWerewolfDoubleRainbow-MMiwIWFES531KU-u"
              >
                <MDX
                  components={{
                    a: ({ href, ...rest }) => (
                      <StyledLink
                        href={href as string}
                        className="no-underline"
                        {...rest}
                      />
                    ),
                  }}
                >
                  {`[“This is what EPUBs should be”](https://clips.twitch.tv/PuzzledCredulousWerewolfDoubleRainbow-MMiwIWFES531KU-u)`}
                </MDX>
              </blockquote>
              <figcaption className="text-center">
                <MDX>{`Brynn, Co-founder @ [pingdotgg](https://ping.gg/)`}</MDX>
              </figcaption>
            </figure>
          </div>
          <div className={cn(grid())}>
            <ul></ul>
          </div>
        </Band> */}

        {/* <Band headline={{ bold: "05", thin: "Results" }}>
          <MDX>
            {`
               424 chapters,

               8 translations,
               
               490 pages,
               
               13200 dom elements in a page,
               
               straight 100s in Lighthouse,
               
               build times on vercel?

               ## Screenshots

               ## Testimonials

               https://clips.twitch.tv/PuzzledCredulousWerewolfDoubleRainbow-MMiwIWFES531KU-u
              `}
          </MDX>
        </Band>
        <Band headline={{ bold: "03", thin: "Attributions" }}>
          <MDX
            components={{
              ul: (props) => (
                <ul
                  className="list-outside list-disc marker:ink-faint"
                  {...props}
                />
              ),
            }}
          >
            {`
              - Epictetus Version from [el.wikisource.org](https://el.wikisource.org/wiki/%CE%95%CE%B3%CF%87%CE%B5%CE%B9%CF%81%CE%AF%CE%B4%CE%B9%CE%BF%CE%BD)
              - Elizabeth Carter Translation from [mit.edu](http://classics.mit.edu/Epictetus/epicench.html)
              - George Long Translation from [wikisource.org](http://en.wikisource.org/wiki/Enchiridion)
              - P.E. Matheson Translation from [letsreadgreek.com](http://www.letsreadgreek.com/epictetus/mattheson.htm)
              - Stephen Walton Translation from [ideonautics.net](http://www.ideonautics.net/manual2.htm)
              - T.W. Higginson Translation from [tufts.edu](http://www.perseus.tufts.edu/hopper/text?doc=urn:cts:greekLit:tlg0557.tlg002.perseus-eng2:1)
              - T.W. Rolleston Translation from [letsreadgreek.com](http://www.letsreadgreek.com/epictetus/rolleston.htm)
              - William Abbott Oldfather Translation from [en.wikisource.org](https://en.wikisource.org/wiki/Epictetus,_the_Discourses_as_reported_by_Arrian,_the_Manual,_and_Fragments/Manual)
              <br/>
              I took eight markdown files from [Tasuki's website](https://enchiridion.tasuki.org/), then updated their metadata and divided them into 424 files for the individual chapters. My versions of the files are available on [Github](https://github.com/bdsqqq/psykip/tree/master/src/data).
            `}
          </MDX>
        </Band> */}
      </div>
    </Container>
  );
}

const page = { ...psykipMeta, order: 20 };

export const Route = createFileRoute("/work/the-manual")({
  component: TheManualWorkPage,
  staticData: { page },
  head: () => pageHead(page),
});
