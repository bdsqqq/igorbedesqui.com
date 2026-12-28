import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { Overlay } from "@/components/ui/Grid/Overlay";
import { CornerOverlay } from "@/components/ui/Annotations/CornerOverlay";
import { SpacingOverlay } from "@/components/ui/Annotations/SpacingOverlay";

// an older build can have its own grid button, which would win the lookup.
for (const old of document.querySelectorAll(
  '[aria-label="toggle grid overlay"]',
)) {
  old.setAttribute("aria-label", "old grid");
}

// the overlays look for <main> among their siblings, so they go in the shell.
const shell = document.querySelector(".relative.min-h-screen");
if (shell) {
  const host = document.createElement("div");
  document.body.append(host);
  createRoot(host).render(
    createPortal(
      <>
        <Overlay />
        <SpacingOverlay />
        <CornerOverlay />
      </>,
      shell,
    ),
  );
}
