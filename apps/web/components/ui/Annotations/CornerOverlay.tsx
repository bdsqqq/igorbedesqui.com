"use client";

import { Fragment } from "react";
import { CornersIcon } from "@radix-ui/react-icons";
import { AnnotationLayer } from "./AnnotationLayer";
import { LeaderLine } from "./LeaderLine";
import { isTransparent } from "./isTransparent";
import {
  type Box,
  collectObstacles,
  findSpot,
  type Leader,
  measureText,
  overlaps,
  REACH,
  traceLeader,
  withoutBackdrops,
} from "./obstacles";
import { useAnnotations } from "./useAnnotations";

type Corner = {
  x: number;
  y: number;
  /** 1 when the box extends right or down from this corner, -1 otherwise. */
  directionX: 1 | -1;
  directionY: 1 | -1;
  radiusX: number;
  radiusY: number;
  /** corners of one box with the same radius share a label. */
  group: string;
};
type LabeledCorner = Corner & { label: Box | null; leader: Leader | null };

const MEDIA = "img, video, canvas, iframe";
const IGNORED = "[data-annotations], [data-feedback-toolbar]";

/** a radius on something with no fill, edge or clipping can't be seen. */
function showsCorners(element: Element, style: CSSStyleDeclaration) {
  return (
    element.matches(MEDIA) ||
    !isTransparent(style.backgroundColor) ||
    style.backgroundImage !== "none" ||
    style.boxShadow !== "none" ||
    style.overflow !== "visible" ||
    (Number.parseFloat(style.borderTopWidth) > 0 &&
      !isTransparent(style.borderTopColor))
  );
}

function parseRadius(value: string, box: DOMRect) {
  const [x = "0", y = x] = value.split(" ");
  const resolve = (part: string, length: number) =>
    part.endsWith("%")
      ? (Number.parseFloat(part) / 100) * length
      : Number.parseFloat(part);
  return { x: resolve(x, box.width), y: resolve(y, box.height) };
}

function measureCorners(layer: HTMLElement): Corner[] {
  const origin = layer.getBoundingClientRect();
  const seen = new Set<string>();

  return [...document.body.querySelectorAll("*")].flatMap((element, index) => {
    const style = getComputedStyle(element);
    if (/^0px( 0px)*$/.test(style.borderRadius)) return [];
    if (
      element.closest(IGNORED) ||
      !element.checkVisibility({
        opacityProperty: true,
        visibilityProperty: true,
      }) ||
      !showsCorners(element, style)
    )
      return [];

    const box = element.getBoundingClientRect();
    if (box.width <= 1 || box.height <= 1) return [];

    const topLeft = parseRadius(style.borderTopLeftRadius, box);
    const topRight = parseRadius(style.borderTopRightRadius, box);
    const bottomRight = parseRadius(style.borderBottomRightRadius, box);
    const bottomLeft = parseRadius(style.borderBottomLeftRadius, box);
    // css shrinks radii that don't fit, so a "999px" pill shows its real one.
    const scale = Math.min(
      1,
      box.width / (topLeft.x + topRight.x),
      box.width / (bottomLeft.x + bottomRight.x),
      box.height / (topLeft.y + bottomLeft.y),
      box.height / (topRight.y + bottomRight.y),
    );

    return (
      [
        [topLeft, box.left, box.top, 1, 1],
        [topRight, box.right, box.top, -1, 1],
        [bottomRight, box.right, box.bottom, -1, -1],
        [bottomLeft, box.left, box.bottom, 1, -1],
      ] as const
    ).flatMap(([radius, left, top, directionX, directionY]) => {
      const radiusX = radius.x * scale;
      const radiusY = radius.y * scale;
      if (radiusX < 1 || radiusY < 1) return [];

      const size = `${Math.round(radiusX)}:${Math.round(radiusY)}`;
      const key = `${Math.round(left)}:${Math.round(top)}:${directionX}:${directionY}:${size}`;
      // an image and the frame around it often share the same corner.
      if (seen.has(key)) return [];
      seen.add(key);

      return [
        {
          x: left - origin.left,
          y: top - origin.top,
          directionX,
          directionY,
          radiusX,
          radiusY,
          group: `${index}:${size}`,
        },
      ];
    });
  });
}

const LABEL_HEIGHT = 9;

const toMark = (corner: Corner): Box => {
  const endX = corner.x + corner.directionX * corner.radiusX;
  const endY = corner.y + corner.directionY * corner.radiusY;
  return {
    top: Math.min(corner.y, endY),
    bottom: Math.max(corner.y, endY),
    left: Math.min(corner.x, endX),
    right: Math.max(corner.x, endX),
  };
};

/** Labels one corner per matching set, whichever has room closest to it. */
function placeCorners(layer: HTMLElement): LabeledCorner[] {
  const corners = measureCorners(layer);
  const style = getComputedStyle(layer);
  const { text, icons, images, marks } = collectObstacles(layer);
  const obstacles = [...text, ...icons, ...marks, ...corners.map(toMark)];

  const findCornerSpot = (corner: Corner) => {
    const content = `${Math.round(corner.radiusX)}px`;
    const width = measureText(style, content)?.width ?? content.length * 6;
    const left = corner.directionX === 1 ? corner.x : corner.x - width;
    const top =
      corner.directionY === 1 ? corner.y - LABEL_HEIGHT - 3 : corner.y + 3;
    const home = { left, top, right: left + width, bottom: top + LABEL_HEIGHT };
    // just outside the curve, so the leader doesn't start on its own corner.
    const anchor = {
      x: corner.x - corner.directionX,
      y: corner.y - corner.directionY,
    };
    // a corner on top of an image can't leave it, but an image's own corner
    // only touches its edge.
    const outside = {
      left: anchor.x,
      right: anchor.x,
      top: anchor.y,
      bottom: anchor.y,
    };
    const nearby = [
      ...obstacles,
      ...withoutBackdrops(images, [outside]),
    ].filter((box) => overlaps(box, home, REACH + 1));
    return findSpot(home, anchor, nearby, layer.clientWidth);
  };

  return [...Map.groupBy(corners, (corner) => corner.group).values()].flatMap(
    (group) => {
      const spots = group.map(findCornerSpot);
      const distances = spots.map((spot) => spot?.distance ?? Infinity);
      const best = distances.indexOf(Math.min(...distances));
      const chosen = spots[best];
      if (chosen) {
        obstacles.push(chosen.label);
        if (chosen.leader) obstacles.push(...traceLeader(chosen.leader));
      }
      return group.map((corner, index) => ({
        ...corner,
        label: index === best ? (chosen?.label ?? null) : null,
        leader: index === best ? (chosen?.leader ?? null) : null,
      }));
    },
  );
}

/** Traces every rounded corner and draws its radius. */
export const CornerOverlay = () => {
  const { annotations, layerRef, toggle, visible } =
    useAnnotations(placeCorners);

  return (
    <AnnotationLayer
      name="corner"
      icon={<CornersIcon />}
      visible={visible}
      onToggle={toggle}
      layerRef={layerRef}
    >
      {annotations.map(
        ({ x, y, directionX, directionY, radiusX, radiusY, label, leader }) => (
          <Fragment key={`${x}:${y}:${directionX}:${directionY}:${radiusX}`}>
            {leader && <LeaderLine {...leader} />}
            <svg
              width={1}
              height={1}
              className="absolute overflow-visible"
              style={{ left: x, top: y }}
            >
              <g
                transform={`scale(${directionX} ${directionY})`}
                fill="none"
                stroke="currentColor"
              >
                <path
                  d={`M0 ${radiusY}A${radiusX} ${radiusY} 0 0 1 ${radiusX} 0`}
                />
                <path
                  d={`M-3 ${radiusY}h6M${radiusX} -3v6M${radiusX} ${radiusY}L${radiusX * (1 - Math.SQRT1_2)} ${radiusY * (1 - Math.SQRT1_2)}`}
                  strokeWidth={0.5}
                />
              </g>
              {label && (
                <text
                  data-mark="label"
                  x={label.left - x}
                  y={label.top - y + 7}
                  fill="currentColor"
                >
                  {Math.round(radiusX)}px
                </text>
              )}
            </svg>
          </Fragment>
        ),
      )}
    </AnnotationLayer>
  );
};
