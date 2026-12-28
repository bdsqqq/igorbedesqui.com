import { type Gap, measureSpacing } from "./measureSpacing";
import {
  type Box,
  collectObstacles,
  findSpot,
  type Leader,
  measureText,
  overlaps,
  traceLeader,
  withoutBackdrops,
} from "./obstacles";

export type Label = Box & { text: string; isCircled: boolean };
export type Drawing = {
  axis: Gap["axis"];
  ruler: Box;
  /** room left in the middle of the ruler for its number. */
  hole: number;
  blocks: Box[];
  labels: Label[];
  leader: Leader | null;
  outlines: Box[];
};
type Detail = "full" | "blocks" | "bare" | "line";

const LABEL_HEIGHT = 9;
const STEP = 4;

type Measure = (text: string) => number;

/** `along` runs with the gap, `across` runs along the edges beside it. */
function toBox(
  axis: Gap["axis"],
  along: readonly [number, number],
  across: readonly [number, number],
): Box {
  const [left, right] = axis === "x" ? along : across;
  const [top, bottom] = axis === "x" ? across : along;
  return { top, bottom, left, right };
}

function createLabel(
  text: string,
  x: number,
  y: number,
  align: -1 | 0 | 1,
  measure: Measure,
  isCircled = false,
): Label {
  const width = measure(text) + (isCircled ? 8 : 0);
  const height = LABEL_HEIGHT + (isCircled ? 4 : 0);
  const left = align === 0 ? x - width / 2 : align === 1 ? x : x - width;
  return {
    text,
    isCircled,
    left,
    right: left + width,
    top: y - height / 2,
    bottom: y + height / 2,
  };
}

/** One gap drawn at `cross`, with its details on the `side` given. */
function draw(
  gap: Gap,
  cross: number,
  side: 1 | -1,
  detail: Detail,
  measure: Measure,
): Drawing {
  const { axis, start, size, isLoose } = gap;
  const middle = start + size / 2;
  const total = `${Math.round(size)}px`;
  const drawing: Drawing = {
    axis,
    ruler: toBox(axis, [start, start + size], [cross - 3, cross + 3]),
    hole: 0,
    blocks: [],
    labels: [],
    leader: null,
    outlines: gap.outlines,
  };
  if (detail === "line") return drawing;

  const circle = isLoose ? 4 : 0;
  const length =
    axis === "x" ? measure(total) + circle * 2 : LABEL_HEIGHT + circle;
  const isInline = size >= length + 16;
  if (isInline) drawing.hole = length + 4;
  if (axis === "x") {
    const y = isInline ? cross : cross + side * 10;
    drawing.labels.push(createLabel(total, middle, y, 0, measure, isLoose));
  } else {
    const x = isInline ? cross : cross + side * 6;
    const align = isInline ? 0 : side;
    drawing.labels.push(createLabel(total, x, middle, align, measure, isLoose));
  }
  if (detail === "bare" || gap.parts.length === 0) return drawing;

  const near = axis === "y" ? 32 : isInline ? 10 : 18;
  const far = near + (axis === "y" ? 24 : 12);
  const across =
    side === 1
      ? ([cross + near, cross + far] as const)
      : ([cross - far, cross - near] as const);
  drawing.blocks = gap.parts.map((part) =>
    toBox(axis, [part.start, part.start + part.size], across),
  );
  if (detail === "blocks") return drawing;

  if (axis === "x") {
    const sum = gap.parts.map((part) => Math.round(part.size)).join("+");
    drawing.labels.push(
      createLabel(sum, middle, cross + side * (far + 7), 0, measure),
    );
    return drawing;
  }
  // thin parts sit closer together than their names can.
  let previous = -Infinity;
  for (const part of gap.parts) {
    const y = Math.max(part.start + part.size / 2, previous + LABEL_HEIGHT + 2);
    previous = y;
    drawing.labels.push(
      createLabel(
        `${part.kind} ${Math.round(part.size)}`,
        cross + side * (far + 4),
        y,
        side,
        measure,
      ),
    );
  }
  return drawing;
}

const shrink = (box: Box, by: number): Box => ({
  top: box.top + by,
  bottom: box.bottom - by,
  left: box.left + by,
  right: box.right - by,
});

/** the ends of a ruler touch the things it measures, so only its middle has to
 * be clear. */
const isClear = (drawing: Drawing, obstacles: Box[], width: number) =>
  drawing.labels.every(
    (label) =>
      label.left >= 0 &&
      label.right <= width &&
      !obstacles.some((obstacle) => overlaps(label, obstacle, 1)),
  ) &&
  [drawing.ruler, ...drawing.blocks].every((box) => {
    const inner = shrink(box, 2);
    return !obstacles.some((obstacle) => overlaps(inner, obstacle));
  });

function* crossings({ axis, cross, crossEnd }: Gap) {
  const first = cross + (axis === "x" ? 6 : 14);
  for (let at = first; at <= crossEnd - 3; at += STEP) yield at;
  for (let at = first - STEP; at >= cross + 3; at -= STEP) yield at;
  yield (cross + crossEnd) / 2;
}

/** just past where the two things face each other, for when something like an
 * icon fills the space between them. */
function* crossingsBeyond({ cross, crossEnd }: Gap) {
  for (let by = STEP; by <= 24; by += STEP) {
    yield crossEnd + by;
    yield cross - by;
  }
}

/** a missing number is worse than one on a leader. */
const countMissing = (drawings: Drawing[]) =>
  drawings.reduce(
    (total, { labels, leader }) =>
      total + (labels.length === 0 ? 100 : leader ? 1 : 0),
    0,
  );

/** A bare ruler with its number moved to the nearest free spot. */
function callOut(
  gap: Gap,
  cross: number,
  obstacles: Box[],
  width: number,
  measure: Measure,
): Drawing | null {
  const drawing = draw(gap, cross, 1, "line", measure);
  if (!isClear(drawing, obstacles, width)) return null;
  const middle = gap.start + gap.size / 2;
  const isX = gap.axis === "x";
  const anchor = isX ? { x: middle, y: cross } : { x: cross, y: middle };
  const home = createLabel(
    `${Math.round(gap.size)}px`,
    isX ? middle : cross + 6,
    isX ? cross + 10 : middle,
    isX ? 0 : 1,
    measure,
    gap.isLoose,
  );
  const spot = findSpot(home, anchor, obstacles, width);
  if (!spot) return null;
  return {
    ...drawing,
    labels: [{ ...home, ...spot.label }],
    leader: spot.leader,
  };
}

/** Slides each drawing along its gap until nothing in it touches the page's
 * text, icons, images or another drawing, dropping detail only when no spot has room. */
export function placeSpacing(layer: HTMLElement): Drawing[] {
  const style = getComputedStyle(layer);
  const measure = (text: string) =>
    measureText(style, text)?.width ?? text.length * 6;
  const { text, icons, images } = collectObstacles(layer);
  const width = layer.clientWidth;

  const place = (gap: Gap, placed: Box[]) => {
    const reach = 80;
    const lane = toBox(
      gap.axis,
      [gap.start - reach, gap.start + gap.size + reach],
      [gap.cross - 160, gap.crossEnd + 160],
    );
    const isNear = (box: Box) => overlaps(box, lane);
    const obstacles = [
      ...text,
      ...icons,
      ...withoutBackdrops(images, gap.subjects),
      ...placed,
    ].filter(isNear);
    const inside = [...crossings(gap)];
    const outside = [...crossingsBeyond(gap)];

    const findClear = (detail: Detail, crosses: number[]) => {
      for (const cross of crosses) {
        for (const side of [1, -1] as const) {
          const drawing = draw(gap, cross, side, detail, measure);
          if (isClear(drawing, obstacles, width)) return drawing;
        }
      }
      return null;
    };
    const findCallOut = (crosses: number[]) => {
      for (const cross of crosses) {
        const drawing = callOut(gap, cross, obstacles, width, measure);
        if (drawing) return drawing;
      }
      return null;
    };

    return (
      findClear("full", inside) ??
      (gap.parts.length > 0 ? findClear("blocks", inside) : null) ??
      findClear("bare", inside) ??
      findCallOut(inside) ??
      findClear("bare", outside) ??
      findCallOut(outside) ??
      findClear("line", [...inside, ...outside]) ??
      draw(gap, (gap.cross + gap.crossEnd) / 2, 1, "line", measure)
    );
  };

  // small gaps have the fewest places to go, so they pick first. any that
  // still had to settle for less go ahead of everyone on the next try.
  let gaps = measureSpacing(layer).toSorted((a, b) => a.size - b.size);
  let drawings: Drawing[] = [];
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const placed: Box[] = [];
    const cramped: Gap[] = [];
    const next = gaps.map((gap) => {
      const drawing = place(gap, placed);
      placed.push(
        drawing.ruler,
        ...drawing.blocks,
        ...drawing.labels,
        ...(drawing.leader ? traceLeader(drawing.leader) : []),
      );
      if (drawing.labels.length === 0 || drawing.leader) cramped.push(gap);
      return drawing;
    });
    if (attempt === 0 || countMissing(next) < countMissing(drawings))
      drawings = next;
    if (cramped.length === 0) break;
    gaps = [...cramped, ...gaps.filter((gap) => !cramped.includes(gap))];
  }
  return drawings;
}
