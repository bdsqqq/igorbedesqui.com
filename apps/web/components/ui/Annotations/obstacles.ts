import { isTransparent } from "./isTransparent";

export type Box = { top: number; bottom: number; left: number; right: number };

const IMAGES = "main :is(img, video, canvas, iframe)";
const ICONS = ":is(main, nav, footer) svg";

export const overlaps = (a: Box, b: Box, clearance = 0) =>
  a.left < b.right + clearance &&
  a.right > b.left - clearance &&
  a.top < b.bottom + clearance &&
  a.bottom > b.top - clearance;

export type Point = { x: number; y: number };
export type Leader = { from: Point; to: Point };

const OFFSETS = Array.from({ length: 25 * 25 }, (_, index) => ({
  x: ((index % 25) - 12) * 4,
  y: (Math.floor(index / 25) - 12) * 4,
})).toSorted((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
/** how far a label can end up from where it wanted to be. */
export const REACH = 48 * Math.SQRT2;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/** points along a leader, as boxes other labels can avoid. */
export function traceLeader({ from, to }: Leader): Box[] {
  const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 3);
  return Array.from({ length: Math.max(steps - 1, 0) }, (_, index) => {
    const progress = (index + 1) / steps;
    const x = from.x + (to.x - from.x) * progress;
    const y = from.y + (to.y - from.y) * progress;
    return { left: x - 0.5, right: x + 0.5, top: y - 0.5, bottom: y + 0.5 };
  });
}

/** The closest free spot to `home`. Once a label is too far to read as part of
 * its `anchor`, a leader ties the two together. */
export function findSpot(
  home: Box,
  anchor: Point,
  obstacles: Box[],
  width: number,
): { label: Box; leader: Leader | null; distance: number } | null {
  for (const { x, y } of OFFSETS) {
    const label = {
      left: home.left + x,
      right: home.right + x,
      top: home.top + y,
      bottom: home.bottom + y,
    };
    if (label.left < 0 || label.right > width || label.top < 0) continue;
    if (obstacles.some((box) => overlaps(label, box, 1))) continue;

    const distance = Math.hypot(x, y);
    if (distance <= 6) return { label, leader: null, distance };
    const to = {
      x: clamp(anchor.x, label.left - 1, label.right + 1),
      y: clamp(anchor.y, label.top - 1, label.bottom + 1),
    };
    const leader = { from: anchor, to };
    const isCrossed = traceLeader(leader).some((point) =>
      obstacles.some((box) => overlaps(point, box)),
    );
    if (!isCrossed) return { label, leader, distance };
  }
  return null;
}

const context = () => document.createElement("canvas").getContext("2d");
let canvas: ReturnType<typeof context> | undefined;
const cache = new Map<string, TextMetrics>();
// metrics taken before a webfont arrives are the fallback font's.
if (typeof document !== "undefined")
  document.fonts?.addEventListener("loadingdone", () => cache.clear());

export function measureText(style: CSSStyleDeclaration, text: string) {
  const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const key = `${font}|${text}`;
  const cached = cache.get(key);
  if (cached) return cached;
  canvas ??= context();
  if (!canvas) return undefined;
  canvas.font = font;
  const metrics = canvas.measureText(text);
  cache.set(key, metrics);
  return metrics;
}

/** the ink of all visible text. line boxes would claim the empty space between
 * lines, which is where most labels go. */
function collectInk(): Box[] {
  const boxes: Box[] = [];
  const range = document.createRange();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode;
    const parent = text.parentElement;
    if (!parent || !text.textContent?.trim()) continue;
    if (parent.closest("[data-annotations], [data-feedback-toolbar]")) continue;
    if (!parent.checkVisibility({ opacityProperty: true })) continue;
    const style = getComputedStyle(parent);
    if (Number(style.opacity) < 0.1 || isTransparent(style.color)) continue;

    const isSideways = style.writingMode !== "horizontal-tb";
    // underlines hang about as low as descenders.
    const underline = parent.closest("a") ? 4 : 0;
    const measureInk = (part: string) =>
      measureText(
        style,
        style.textTransform === "uppercase" ? part.toUpperCase() : part,
      );
    const add = (part: string, start: number) => {
      const ink = measureInk(part);
      range.setStart(text, start);
      range.setEnd(text, start + part.length);
      for (const { top, bottom, left, right } of range.getClientRects()) {
        const baseline = top + (ink?.fontBoundingBoxAscent ?? 0);
        boxes.push(
          isSideways || !ink
            ? { top, bottom, left, right }
            : {
                top: baseline - ink.actualBoundingBoxAscent,
                bottom:
                  baseline + Math.max(ink.actualBoundingBoxDescent, underline),
                left,
                right,
              },
        );
      }
    };

    for (const { 0: word, index } of text.textContent.matchAll(/\S+/g)) {
      // one descender shouldn't claim the space under the whole word.
      const hangs = (measureInk(word)?.actualBoundingBoxDescent ?? 0) > 1;
      if (isSideways || !hangs) {
        add(word, index);
        continue;
      }
      let start = index;
      for (const character of word) {
        add(character, start);
        start += character.length;
      }
    }
  }
  return boxes;
}

/** images that none of `subjects` sit on. an image under the thing being
 * annotated is its background, like a hero's. */
export const withoutBackdrops = (images: Box[], subjects: Box[]) =>
  images.filter(
    (image) => !subjects.some((subject) => overlaps(subject, image, -2)),
  );

/** What labels have to stay clear of, relative to `layer`. Layers drawn before
 * it count too, so two overlays can be on at once. */
export function collectObstacles(layer: HTMLElement) {
  const origin = layer.getBoundingClientRect();
  const toLayer = ({ top, bottom, left, right }: Box): Box => ({
    top: top - origin.top,
    bottom: bottom - origin.top,
    left: left - origin.left,
    right: right - origin.left,
  });
  const boxes = (selector: string) =>
    [...document.querySelectorAll(selector)].filter((element) =>
      element.checkVisibility({ opacityProperty: true }),
    );

  const earlierMarks = boxes("[data-mark]").filter((mark) => {
    const other = mark.closest("[data-annotations]");
    return (
      other !== null &&
      other !== layer &&
      (other.compareDocumentPosition(layer) &
        Node.DOCUMENT_POSITION_FOLLOWING) !==
        0
    );
  });

  return {
    text: collectInk().map(toLayer),
    marks: earlierMarks.map((mark) => toLayer(mark.getBoundingClientRect())),
    icons: boxes(ICONS).map((icon) => toLayer(icon.getBoundingClientRect())),
    images: boxes(IMAGES).map((image) =>
      toLayer(image.getBoundingClientRect()),
    ),
  };
}
