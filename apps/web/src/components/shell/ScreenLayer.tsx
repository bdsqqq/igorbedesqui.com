import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/styling";

/**
 * ```md
 * with ios 26, apple made all of our browsers a bit more immervise,
 * by letting content render behind the url, and status bars in safari.
 *
 * ┌────────────────┐ ┐
 * ├time──notch─wifi┤ │
 * │                │ │ content can fill
 * │                │ │ ALL of this, including
 * ├──┌─http//───┐──┤ │ behind the url and status bar
 * └──└──────────┘──┘ ┘
 *
 * i dig it a lot, but they made the annoying decision to CLIP the
 * viewport we can use just outside of these newly visible areas,
 * so our beautiful "fullscreen" overlays are now NOT fullscreen.
 *
 * ┌────────────────┐
 * ├time──notch─wifi┤ ┐ our viewport is
 * │                │ │ limited to this tho.
 * │                │ │ anything outside
 * ├──┌─http//───┐──┤ ┘ gets clipped.
 * └──└──────────┘──┘
 *
 * after ripping my hair out, and dumpster diving through people's
 * repos, I found that there isn't a way to FORCE a non-body element
 * to render behind the url and status bar. (as of 2026-03-17)
 *
 * so the unforunate best solution is to gaslight safari into rendering
 * solid backdrops behind those areas for us.
 *
 * shoutouts
 * to @andesco for https://github.com/andesco/safari-color-tinting?tab=readme-ov-file#safari-26-position-fixed-or-body
 * and to @pcraig3 for https://github.com/pcraig3/ghog-day/commit/e73de0df3ef592f3cee68a4c8732938988294d24
 *
 *
 * as of 2026-03-17, the gaslighting needs a `fixed` element,
 * at least `4px`(for top) or `5px`(for bottom) tall,
 * with a `background color`, and `z-index` HIGHER than everything else
 * ```
 *
 * update, 2026-12-28: there is a way. only `fixed` and `sticky` get clipped,
 * things that scroll with the document don't. so on ios this is an `absolute`
 * layer that a scroll timeline keeps in place. the solid backdrops had to go,
 * safari paints over everything down there when it finds one.
 */
export function ScreenLayer({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const riderRef = useRef<HTMLDivElement>(null);

  /**
   * when the page's height changes, safari keeps painting the ride with the
   * old distance, while reporting the right position. restarting it helps,
   * but blinks if done on every frame of the url bar resizing, so wait.
   */
  useEffect(() => {
    const rider = riderRef.current;
    if (!rider || !CSS.supports("-webkit-touch-callout", "none")) return;

    let settled: ReturnType<typeof setTimeout> | undefined;
    const observer = new ResizeObserver(() => {
      clearTimeout(settled);
      settled = setTimeout(() => {
        rider.style.animationName = "none";
        void rider.offsetHeight;
        rider.style.animationName = "";
      }, 200);
    });
    observer.observe(rider);
    return () => {
      clearTimeout(settled);
      observer.disconnect();
    };
  }, []);

  return (
    <div className={cn("screen-layer", className)}>
      <div ref={riderRef} className="screen-layer-rider">
        <div className="screen-layer-viewport">{children}</div>
      </div>
    </div>
  );
}
