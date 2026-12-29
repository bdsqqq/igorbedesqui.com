import { contentListRow } from "@/components/ContentList";
import StyledLink from "@/components/ui/StyledLink";
import { UnstyledLink } from "@/components/ui/primitives";
import { cn } from "@/lib/styling";
import { useSectionPages } from "@/lib/use-section-pages";

type WorkEntry = {
  name: string;
  description: string;
  date?: string;
  /** our own page about the work; makes the whole row a link. */
  href?: string;
  /** the work itself; links only the name. */
  site?: string;
};

export const axiom = {
  name: "Axiom",
  description: "UI & Engineering for making sense of petabytes of logs.",
  date: "2023 ~ 2026",
  site: "https://axiom.co",
} satisfies WorkEntry;

/** drop axiom here once its page is listed, or it shows up twice. */
export function useWorkEntries(): WorkEntry[] {
  return [axiom, ...useSectionPages("/work")];
}

export function WorkRow({
  entry,
  heading: Heading,
  className,
}: {
  entry: WorkEntry;
  heading: "h2" | "h3";
  className?: string;
}) {
  const content = (
    <>
      <header>
        <Heading className="inline font-bold">
          {entry.site ? (
            <StyledLink href={entry.site}>{entry.name}</StyledLink>
          ) : (
            entry.name
          )}
        </Heading>{" "}
        <span className="text-bold inline-block transform text-end text-xs tracking-tighter ink-base transition-all duration-moderate-01 ease-productive-standard group-hover:translate-x-0 group-hover:opacity-100 group-focus-within:translate-x-0 group-focus-within:opacity-100 md:-translate-x-4 md:opacity-0">
          {entry.date}
        </span>
      </header>
      <p>{entry.description}</p>
    </>
  );
  const row = cn(contentListRow, "type-stack", className);
  return entry.href ? (
    <UnstyledLink className={row} href={entry.href}>
      {content}
    </UnstyledLink>
  ) : (
    <div className={row}>{content}</div>
  );
}
