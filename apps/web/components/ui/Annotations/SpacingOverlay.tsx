"use client";

import { RowSpacingIcon } from "@radix-ui/react-icons";
import { cn } from "@/lib/styling";
import { AnnotationLayer } from "./AnnotationLayer";
import { LeaderLine } from "./LeaderLine";
import type { Box } from "./obstacles";
import { type Drawing, placeSpacing } from "./placeSpacing";
import { useAnnotations } from "./useAnnotations";

const HATCH =
  "repeating-linear-gradient(-45deg, currentColor 0 0.5px, transparent 0.5px 4px)";

const toStyle = ({ top, bottom, left, right }: Box) => ({
  top,
  left,
  width: right - left,
  height: bottom - top,
});

/** |---- 32px ----| */
function Ruler({
  axis,
  ruler,
  hole,
}: Pick<Drawing, "axis" | "ruler" | "hole">) {
  const isX = axis === "x";
  const cap = cn("shrink-0 bg-current", isX ? "h-full w-px" : "h-px w-full");
  const line = cn("flex-1 bg-current", isX ? "h-px" : "w-px");

  return (
    <div
      data-mark="ruler"
      className={cn("absolute flex items-center", !isX && "flex-col")}
      style={toStyle(ruler)}
    >
      <span className={cap} />
      <span className={line} />
      <span className="shrink-0" style={{ [isX ? "width" : "height"]: hole }} />
      <span className={line} />
      <span className={cap} />
    </div>
  );
}

/** Rulers between things. When a gap is really several added together, each one
 * gets its own hatched block beside the total. A circled number means a title
 * sits no closer to its own text than to what came before it. Things without a
 * visible edge get a dashed outline of the box they are measured by. */
export const SpacingOverlay = () => {
  const { annotations, layerRef, toggle, visible } =
    useAnnotations(placeSpacing);

  // one thing can sit beside several gaps.
  const outlines = new Map(
    annotations
      .flatMap((drawing) => drawing.outlines)
      .map((box) => [Object.values(box).map(Math.round).join(":"), box]),
  );

  return (
    <AnnotationLayer
      name="spacing"
      icon={<RowSpacingIcon />}
      visible={visible}
      onToggle={toggle}
      layerRef={layerRef}
    >
      {/* no data-mark, or other overlays would keep their labels out of the
          whole box. */}
      {[...outlines].map(([key, box]) => (
        <div
          key={key}
          className="absolute outline outline-dashed outline-current/50"
          style={toStyle(box)}
        />
      ))}
      {annotations.map(({ axis, ruler, hole, blocks, labels, leader }) => (
        <div key={`${axis}:${ruler.top}:${ruler.left}`}>
          <Ruler axis={axis} ruler={ruler} hole={hole} />
          {leader && <LeaderLine {...leader} />}
          {blocks.map((block) => (
            <div
              key={`${block.top}:${block.left}`}
              data-mark="block"
              className="absolute border border-current/50"
              style={{ ...toStyle(block), backgroundImage: HATCH }}
            />
          ))}
          {labels.map((label) => (
            <span
              key={`${label.top}:${label.left}`}
              data-mark="label"
              className={cn(
                "absolute grid place-items-center whitespace-nowrap",
                label.isCircled &&
                  "ak-frame ak-frame-force ak-frame-badge/0 ak-frame-border border-current",
              )}
              style={toStyle(label)}
            >
              {label.text}
            </span>
          ))}
        </div>
      ))}
    </AnnotationLayer>
  );
};
