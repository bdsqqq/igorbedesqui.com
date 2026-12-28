"use client";

import { useEffect, useRef, useState } from "react";
import { RowSpacingIcon } from "@radix-ui/react-icons";
import { ToolboxItem } from "@/components/toolbox";
import { cn } from "@/lib/styling";
import { Button } from "~/routes/library/button/-button";

type Box = { top: number; bottom: number; left: number; right: number };
type Item = Box & { isTitle: boolean };
type Gap = Box & { size: number; isLoose: boolean };

const MEDIA = "img, video, canvas, iframe, pre";
const TITLE = "h2, h3, h4, h5, h6";
/** past this, two things are just far apart, not spaced. */
const MAX_GAP = 240;

const isTransparent = (color: string) =>
  color === "rgba(0, 0, 0, 0)" || color.endsWith("/ 0)");

function createFontMeasurer() {
  const context = document.createElement("canvas").getContext("2d");
  const cache = new Map<string, { ascent: number; capHeight: number }>();

  return (style: CSSStyleDeclaration) => {
    const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const cached = cache.get(font);
    if (cached) return cached;
    if (!context) return { ascent: 0, capHeight: 0 };

    context.font = font;
    const metrics = context.measureText("H");
    const measured = {
      ascent: metrics.fontBoundingBoxAscent,
      capHeight: metrics.actualBoundingBoxAscent,
    };
    cache.set(font, measured);
    return measured;
  };
}

/** text counts from cap height to baseline, since line boxes hide the space
 * people actually see. everything else counts from its edges. */
function collectItems(root: Element): Item[] {
  const measureFont = createFontMeasurer();
  const items = new Map<Element, Item>();

  for (const media of root.querySelectorAll(MEDIA)) {
    if (media.parentElement?.closest(MEDIA) || !media.checkVisibility())
      continue;
    const { top, bottom, left, right } = media.getBoundingClientRect();
    if (bottom > top) {
      items.set(media, { top, bottom, left, right, isTitle: false });
    }
  }

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walker.nextNode()) {
    const text = walker.currentNode;
    const parent = text.parentElement;
    if (!parent || !text.textContent?.trim() || parent.closest(MEDIA)) continue;
    if (!parent.checkVisibility({ opacityProperty: true })) continue;

    const style = getComputedStyle(parent);
    // sideways section labels and the ghost numerals behind them.
    if (style.writingMode !== "horizontal-tb" || Number(style.opacity) < 0.1)
      continue;
    if (isTransparent(style.color)) continue;

    let block = parent;
    while (
      block !== root &&
      block.parentElement &&
      /^(inline|contents)/.test(getComputedStyle(block).display)
    ) {
      block = block.parentElement;
    }

    const control = parent.closest<HTMLElement>("a, button");
    const isFilled =
      control !== null &&
      !isTransparent(getComputedStyle(control).backgroundColor);
    if (isFilled) block = control;

    const box = block.getBoundingClientRect();
    // visually hidden text.
    if (box.width <= 1 || box.height <= 1) continue;

    const item = items.get(block) ?? {
      top: Infinity,
      bottom: -Infinity,
      left: box.left,
      right: box.right,
      isTitle: block.closest(TITLE) !== null,
    };

    if (isFilled) {
      item.top = box.top;
      item.bottom = box.bottom;
    } else {
      const { ascent, capHeight } = measureFont(style);
      range.selectNodeContents(text);
      for (const line of range.getClientRects()) {
        const baseline = line.top + ascent;
        item.top = Math.min(item.top, baseline - capHeight);
        item.bottom = Math.max(item.bottom, baseline);
      }
    }
    items.set(block, item);
  }

  return [...items.values()].filter((item) => item.bottom > item.top);
}

const sharesColumn = (a: Box, b: Box) =>
  Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1;

function measureGaps(items: Item[], origin: DOMRect): Gap[] {
  const pairs = items.flatMap((below) => {
    const column = items.filter(
      (item) => item !== below && sharesColumn(item, below),
    );
    // text laid over an image has no gap above it.
    if (
      column.some((item) => item.top < below.top && item.bottom > below.top + 1)
    )
      return [];

    const above = column
      .filter((item) => item.bottom <= below.top + 1)
      .reduce<Item | undefined>(
        (nearest, item) =>
          !nearest || item.bottom > nearest.bottom ? item : nearest,
        undefined,
      );
    if (!above) return [];
    const size = below.top - above.bottom;
    return size < 1 || size > MAX_GAP ? [] : [{ above, below, size }];
  });

  return pairs.map(({ above, below, size }) => {
    const before = pairs.find((pair) => pair.below === above);
    return {
      top: above.bottom - origin.top,
      bottom: below.top - origin.top,
      left: Math.max(above.left, below.left) - origin.left,
      right: Math.min(above.right, below.right) - origin.left,
      size,
      isLoose: above.isTitle && before !== undefined && size > before.size - 1,
    };
  });
}

/** Hatches the space between things and labels it in px. Red means a title sits
 * no closer to its own text than to what came before it. */
export const SpacingOverlay = () => {
  const [visible, setVisible] = useState(false);
  const [gaps, setGaps] = useState<Gap[]>([]);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const overlay = overlayRef.current;
    const main = overlay?.parentElement?.querySelector("main");
    if (!visible || !overlay || !main) return;

    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setGaps(
          measureGaps(collectItems(main), overlay.getBoundingClientRect()),
        );
      });
    };

    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(main);
    const mutation = new MutationObserver(measure);
    mutation.observe(main, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    // sticky sidebars move against the page.
    window.addEventListener("scroll", measure, { passive: true });
    document.fonts.addEventListener("loadingdone", measure);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      mutation.disconnect();
      window.removeEventListener("scroll", measure);
      document.fonts.removeEventListener("loadingdone", measure);
    };
  }, [visible]);

  return (
    <>
      <ToolboxItem name="spacing-overlay">
        <Button
          aria-pressed={visible}
          aria-label="toggle spacing overlay"
          className="ak-frame-join-item"
          onClick={() => setVisible((value) => !value)}
          icon={<RowSpacingIcon />}
        />
      </ToolboxItem>
      <div
        ref={overlayRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-50"
      >
        {visible &&
          gaps.map((gap) => (
            <div
              key={`${gap.left}:${gap.top}:${gap.right}`}
              className="absolute grid place-items-center border-y border-current"
              style={{
                top: gap.top,
                left: gap.left,
                width: gap.right - gap.left,
                height: gap.bottom - gap.top,
                color: gap.isLoose
                  ? "var(--color-danger)"
                  : "color-mix(in oklab, var(--ak-text) 35%, transparent)",
                backgroundImage:
                  "repeating-linear-gradient(-45deg, currentColor 0 1px, transparent 1px 6px)",
              }}
            >
              <span
                className={cn(
                  "bg-canvas px-1 font-mono text-[10px] leading-none",
                  !gap.isLoose && "ink-strong",
                )}
              >
                {Math.round(gap.size)}
              </span>
            </div>
          ))}
      </div>
    </>
  );
};
