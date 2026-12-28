import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { parseArgs } from "node:util";
import { build } from "esbuild";
import { findBrowser, launch, type Page } from "./browser.ts";

const usage = `usage: pnpm contact-sheet --after <url>
  --before   default https://igorbedesqui.com
  --routes   only these paths, comma separated. default every page
  --widths   default 1280,390
  --scheme   dark (default) or light
  --plain    leave the rulers out
  --out      output folder, default a new one in /tmp
  --browser  path to a chromium browser, when yours isn't found`;

const { values: args } = parseArgs({
  options: {
    before: { type: "string", default: "https://igorbedesqui.com" },
    after: { type: "string" },
    routes: { type: "string" },
    widths: { type: "string", default: "1280,390" },
    scheme: { type: "string", default: "dark" },
    plain: { type: "boolean", default: false },
    out: { type: "string" },
    browser: { type: "string" },
  },
});

function fail(message: string): never {
  console.error(`${message}\n\n${usage}`);
  process.exit(2);
}

type Side = "before" | "after";
type Ruler = "grid" | "spacing" | "corner";
type Mode = "off" | Ruler;
type Job = { route: string; width: number; side: Side };
type Shot = Job & {
  status: number;
  height: number;
  images: Partial<Record<Mode, string>>;
  problems: string[];
};

const sides: Side[] = ["before", "after"];
const rulers: Ruler[] = ["grid", "spacing", "corner"];
const labels: Record<Mode, string> = {
  off: "off",
  grid: "grid",
  spacing: "spacing",
  corner: "corners",
};
const shell = ".relative.min-h-screen";
const here = import.meta.dirname;
const app = resolve(here, "../../../apps/web");

const { before, after, scheme } = args;
if (!after) fail("--after is required");
if (scheme !== "dark" && scheme !== "light") fail("--scheme is dark or light");
const bases: Record<Side, string> = {
  before: before.replace(/\/$/, ""),
  after: after.replace(/\/$/, ""),
};
const widths = args.widths.split(",").map(Number);
if (!widths.every((width) => Number.isInteger(width) && width > 0))
  fail("--widths takes whole numbers");
const routes = findRoutes();
const browserPath = args.browser ?? findBrowser();
if (!browserPath)
  fail("no chromium browser found. install one, or pass --browser");

// pnpm runs this from the package folder.
const out = args.out
  ? resolve(process.env.INIT_CWD ?? ".", args.out)
  : mkdtempSync("/tmp/contact-sheet-");
mkdirSync(join(out, "full"), { recursive: true });
mkdirSync(join(out, "small"), { recursive: true });

function findRoutes(): string[] {
  if (args.routes)
    return args.routes
      .split(",")
      .map((route) => (route.startsWith("/") ? route : `/${route}`));
  const tree = join(app, "src/routeTree.gen.ts");
  // the router writes it, so a fresh checkout has none.
  if (!existsSync(tree))
    fail(
      "no route tree. run `pnpm --filter @igorbedesqui/web routes:generate`, or pass --routes",
    );
  const found = [
    ...readFileSync(tree, "utf8").matchAll(/^\s+fullPath: '([^']+)'/gm),
  ]
    .map((match) => (match[1] ?? "").replace(/(.)\/$/, "$1"))
    // paths with a parameter need a real value, and api routes aren't pages.
    .filter((route) => !route.includes("$") && !route.startsWith("/api"));
  if (!found.length) fail(`no routes in ${tree}, pass --routes`);
  return [...new Set(found)].sort();
}

/** The overlays built from the app, for pages from before they existed. */
async function buildRulers(): Promise<string | undefined> {
  if (args.plain) return;
  const shims: Record<string, string> = {
    "@/components/toolbox": join(here, "overlays/toolbox.tsx"),
    "~/routes/library/button/-button": join(here, "overlays/button.tsx"),
  };
  const outfile = join(out, "rulers.js");
  await build({
    entryPoints: [join(here, "overlays/entry.tsx")],
    bundle: true,
    format: "esm",
    jsx: "automatic",
    minify: true,
    outfile,
    nodePaths: [join(app, "node_modules")],
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [
      {
        name: "app-aliases",
        setup(build) {
          build.onResolve({ filter: /^[@~]\// }, ({ path, kind }) => {
            const shim = shims[path];
            if (shim) return { path: shim };
            const resolveDir = path.startsWith("@") ? app : join(app, "src");
            return build.resolve(`./${path.slice(2)}`, { resolveDir, kind });
          });
        },
      },
    ],
  });
  return readFileSync(outfile, "utf8");
}

const has = (page: Page, selector: string) =>
  page.evaluate(
    (selector) => document.querySelector(selector) !== null,
    selector,
  );

const toggle = (page: Page, ruler: Ruler) =>
  page.evaluate((ruler) => {
    const button = document.querySelector<HTMLElement>(
      `[aria-label="toggle ${ruler} overlay"]`,
    );
    if (!button) throw new Error(`no ${ruler} button`);
    button.click();
  }, ruler);

const gridShows = (page: Page) =>
  page.evaluate(() => {
    const grid = document.querySelector(
      "[aria-hidden].z-35:not([data-annotations])",
    );
    return grid !== null && getComputedStyle(grid).opacity === "1";
  });

const pageHeight = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollHeight);

async function shoot(job: Job, rulerScript: string | undefined): Promise<Shot> {
  const { route, width, side } = job;
  const page = await browser.open({
    width,
    scale: width < 500 ? 2 : 1,
    scheme: scheme === "light" ? "light" : "dark",
  });
  try {
    const problems: string[] = [];
    page.onError((message) => problems.push(message.slice(0, 160)));
    const status = await page.goto(bases[side] + route);
    if (status >= 400) problems.push(`http ${status}`);
    await wait(1800);

    // scroll through once so lazy images and scroll effects are in place.
    await page.evaluate(async () => {
      for (const image of document.images) image.loading = "eager";
      for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
        scrollTo(0, y);
        await new Promise((done) => setTimeout(done, 60));
      }
      scrollTo(0, 0);
    });
    await wait(1200);

    // a full-page shot draws fixed layers once, in the middle of the page.
    await page.evaluate(() => {
      for (const element of document.querySelectorAll<HTMLElement>("body *")) {
        if (getComputedStyle(element).position === "fixed") {
          element.style.setProperty("visibility", "hidden", "important");
        }
      }
    });
    const broken = await page.evaluate(
      () =>
        [...document.images].filter(
          (image) => image.currentSrc && !image.naturalWidth,
        ).length,
    );
    if (broken) problems.push(`${broken} images didn't load`);

    const hasRulers =
      rulerScript !== undefined && status < 400 && (await has(page, shell));
    if (
      hasRulers &&
      !(await has(page, '[aria-label="toggle spacing overlay"]'))
    ) {
      await page.evaluate(
        ({ css, js }) => {
          const style = document.createElement("style");
          style.textContent = css;
          const script = document.createElement("script");
          script.type = "module";
          script.textContent = js;
          document.head.append(style, script);
        },
        {
          css: readFileSync(join(here, "overlays/overlays.css"), "utf8"),
          js: rulerScript,
        },
      );
      await wait(300);
    }

    const height = await pageHeight(page);
    const images: Shot["images"] = {};
    const snap = async (mode: Mode) => {
      const name = `${route.replaceAll("/", "_")}-${width}-${side}-${mode}`;
      writeFileSync(
        join(out, "full", `${name}.jpg`),
        await page.screenshot(88),
      );
      images[mode] = name;
    };
    await snap("off");
    for (const ruler of hasRulers ? rulers : []) {
      await toggle(page, ruler);
      await wait(700);
      // the grid shows on every page. the others can have nothing to measure.
      if (ruler === "grid" && !(await gridShows(page)))
        problems.push("the grid didn't show");
      if ((await pageHeight(page)) !== height)
        problems.push(`${ruler} rulers moved the page`);
      await snap(ruler);
      await toggle(page, ruler);
      await wait(300);
    }
    return { ...job, status, height, images, problems };
  } finally {
    await page.close();
  }
}

async function pool<T>(
  items: T[],
  size: number,
  work: (item: T) => Promise<void>,
) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: size }, async () => {
      for (let item = queue.shift(); item !== undefined; item = queue.shift())
        await work(item);
    }),
  );
}

/** Shrinks the shots until the page fits html_render's 25 MiB limit once inlined. */
async function shrink(shots: Shot[]): Promise<number> {
  const names = shots.flatMap((shot) =>
    Object.values(shot.images).map((name) => ({
      name,
      width: shot.width < 500 ? 440 : 900,
    })),
  );
  const pages = await Promise.all(
    Array.from({ length: 5 }, () => browser.open()),
  );
  let size = 0;
  for (const [quality, scale] of [
    [0.4, 1],
    [0.26, 1],
    [0.16, 1],
    [0.16, 0.75],
    [0.1, 0.6],
  ] as const) {
    size = 0;
    const queue = [...names];
    await Promise.all(
      pages.map(async (page) => {
        for (let item = queue.shift(); item; item = queue.shift()) {
          const full = readFileSync(join(out, "full", `${item.name}.jpg`));
          const small = await page.evaluate(toWebp, {
            jpeg: full.toString("base64"),
            width: Math.round(item.width * scale),
            quality,
          });
          const data = Buffer.from(small, "base64");
          writeFileSync(join(out, "small", `${item.name}.webp`), data);
          size += data.length;
        }
      }),
    );
    // inlining as base64 adds a third.
    if ((size * 4) / 3 < 23 * 1024 * 1024) return size;
  }
  console.warn(
    "! too big for html_render even at the lowest quality. use fewer --routes or --widths",
  );
  return size;
}

/** Runs in the browser, which can already resize and encode images. */
async function toWebp(shot: { jpeg: string; width: number; quality: number }) {
  const image = new Image();
  image.src = `data:image/jpeg;base64,${shot.jpeg}`;
  await image.decode();
  // webp stops at 16383px, and the longest pages pass it.
  const scale = Math.min(
    1,
    shot.width / image.naturalWidth,
    16000 / image.naturalHeight,
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no canvas");
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const url = canvas.toDataURL("image/webp", shot.quality);
  if (!url.startsWith("data:image/webp")) throw new Error("webp failed");
  return url.slice(url.indexOf(",") + 1);
}

const escape = (text: string) =>
  text.replace(
    /[&<>"]/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char] ?? char,
  );

function renderPage(shots: Shot[]): string {
  const find = (route: string, width: number, side: Side) =>
    shots.find(
      (shot) =>
        shot.route === route && shot.width === width && shot.side === side,
    );
  const modes: Mode[] = shots.some((shot) => shot.images.grid)
    ? ["off", ...rulers]
    : ["off"];
  const sideBySide = modes.length === 1;

  const thumb = (shot: Shot, mode: Mode) => {
    const name = shot.images[mode];
    if (!name) return "";
    const title = `${shot.route} ${shot.side}, ${labels[mode]}`;
    return `<button class="t" data-m="${mode}" aria-expanded="false" aria-label="${escape(title)}: open full page"><img loading="lazy" data-k="${shot.side}" alt="${escape(title)}" src="${escape(join(out, "small", `${name}.webp`))}"></button>`;
  };

  const section = (route: string, width: number) => {
    const pair = sides.map((side) => find(route, width, side));
    const heights = pair.map((shot) =>
      !shot
        ? "failed"
        : shot.status >= 400
          ? `http ${shot.status}`
          : `${shot.height}`,
    );
    const note =
      heights[0] === heights[1]
        ? `${heights[0]}px tall`
        : `${heights.join(" → ")}px tall`;
    const cells = pair
      .map((shot, index) => {
        const side = sides[index] ?? "before";
        if (!shot) return `<div class="k">${side}: couldn't be captured</div>`;
        const missing =
          modes.length > 1 && !shot.images.grid
            ? '<div class="n">no rulers on this page</div>'
            : "";
        const images =
          modes.map((mode) => thumb(shot, mode)).join("") + missing;
        return sideBySide
          ? `<div><div class="k">${side}</div>${images}</div>`
          : `<div class="k">${side}</div>${images}`;
      })
      .join("");
    const legend = sideBySide
      ? ""
      : modes.map((mode) => `<div class="h">${labels[mode]}</div>`).join("");
    return `<section><h2>${escape(route)}<small>${note}</small></h2><div class="g">${cells}${legend}</div><div class="big" hidden></div></section>`;
  };

  const tabs = widths
    .map(
      (width, index) =>
        `<button data-w="${width}" aria-pressed="${index === 0}">${width}px</button>`,
    )
    .join("");
  const views = widths
    .map(
      (width, index) =>
        `<div data-v="${width}" class="${width < 500 ? "p" : ""}"${index ? " hidden" : ""}>${routes.map((route) => section(route, width)).join("")}</div>`,
    )
    .join("");

  return `<!doctype html><html><head><meta charset="utf-8"><title>contact sheet</title><style>
body{margin:0}button{font:inherit;color:inherit;cursor:pointer}
.bar{display:flex;gap:4px;margin-bottom:16px}.bar button{font-size:13px;padding:6px 12px;border:1px solid var(--border);border-radius:var(--radius);background:none}.bar button[aria-pressed=true]{background:var(--foreground);color:var(--background)}
section{padding:14px 0;border-top:1px solid var(--border)}h2{font:600 14px var(--font-mono);margin:0 0 8px;overflow-wrap:anywhere}h2 small{font-weight:400;color:var(--muted-foreground);margin-left:8px}
.g{display:grid;grid-template-columns:repeat(${sideBySide ? 2 : modes.length},minmax(0,1fr));gap:6px}.h,.k{font-size:11px;color:var(--muted-foreground)}${sideBySide ? "" : ".k{grid-column:1/-1;margin-top:4px}"}
.t{padding:0;border:1px solid var(--border);border-radius:4px;overflow:hidden;background:none;display:block;width:100%}.t[aria-expanded=true]{outline:2px solid var(--ring)}
.t img{display:block;width:100%;aspect-ratio:1280/900;object-fit:cover;object-position:top}.p .t img{aspect-ratio:1/1.1}
.n{grid-column:span ${Math.max(1, modes.length - 1)};font-size:12px;color:var(--muted-foreground);align-self:center}
.big{margin-top:10px;max-height:900px;overflow:auto;border:1px solid var(--border);border-radius:4px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;align-items:start}.big img{width:100%;display:block}.big b{position:sticky;top:0;z-index:1;background:var(--background);font-size:11px;font-weight:400;padding:4px 6px;display:block}
[hidden]{display:none!important}</style></head><body><div class="bar">${tabs}</div>${views}<script>
const tabs=document.querySelectorAll("[data-w]");
tabs.forEach(tab=>tab.onclick=()=>{tabs.forEach(other=>other.setAttribute("aria-pressed",other===tab));document.querySelectorAll("[data-v]").forEach(view=>view.hidden=view.dataset.v!==tab.dataset.w)});
document.querySelectorAll(".t").forEach(thumb=>thumb.onclick=()=>{
const section=thumb.closest("section"),big=section.querySelector(".big"),wasOpen=thumb.getAttribute("aria-expanded")==="true";
section.querySelectorAll(".t").forEach(other=>other.setAttribute("aria-expanded","false"));big.replaceChildren();big.hidden=wasOpen;if(wasOpen)return;
for(const side of ["before","after"]){const image=section.querySelector('[data-m="'+thumb.dataset.m+'"] [data-k='+side+']')??section.querySelector("[data-k="+side+"]");if(!image)continue;
const column=document.createElement("div"),title=document.createElement("b"),copy=new Image();title.textContent=side;copy.src=image.src;copy.alt=image.alt;column.append(title,copy);big.append(column);image.closest(".t").setAttribute("aria-expanded","true")}
big.scrollTop=0});
</script></body></html>`;
}

const rulerScript = await buildRulers();
const browser = await launch(browserPath).catch((error: unknown) =>
  fail(`${browserPath} didn't start: ${String(error)}`),
);
const jobs = routes.flatMap((route) =>
  widths.flatMap((width) => sides.map((side) => ({ route, width, side }))),
);
const shots: Shot[] = [];
const failures: string[] = [];
await pool(jobs, 5, async (job) => {
  const attempt = () => shoot(job, rulerScript);
  try {
    // dev servers reload while they compile a route for the first time.
    shots.push(await attempt().catch(attempt));
  } catch (error) {
    failures.push(
      `${job.route} ${job.width} ${job.side}: ${String(error).split("\n")[0]}`,
    );
  }
});
if (!shots.length) {
  browser.close();
  console.error(failures.join("\n"));
  process.exit(1);
}

const size = await shrink(shots);
browser.close();
const sheet = join(out, "sheet.html");
writeFileSync(sheet, renderPage(shots));

console.log(
  `${sheet}\n${routes.length} routes, ${shots.length}/${jobs.length} pages captured, ${(size / 1e6).toFixed(1)} MB`,
);
for (const shot of shots) {
  for (const problem of new Set(shot.problems))
    console.log(`! ${shot.route} ${shot.width} ${shot.side}: ${problem}`);
}
for (const failure of failures) console.log(`! failed ${failure}`);
if (failures.length) process.exitCode = 1;
