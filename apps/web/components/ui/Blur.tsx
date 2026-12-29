import { cn } from "@/lib/styling";
import { HTMLProps } from "react";

/** Optional asides are deliberately obscured before interaction; opacity-based paint
 * avoids turning that hidden state into normal readable ink via the contrast floor.
 * [&_a]: same late-fade problem as contentListRow. */
export const Blur = ({
  tabIndex,
  className,
  focusable = true,
  ...rest
}: { focusable?: boolean } & HTMLProps<HTMLSpanElement>) => (
  <span
    tabIndex={tabIndex ?? (focusable ? 0 : -1)}
    className={cn(
      "group/blur [&_a]:transition-none [:where(&)]:[color:color-mix(in_oklab,var(--ak-text)_15%,transparent)] blur-sm filter transition-[filter,color] duration-moderate-02 ease-productive-standard focus-within:ink-base focus-within:blur-none hover:ink-base hover:blur-none focus:ink-base focus:blur-none",
      className,
    )}
    {...rest}
  />
);
