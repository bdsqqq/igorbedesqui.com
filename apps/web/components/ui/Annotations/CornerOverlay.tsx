"use client";

import { CornersIcon } from "@radix-ui/react-icons";
import { AnnotationLayer } from "./AnnotationLayer";
import { isTransparent } from "./isTransparent";
import { useAnnotations } from "./useAnnotations";

type Corner = {
  x: number;
  y: number;
  /** 1 when the box extends right or down from this corner, -1 otherwise. */
  directionX: 1 | -1;
  directionY: 1 | -1;
  radiusX: number;
  radiusY: number;
  isLabeled: boolean;
};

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

  return [...document.body.querySelectorAll("*")].flatMap((element) => {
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

    const labels = new Set<string>();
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

      const isLabeled = !labels.has(size);
      labels.add(size);
      return [
        {
          x: left - origin.left,
          y: top - origin.top,
          directionX,
          directionY,
          radiusX,
          radiusY,
          isLabeled,
        },
      ];
    });
  });
}

/** Traces every rounded corner and draws its radius. Corners that match an
 * earlier one on the same box go unlabeled. */
export const CornerOverlay = () => {
  const { annotations, layerRef, toggle, visible } =
    useAnnotations(measureCorners);

  return (
    <AnnotationLayer
      name="corner"
      icon={<CornersIcon />}
      visible={visible}
      onToggle={toggle}
      layerRef={layerRef}
    >
      {annotations.map(
        ({ x, y, directionX, directionY, radiusX, radiusY, isLabeled }) => (
          <svg
            key={`${x}:${y}:${directionX}:${directionY}:${radiusX}`}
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
            {isLabeled && (
              <text
                y={directionY === 1 ? -5 : 13}
                textAnchor={directionX === 1 ? "start" : "end"}
                fill="currentColor"
              >
                {Math.round(radiusX)}px
              </text>
            )}
          </svg>
        ),
      )}
    </AnnotationLayer>
  );
};
