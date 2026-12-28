"use client";

import Band, { BandProps } from "../Band";
import { Focusable } from "@ariakit/react";

export function ProjectLayout({
  children,
  projMeta,
  nextProjMeta,
  className,
  ...props
}: React.ComponentPropsWithRef<"div"> & {
  projMeta: Meta;
  /** only name + slug are rendered; keeps work routes from circular-importing full meta */
  nextProjMeta?: Pick<Meta, "name" | "urlSlug">;
}) {
  const [isFaded, setIsFaded] = React.useState(false);
  const asideRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleScroll = () => {
      if (!asideRef.current) return;
      const asidePxFromTopWhenSticky = 32;
      const asidePxFromTop = asideRef.current.getBoundingClientRect().top;

      // TODO: Should probably hook into useMeasure or something like that for now this is fine
      const bottomOfWindow =
        document.documentElement.scrollTop + window.innerHeight ===
        document.documentElement.offsetHeight;

      if (
        asidePxFromTop == asidePxFromTopWhenSticky &&
        bottomOfWindow === false
      ) {
        setIsFaded(true);
      } else {
        setIsFaded(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div
      className={cn("page-grid", grid({ mode: "narrow" }), className)}
      {...props}
    >
      <div className="col-span-full flex flex-col gap-12 md:gap-18 md:col-end-7 lg:col-end-13">
        {children}
      </div>

      <div className="sticky top-[1.5rem] z-aboveVignette col-span-full -my-2 h-fit max-h-[calc(100vh_-_4.5rem)] overflow-auto py-2 md:col-start-7 lg:col-start-13">
        {/* Mobile */}
        <div className={cn(subGrid()(), "mt-12 gap-y-6 md:hidden")}>
          <SidebarContent projMeta={projMeta} />
          {nextProjMeta && (
            <>
              <div className="type-stack col-span-4 mt-6">
                <p className="ink-muted font-bold">Next project</p>
                <span className="ink-base">
                  <StyledLink href={`/work/${nextProjMeta.urlSlug}`}>
                    {nextProjMeta.name}
                  </StyledLink>
                </span>
              </div>
            </>
          )}
        </div>

        {/* Desktop */}
        <div
          ref={asideRef}
          className={cn(subGrid()(), "hidden md:flex md:flex-col md:gap-6")}
        >
          <aside
            className={cn(
              "transition-opacity duration-fast-02 ease-expressive-standard focus-within:opacity-100 hover:opacity-100",
              isFaded ? "opacity-40" : "opacity-100",
            )}
          >
            <Focusable className={"flex md:flex-col md:gap-6"}>
              <SidebarContent projMeta={projMeta} />
            </Focusable>
          </aside>
          {nextProjMeta && (
            <>
              <Separator className="-mb-px w-11" />
              <div className="type-stack">
                <p className="ink-muted font-bold">Next project</p>
                <span className="ink-base">
                  <StyledLink href={`/work/${nextProjMeta.urlSlug}`}>
                    {nextProjMeta.name}
                  </StyledLink>
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export const SidebarContent = ({ projMeta }: { projMeta: Meta }) => {
  return (
    <>
      <div className="type-stack col-span-2 self-start">
        <p className="ink-muted font-bold">Type of work</p>
        <ul>
          {projMeta.roles.map((role, i) => {
            return (
              <li key={`role-${i}`}>
                {role}
                {i < projMeta.roles.length - 1 && ","}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="type-stack col-span-2 self-start">
        <p className="ink-muted font-bold">Project type</p>
        <p>{projMeta.type}</p>
      </div>

      <div className="type-stack col-span-2 self-start">
        <p className="ink-muted font-bold">Tools</p>
        <ul>
          {projMeta.tools.map((tool, i) => {
            return (
              <li className="[display:inline_list-item]" key={i}>
                {tool}
                {i < projMeta.tools.length - 1 && ", "}
              </li>
            );
          })}
        </ul>
      </div>
      <div className="type-stack col-span-2 self-start">
        <p className="ink-muted font-bold">Date</p>
        <p>{projMeta.date}</p>
      </div>
    </>
  );
};

export function ProjectBand({
  options,
  children,
  ...props
}: PropsWithChildren<BandProps>) {
  return (
    <Band
      options={{
        padding: "none",
        ...options,
        subGrid: {
          lg: 12,
          md: 6,
          sm: 4,
          ...options?.subGrid,
        },
      }}
      {...props}
    >
      <div className="type-flow">{children}</div>
    </Band>
  );
}

import { Separator } from "@/ui/Separator";
import StyledLink from "@/ui/StyledLink";

import { Meta } from "@/components/ProjectStuff/Projects";
import React, { PropsWithChildren } from "react";
import { grid, subGrid } from "../ui/Grid";
import { cn } from "@/lib/styling";
