import { cn } from "@/lib/styling";
import type { HTMLProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";

const stageVariants = cva("", {
  variants: {
    border: {
      true: "ak-frame-ring",
    },
    rounded: {
      true: "ak-frame-card",
      false: "ak-frame-force ak-frame-rounded-none",
    },
  },
  defaultVariants: {
    border: true,
    rounded: true,
  },
});

type StageVariants = VariantProps<typeof stageVariants>;

/**
 * Used to preview components in isolation.
 */
export const Stage = ({
  options,
  children,
  className,
  title,
  ...rest
}: { options?: {} & StageVariants } & HTMLProps<HTMLDivElement>) => {
  return (
    <div
      className={cn(
        "ak-layer ak-layer-darken-2 ak-frame ak-frame-p-card relative isolate -ml-3 px-3 flex snap-h-6 min-w-0 flex-col overflow-visible",
        stageVariants({ ...options }),
        className,
      )}
      {...rest}
    >
      {title && <div className="-mt-4 py-1 text-xs ink-muted">{title}</div>}
      <div
        className={cn(
          "grid w-full flex-1 auto-rows-[minmax(2rem,auto)] content-start items-center justify-items-start [&>button]:-ml-2 [&>button]:px-2",
          title && "pt-5",
        )}
      >
        {children}
      </div>
    </div>
  );
};

export const StagesWrap = ({
  className,
  ...rest
}: HTMLProps<HTMLDivElement>) => {
  return (
    <div
      className={cn(
        "grid w-full grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4",
        className,
      )}
      {...rest}
    />
  );
};
