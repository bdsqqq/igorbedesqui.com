import type { ReactElement } from "react";

/** Ownership is fixed at mount; remount to switch controlled/uncontrolled mode. */
export type OpenStateProps =
  | {
      open: boolean;
      onOpenChange: (open: boolean) => void;
      defaultOpen?: never;
    }
  | {
      open?: never;
      defaultOpen?: boolean;
      onOpenChange?: (open: boolean) => void;
    };

/** Ariakit owns merging; asChild is only shorthand for its element render slot. */
export type AsChildProps<
  Props extends { children?: unknown; render?: unknown },
> = Omit<Props, "children" | "render"> &
  (
    | { asChild: true; children: ReactElement; render?: never }
    | {
        asChild?: false;
        children?: Props["children"];
        render?: Props["render"];
      }
  );

/** Controlled mode needs a setter and cannot also carry a default. */
export function assertOpenOwnership(
  name: string,
  {
    open,
    defaultOpen,
    onOpenChange,
  }: {
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
  },
) {
  if (open !== undefined && (defaultOpen !== undefined || !onOpenChange)) {
    throw new Error(
      `${name} requires onOpenChange with open and forbids defaultOpen with open`,
    );
  }
}

export function assertSingleSlot(
  name: string,
  { asChild, render }: { asChild?: boolean; render?: unknown },
) {
  if (asChild && render !== undefined) {
    throw new Error(`${name} accepts either asChild or render`);
  }
}
