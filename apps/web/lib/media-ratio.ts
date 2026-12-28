import type { CSSProperties } from "react";

export type MediaSize = { w: number; h: number };

/** read by snap-media, on the element itself or a figcaption inside it. */
export function mediaRatio({ w, h }: MediaSize) {
  const style: CSSProperties & { "--media-ratio": number } = {
    "--media-ratio": w / h,
  };
  return style;
}
