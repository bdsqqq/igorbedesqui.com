import { cn } from "@/lib/styling";
import type { HTMLProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";

const stageVariants = cva("", {
  variants: {
    border: {
      true: "edge-over ak-edge-15",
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
    <div className="relative isolate">
      {/* no height, but its width still counts, so long titles widen the box. */}
      {title && (
        <div className="relative z-10 mx-4 h-0 text-xs leading-none whitespace-nowrap">
          <span className="ak-layer relative -top-1.5 block w-fit px-0.5 ink-muted">
            {title}
          </span>
        </div>
      )}
      <div
        className={cn(
          "ak-layer ak-layer-2 ak-frame ak-frame-p-card grid min-h-18 w-full place-items-center overflow-visible px-4",
          stageVariants({ ...options }),
          className,
        )}
        {...rest}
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
