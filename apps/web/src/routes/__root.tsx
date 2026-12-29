/// <reference types="vite/client" />
import {
  HeadContent,
  Scripts,
  createRootRoute,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import * as React from "react";
import css from "./-main.css?url";

import { AgentationBridge } from "../components/agentation/AgentationBridge";
import { Grain } from "../components/shell/Grain";
import { Fade } from "../components/shell/Vignette";
import { HistoryTracker } from "../providers/breadcrumbs";
import { ScreenLayer } from "../components/shell/ScreenLayer";
import { PortalStoreProvider } from "./library/portals/-portal";
import { Toolbox } from "../../components/toolbox";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content:
          "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover",
      },
      { title: "Igor Bedesqui" },
      {
        name: "description",
        content:
          "Crafting web experiences with care. Exploring design, UX, and interactivity.",
      },
    ],
    links: [
      {
        rel: "apple-touch-icon",
        sizes: "180x180",
        href: "/favicon/apple-touch-icon.png",
      },
      {
        rel: "icon",
        type: "image/png",
        sizes: "32x32",
        href: "/favicon/favicon-32x32.png",
      },
      {
        rel: "icon",
        type: "image/png",
        sizes: "16x16",
        href: "/favicon/favicon-16x16.png",
      },
      { rel: "manifest", href: "/favicon/site.webmanifest" },
      {
        rel: "mask-icon",
        href: "/favicon/safari-pinned-tab.svg",
        color: "#0A0A0A",
      },
    ],
    scripts: [
      {
        src: "https://analytics.qui.gg/script.js",
        defer: true,
        "data-website-id": "a0b7ea4d-eb6c-4e04-8450-00228ac796fb",
      },
    ],
  }),
  errorComponent: RootError,
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className="bg-canvas min-h-lvh overflow-auto antialiased scroll-smooth"
    >
      <head>
        <link rel="preload" href={css} as="style" />
        <link rel="stylesheet" href={css} />
        <HeadContent />
        {/* --color-canvas, spelled out because meta tags can't read variables.
            not in head() because the router keeps one meta per name. */}
        <meta
          name="theme-color"
          media="(prefers-color-scheme: dark)"
          content="#0a0a0a"
        />
        <meta
          name="theme-color"
          media="(prefers-color-scheme: light)"
          content="#fff"
        />
      </head>
      <body className="ak-layer ak-layer-canvas ink-base font-serif leading-normal relative">
        <PortalStoreProvider>
          <HistoryTracker />
          <ScreenLayer className="z-vignette">
            <div className="bg-canvas absolute bottom-full h-(--screen-bleed) w-full" />
            <Fade
              to="top"
              className="top-0 h-1/6 backdrop-filter backdrop-blur-sm"
            />
            <Fade
              to="bottom"
              className="-bottom-(--screen-bleed) h-[calc(100%/6+var(--screen-bleed))] backdrop-filter backdrop-blur-sm"
            />
            <div className="bg-canvas absolute top-[calc(100%+var(--screen-bleed))] h-(--screen-bleed) w-full" />
          </ScreenLayer>
          <Grain />

          {children}
          <Toolbox />

          <div
            className="pointer-events-none absolute top-0 z-40 h-full w-full opacity-[2%] blur-[100px] saturate-150 filter"
            style={{
              backgroundImage:
                "radial-gradient(at 27% 37%,#3a8bfd 0,transparent 0),radial-gradient(at 97% 21%,#72fe7d 0,transparent 50%),radial-gradient(at 52% 99%,#fd3a4e 0,transparent 50%),radial-gradient(at 10% 29%,#855afc 0,transparent 50%),radial-gradient(at 97% 96%,#e4c795 0,transparent 50%),radial-gradient(at 33% 50%,#8ca8e8 0,transparent 50%),radial-gradient(at 79% 53%,#eea5ba 0,transparent 50%)",
            }}
          />
        </PortalStoreProvider>
        <Scripts />
        {process.env.NODE_ENV === "development" && <AgentationBridge />}
      </body>
    </html>
  );
}

export function RootError({ error }: ErrorComponentProps) {
  React.useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-lvh items-center justify-center p-8">
      <div className="ak-frame ak-frame-card/card max-w-md text-center">
        <h1 className="text-2xl font-bold">Something went wrong</h1>
        <p className="ink-muted mt-2">
          {error instanceof Error ? error.message : String(error)}
          <br />
          How did you get here...?
        </p>
      </div>
    </div>
  );
}
