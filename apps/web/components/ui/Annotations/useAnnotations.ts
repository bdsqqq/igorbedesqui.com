import { useEffect, useRef, useState } from "react";

const isOwnMutation = ({ target }: MutationRecord) => {
  const element = target instanceof Element ? target : target.parentElement;
  return element?.closest("[data-annotations]") != null;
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
      if (!records.every(isOwnMutation)) update();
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
    // sticky and fixed things move against the page.
    window.addEventListener("scroll", update, options);
    document.addEventListener("transitionend", update, options);
    document.addEventListener("animationend", update, options);
    document.fonts.addEventListener("loadingdone", update, options);

    return () => {
      cancelAnimationFrame(frame);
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
