import { isTransparent } from "./isTransparent";
import { type Box, measureText, overlaps } from "./obstacles";

type Item = Box & {
  element: Element;
  /** padding inside a filled box is part of the thing, not space around it. */
  isSolid: boolean;
  isSideways: boolean;
  isTitle: boolean;
};
type Pair = { before: Item; after: Item; start: number; end: number };

export type Part = { kind: string; start: number; size: number };
export type Gap = {
  axis: Axis;
  start: number;
  size: number;
  /** the stretch of the other axis where both things face each other. */
  cross: number;
  crossEnd: number;
  /** the padding, margin and gap behind it, when there is more than one. */
  parts: Part[];
  isLoose: boolean;
  /** the things on either side, unless they are images themselves. */
  subjects: Box[];
  /** the ones whose edges can't be seen on the page. */
  outlines: Box[];
};

const AXES = {
  x: {
    start: "left",
    end: "right",
    gap: "columnGap",
    paddingStart: "paddingLeft",
    paddingEnd: "paddingRight",
    marginStart: "marginLeft",
    marginEnd: "marginRight",
    borderStart: "borderLeftWidth",
    borderEnd: "borderRightWidth",
  },
  y: {
    start: "top",
    end: "bottom",
    gap: "rowGap",
    paddingStart: "paddingTop",
    paddingEnd: "paddingBottom",
    marginStart: "marginTop",
    marginEnd: "marginBottom",
    borderStart: "borderTopWidth",
    borderEnd: "borderBottomWidth",
  },
} as const;
type Axis = keyof typeof AXES;

const IMAGES = "img, video, canvas, iframe";
const MEDIA = `${IMAGES}, pre`;
const TITLE = "h2, h3, h4, h5, h6";
/** past this, two things are just far apart, not spaced. */
const MAX_GAP = 240;

const px = (value: string) => Number.parseFloat(value) || 0;

/** text counts from cap height to baseline, since line boxes hide the space
 * people actually see. everything else counts from its edges. */
function collectItems(root: Element): Item[] {
  const items = new Map<Element, Item>();

  for (const media of root.querySelectorAll(MEDIA)) {
    if (media.parentElement?.closest(MEDIA) || !media.checkVisibility())
      continue;
    const { top, bottom, left, right } = media.getBoundingClientRect();
    items.set(media, {
      top,
      bottom,
      left,
      right,
      element: media,
      isSolid: true,
      isSideways: false,
      isTitle: false,
    });
  }

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walker.nextNode()) {
    const text = walker.currentNode;
    const parent = text.parentElement;
    if (!parent || !text.textContent?.trim() || parent.closest(MEDIA)) continue;
    if (!parent.checkVisibility({ opacityProperty: true })) continue;

    const style = getComputedStyle(parent);
    // the ghost numerals behind section labels.
    if (Number(style.opacity) < 0.1 || isTransparent(style.color)) continue;

    let block = parent;
    while (
      block !== root &&
      block.parentElement &&
      /^(inline|contents)/.test(getComputedStyle(block).display)
    ) {
      block = block.parentElement;
    }

    const control = parent.closest<HTMLElement>("a, button");
    const isSolid =
      control !== null &&
      !isTransparent(getComputedStyle(control).backgroundColor);
    if (isSolid) block = control;

    const box = block.getBoundingClientRect();
    // visually hidden text.
    if (box.width <= 1 || box.height <= 1) continue;

    const blockStyle = getComputedStyle(block);
    const isSideways = style.writingMode !== "horizontal-tb";
    const item = items.get(block) ?? {
      top: isSolid ? box.top : Infinity,
      bottom: isSolid ? box.bottom : -Infinity,
      left: box.left + (isSolid ? 0 : px(blockStyle.paddingLeft)),
      right: box.right - (isSolid ? 0 : px(blockStyle.paddingRight)),
      element: block,
      isSolid,
      isSideways,
      isTitle: block.closest(TITLE) !== null,
    };

    if (!isSolid) {
      const metrics = measureText(style, "H");
      const ascent = metrics?.fontBoundingBoxAscent ?? 0;
      const capHeight = metrics?.actualBoundingBoxAscent ?? 0;
      range.selectNodeContents(text);
      for (const line of range.getClientRects()) {
        const baseline = line.top + ascent;
        item.top = Math.min(
          item.top,
          isSideways ? line.top : baseline - capHeight,
        );
        item.bottom = Math.max(
          item.bottom,
          isSideways ? line.bottom : baseline,
        );
      }
    }
    items.set(block, item);
  }

  return [...items.values()].filter(
    (item) => item.bottom > item.top && item.right > item.left,
  );
}

/** text never shows the box it is measured by, even inside a filled one. */
function hasVisibleEdge({ element, isSolid }: Item) {
  if (!isSolid) return false;
  if (element.matches(IMAGES)) return true;
  const style = getComputedStyle(element);
  return (
    !isTransparent(style.backgroundColor) ||
    (px(style.borderTopWidth) > 0 && !isTransparent(style.borderTopColor))
  );
}

function findPairs(items: Item[], axis: Axis): Pair[] {
  const { start, end } = AXES[axis];
  const cross = AXES[axis === "x" ? "y" : "x"];

  return items.flatMap((after) => {
    const lane = items.filter(
      (item) =>
        item !== after &&
        // an image behind this isn't a neighbor.
        !(item.element.matches(IMAGES) && overlaps(item, after, -2)) &&
        Math.min(item[cross.end], after[cross.end]) -
          Math.max(item[cross.start], after[cross.start]) >
          1,
    );
    // something that starts inside another thing has no gap before it.
    if (
      lane.some(
        (item) => item[start] < after[start] && item[end] > after[start] + 1,
      )
    )
      return [];

    const before = lane
      .filter((item) => item[end] <= after[start] + 1)
      .reduce<Item | undefined>(
        (nearest, item) =>
          !nearest || item[end] > nearest[end] ? item : nearest,
        undefined,
      );
    if (!before) return [];
    const size = after[start] - before[end];
    return size < 1 || size > MAX_GAP
      ? []
      : [{ before, after, start: before[end], end: after[start] }];
  });
}

function findSharedParent(a: Element, b: Element) {
  let parent = a.parentElement;
  while (parent && !parent.contains(b)) parent = parent.parentElement;
  return parent;
}

/** from an item up to, but not including, the parent it shares with another. */
function ancestry(element: Element, parent: Element) {
  const chain: Element[] = [];
  for (
    let current: Element | null = element;
    current && current !== parent;
    current = current.parentElement
  ) {
    chain.push(current);
  }
  return chain;
}

function findParts(pair: Pair, parent: Element, axis: Axis): Part[] {
  const names = AXES[axis];
  const parts: { kind: string; start: number; end: number }[] = [];

  const chainBefore = ancestry(pair.before.element, parent);
  for (const element of chainBefore) {
    const style = getComputedStyle(element);
    const edge = element.getBoundingClientRect()[names.end];
    const inner = edge - px(style[names.borderEnd]);
    if (element !== pair.before.element || !pair.before.isSolid) {
      parts.push({
        kind: "padding",
        start: inner - px(style[names.paddingEnd]),
        end: inner,
      });
    }
    parts.push({
      kind: "margin",
      start: edge,
      end: edge + px(style[names.marginEnd]),
    });
  }

  const chainAfter = ancestry(pair.after.element, parent);
  for (const element of chainAfter) {
    const style = getComputedStyle(element);
    const edge = element.getBoundingClientRect()[names.start];
    const inner = edge + px(style[names.borderStart]);
    if (element !== pair.after.element || !pair.after.isSolid) {
      parts.push({
        kind: "padding",
        start: inner,
        end: inner + px(style[names.paddingStart]),
      });
    }
    parts.push({
      kind: "margin",
      start: edge - px(style[names.marginStart]),
      end: edge,
    });
  }

  const childBefore = chainBefore.at(-1);
  const childAfter = chainAfter.at(-1);
  if (!childBefore || !childAfter) return [];
  const edgeBefore = childBefore.getBoundingClientRect()[names.end];
  const edgeAfter = childAfter.getBoundingClientRect()[names.start];
  // negative margins pull boxes together, so a margin only counts for the
  // space it still takes up between them.
  for (const part of parts) {
    if (part.kind !== "margin") continue;
    if (part.end === edgeAfter) part.start = Math.max(part.start, edgeBefore);
    if (part.start === edgeBefore) part.end = Math.min(part.end, edgeAfter);
  }

  const parentStyle = getComputedStyle(parent);
  if (/flex|grid/.test(parentStyle.display)) {
    const start =
      edgeBefore + px(getComputedStyle(childBefore)[names.marginEnd]);
    // a negative margin eats into the gap, so only what's left of it counts.
    parts.push({
      kind: "gap",
      start: Math.max(start, edgeBefore),
      end: Math.min(start + px(parentStyle[names.gap]), edgeAfter),
    });
  }

  // clipping to the previous part keeps collapsed margins from counting twice.
  let cursor = pair.start;
  return parts
    .toSorted((a, b) => a.start - b.start)
    .flatMap(({ kind, start, end }) => {
      const from = Math.max(start, cursor);
      const size = Math.min(end, pair.end) - from;
      if (size < 1) return [];
      cursor = from + size;
      return [{ kind, start: from, size }];
    });
}

function measureAxis(items: Item[], axis: Axis, origin: DOMRect): Gap[] {
  const { start } = AXES[axis];
  const cross = AXES[axis === "x" ? "y" : "x"];
  const pairs = findPairs(items, axis);
  const seen = new Map<Element, Set<string>>();

  return pairs.flatMap((pair) => {
    const { before, after } = pair;
    const parent = findSharedParent(before.element, after.element);
    if (!parent) return [];

    // one ruler per gutter, not one per row beside it.
    if (axis === "x") {
      const gutters = seen.get(parent) ?? new Set();
      const key = `${Math.round(pair.start)}:${Math.round(pair.end)}`;
      if (gutters.has(key)) return [];
      seen.set(parent, gutters.add(key));
    }

    const size = pair.end - pair.start;
    const parts = findParts(pair, parent, axis);
    const previous = pairs.find((candidate) => candidate.after === before);
    const toLayer = ({ top, bottom, left, right }: Box): Box => ({
      top: top - origin.top,
      bottom: bottom - origin.top,
      left: left - origin.left,
      right: right - origin.left,
    });
    return [
      {
        axis,
        start: pair.start - origin[start],
        size,
        cross:
          Math.max(before[cross.start], after[cross.start]) -
          origin[cross.start],
        crossEnd:
          Math.min(before[cross.end], after[cross.end]) - origin[cross.start],
        parts:
          parts.length > 1
            ? parts.map((part) => ({
                ...part,
                start: part.start - origin[start],
              }))
            : [],
        isLoose:
          axis === "y" &&
          before.isTitle &&
          previous !== undefined &&
          size > previous.end - previous.start - 1,
        subjects: [before, after]
          .filter(({ element }) => !element.matches(IMAGES))
          .map(toLayer),
        outlines: [before, after]
          .filter((item) => !hasVisibleEdge(item))
          .map(toLayer),
      },
    ];
  });
}

export function measureSpacing(layer: HTMLElement): Gap[] {
  const main = layer.parentElement?.querySelector("main");
  if (!main) return [];
  const origin = layer.getBoundingClientRect();
  const items = collectItems(main);
  return [
    ...measureAxis(items, "x", origin),
    // sideways labels sit beside their section, not above the next one.
    ...measureAxis(
      items.filter((item) => !item.isSideways),
      "y",
      origin,
    ),
  ];
}
