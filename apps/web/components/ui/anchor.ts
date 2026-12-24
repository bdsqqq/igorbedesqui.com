/**
 * `scale` leaves layout alone but not getBoundingClientRect, so a popup would
 * follow its anchor's press effect. Assumes the default, centered transform-origin.
 */
export function getUnscaledAnchorRect(anchor: HTMLElement | null) {
  if (!anchor) return null;
  const { x, y, width, height } = anchor.getBoundingClientRect();
  // computed as "none", "0.95" or "0.95 1"; "none" and 0 have nothing to undo.
  const [first, second] = getComputedStyle(anchor).scale.split(" ");
  const scaleX = Number.parseFloat(first ?? "") || 1;
  const scaleY = Number.parseFloat(second ?? "") || scaleX;
  const fullWidth = width / scaleX;
  const fullHeight = height / scaleY;
  return {
    x: x - (fullWidth - width) / 2,
    y: y - (fullHeight - height) / 2,
    width: fullWidth,
    height: fullHeight,
  };
}
