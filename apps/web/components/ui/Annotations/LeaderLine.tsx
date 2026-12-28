import type { Leader } from "./obstacles";

/** Ties a label to what it measures when there was no room next to it. */
export function LeaderLine({ from, to }: Leader) {
  return (
    <svg
      width={1}
      height={1}
      className="absolute left-0 top-0 overflow-visible"
      stroke="currentColor"
      strokeWidth={0.5}
    >
      <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
      <circle cx={from.x} cy={from.y} r={1} fill="currentColor" />
    </svg>
  );
}
