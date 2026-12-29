import { useEffect, useRef, useState } from "react";

/** a layer makes room for the ones before it, so it only follows those. both
 * following each other would never settle. */
const isIgnored = ({ target }: MutationRecord, layer: HTMLElement) => {
  const element = target instanceof Element ? target : target.parentElement;
  // the grain moves several times a second without moving anything else.
  if (element?.closest("[data-annotations-ignore]")) return true;
  const other = element?.closest("[data-annotations]");
  if (!other) return false;
  return !(
    other.compareDocumentPosition(layer) & Node.DOCUMENT_POSITION_FOLLOWING
  );
};

/** Keeps drawings in step with the page while they are visible. `measure` gets
 * the layer they are drawn in and must be a stable reference. */
export function useAnnotations<T>(measure: (layer: HTMLElement) => T[]) {
  const [visible, setVisible] = useState(false);
  const [annotations, setAnnotations] = useState<T[]>([]);
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!visible || !layer) return;

    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setAnnotations(measure(layer)));
    };

    update();
    const resize = new ResizeObserver(update);
    resize.observe(document.body);
    // the whole document, so stylesheets swapped in by hmr count too.
    const mutation = new MutationObserver((records) => {
      if (!records.every((record) => isIgnored(record, layer))) update();
    });
    mutation.observe(document.documentElement, {
      attributeFilter: ["class", "style", "hidden"],
      characterData: true,
      childList: true,
      subtree: true,
    });
    const listeners = new AbortController();
    const options = {
      capture: true,
      passive: true,
      signal: listeners.signal,
    };
    // only sticky and fixed things move against the page, so catching up once
    // the scroll settles is enough, and keeps long pages smooth.
    let settle = 0;
    const updateAfterScroll = () => {
      window.clearTimeout(settle);
      settle = window.setTimeout(update, 120);
    };
    window.addEventListener("scroll", updateAfterScroll, options);
    document.addEventListener("transitionend", update, options);
    document.addEventListener("animationend", update, options);
    document.fonts.addEventListener("loadingdone", update, options);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settle);
      resize.disconnect();
      mutation.disconnect();
      listeners.abort();
    };
  }, [visible, measure]);

  return {
    annotations: visible ? annotations : [],
    layerRef,
    toggle: () => setVisible((value) => !value),
    visible,
  };
}
