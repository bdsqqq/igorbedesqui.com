import type { CSSProperties } from "react";

export type MediaSize = { w: number; h: number };

/** read by snap-media, on the element itself or a figcaption inside it.
 *  --media-max keeps the frame from outgrowing an image shown at its own size. */
export function mediaRatio({ w, h }: MediaSize) {
  const style: CSSProperties & {
    "--media-ratio": number;
    "--media-max": string;
  } = {
    "--media-ratio": w / h,
    "--media-max": `${w}px`,
  };
  return style;
}
