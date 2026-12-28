"use client";

import { RowSpacingIcon } from "@radix-ui/react-icons";
import { cn } from "@/lib/styling";
import { AnnotationLayer } from "./AnnotationLayer";
import { type Gap, measureSpacing } from "./measureSpacing";
import { useAnnotations } from "./useAnnotations";

const HATCH =
  "repeating-linear-gradient(-45deg, currentColor 0 0.5px, transparent 0.5px 4px)";
/** below this the number doesn't fit inside the line, so it sits beside it. */
const MIN_INLINE = { x: 44, y: 28 };

/** |---- 32px ----| */
function Ruler({ axis, size }: Pick<Gap, "axis" | "size">) {
  const isInline = size >= MIN_INLINE[axis];
  const cap = cn(
    "shrink-0 bg-current",
    axis === "x" ? "h-1.5 w-px" : "h-px w-1.5",
  );
  const line = cn("flex-1 bg-current", axis === "x" ? "h-px" : "w-px");
  const label = `${Math.round(size)}px`;

  return (
    <div
      className={cn(
        "absolute flex items-center",
        axis === "x"
          ? "w-full -translate-y-1/2"
          : "h-full -translate-x-1/2 flex-col",
      )}
    >
      <span className={cap} />
      <span className={line} />
      {isInline && (
        <>
          <span className={axis === "x" ? "px-1" : "py-0.5"}>{label}</span>
          <span className={line} />
        </>
      )}
      <span className={cap} />
      {!isInline && (
        <span
          className={cn(
            "absolute",
            axis === "x"
              ? "left-1/2 top-full -translate-x-1/2 pt-0.5"
              : "left-full top-1/2 -translate-y-1/2 pl-0.5",
          )}
        >
          {label}
        </span>
      )}
    </div>
  );
}

/** Rulers between things. When a gap is really several added together, each one
 * gets its own hatched block beside the total. Red means a title sits no closer
 * to its own text than to what came before it. */
export const SpacingOverlay = () => {
  const { annotations, layerRef, toggle, visible } =
    useAnnotations(measureSpacing);

  return (
    <AnnotationLayer
      name="spacing"
      icon={<RowSpacingIcon />}
      visible={visible}
      onToggle={toggle}
      layerRef={layerRef}
    >
      {annotations.map(({ axis, start, size, cross, parts, isLoose }) => (
        <div
          key={`${axis}:${start}:${cross}`}
          className={cn("absolute", isLoose && "text-danger")}
          style={
            axis === "x"
              ? { left: start, top: cross + 6, width: size }
              : { top: start, left: cross + 14, height: size }
          }
        >
          <Ruler axis={axis} size={size} />
          {parts.map((part) => (
            <div
              key={part.start}
              className={cn(
                "absolute flex items-center border border-current/50",
                axis === "x" ? "top-4 h-4" : "left-8 w-6",
              )}
              style={{
                [axis === "x" ? "left" : "top"]: part.start - start,
                [axis === "x" ? "width" : "height"]: part.size,
                backgroundImage: HATCH,
              }}
            >
              {axis === "y" && part.size >= 8 && (
                <span className="absolute left-full whitespace-nowrap pl-1">
                  {part.kind} {Math.round(part.size)}
                </span>
              )}
            </div>
          ))}
          {axis === "x" && parts.length > 0 && (
            <span className="absolute left-1/2 top-8 -translate-x-1/2 whitespace-nowrap pt-0.5">
              {parts.map((part) => Math.round(part.size)).join(" · ")}
            </span>
          )}
        </div>
      ))}
    </AnnotationLayer>
  );
};
