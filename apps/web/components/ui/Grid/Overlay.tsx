"use client";

import { useState } from "react";
import { grid } from "@/components/ui/Grid";
import { Button } from "~/routes/library/button/-button";
import { GridIcon } from "@radix-ui/react-icons";
import { cn } from "@/lib/styling";
import { ToolboxItem } from "@/components/toolbox";

/** This diagnostic must remain see-through; derive transparent paint from ink,
 * rather than opening opaque layers over the content being inspected. */
export const Overlay = () => {
  const [visible, setVisible] = useState(false);
  return (
    <>
      <ToolboxItem name="grid-overlay">
        <Button
          aria-pressed={visible}
          aria-label="toggle grid overlay"
          className="ak-frame-join-item"
          onClick={() => setVisible((value) => !value)}
          icon={<GridIcon />}
        />
      </ToolboxItem>
      <div
        aria-hidden="true"
        className={cn(
          visible ? "opacity-100" : "opacity-0",
          "pointer-events-none absolute inset-0 z-35 transition-opacity duration-fast-01 ease-productive-standard",
        )}
        style={{
          backgroundColor:
            "color-mix(in oklab, var(--ak-text) 1%, transparent)",
          backgroundImage: `linear-gradient(
            color-mix(in oklab, var(--ak-text) 8%, transparent) 1px,
            transparent 1px calc((1rlh - 1rem) / 2),
            color-mix(in oklab, var(--ak-text) 4%, transparent) 0 calc((1rlh + 1rem) / 2),
            transparent 0
          )`,
          backgroundSize: "100% 1rlh",
        }}
      >
        <div
          className={cn(grid({ mode: "narrow" }), "page-grid h-full")}
          style={{
            backgroundImage:
              "linear-gradient(to right, color-mix(in oklab, var(--ak-text) 4%, transparent) 1px, transparent 1px)",
            backgroundSize: "0.5rlh 100%",
          }}
        >
          {Array.from({ length: 16 }, (_, index) => (
            <div
              key={index}
              className={cn(
                "hidden",
                index < 4 && "block",
                index < 8 && "md:block",
                index < 16 && "lg:block",
              )}
              style={{
                boxShadow:
                  "inset 1px 0 color-mix(in oklab, var(--ak-text) 8%, transparent), inset -1px 0 color-mix(in oklab, var(--ak-text) 8%, transparent)",
                backgroundColor:
                  "color-mix(in oklab, var(--ak-text) 4%, transparent)",
              }}
            >
              {/* the second fill marks the content bounds; what's left is gutter. */}
              <div
                className="relative h-full w-full text-center ink-muted"
                style={{
                  backgroundColor:
                    "color-mix(in oklab, var(--ak-text) 4%, transparent)",
                }}
              >
                <div className="sticky inset-x-0 top-4">{index + 1}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
};
