import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { build } from "esbuild";
import { type Browser, findBrowser, launch, type Page } from "./browser.ts";

const usage = `usage: pnpm contact-sheet --after <url>
  --before   default https://igorbedesqui.com
  --routes   only these paths, comma separated. default every page
  --widths   default 1280,402
  --scheme   dark (default) or light
  --plain    leave the rulers out
  --out      output folder, default a new one in /tmp
  --browser  path to a chromium browser, when yours isn't found`;

const { values: args } = parseArgs({
  options: {
    before: { type: "string", default: "https://igorbedesqui.com" },
    after: { type: "string" },
    routes: { type: "string" },
    widths: { type: "string", default: "1280,402" },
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
// one browser is slower. past this the gpu is the limit, and more is no faster.
const BROWSERS = 3;
const TABS = 4;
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
mkdirSync(join(out, "images"), { recursive: true });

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

/** Runs in the page. Resolves once it is hydrated, everything in it has loaded,
 * and its intro animations are over. */
async function settle(isApp: boolean): Promise<boolean> {
  const frame = () => new Promise(requestAnimationFrame);
  const isFixed = (node: Node | null): boolean => {
    for (let at = node; at instanceof Element; at = at.parentElement)
      if (getComputedStyle(at).position === "fixed") return true;
    return false;
  };

  const work = async () => {
    let lastChange = performance.now();
    // the grain never stops moving, but it's in a fixed layer.
    new MutationObserver((records) => {
      if (records.some(({ target }) => !isFixed(target)))
        lastChange = performance.now();
    }).observe(document.body, {
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    });

    const isHydrated = () => {
      const content = document.querySelector("main *, body > *");
      return (
        content !== null &&
        Object.keys(content).some((key) => key.startsWith("__reactFiber"))
      );
    };
    while (isApp && !isHydrated()) await frame();

    for (const image of document.images) image.loading = "eager";
    await Promise.all([
      document.fonts.ready,
      ...[...document.images].map((image) => image.decode().catch(() => {})),
      ...[...document.querySelectorAll("video")].map(async (video) => {
        if (!video.autoplay) return;
        while (video.readyState < 2 && !video.error) await frame();
        // the same frame every time, so two versions can be compared.
        video.pause();
        video.currentTime = 0;
        while (video.seeking) await frame();
      }),
    ]);

    // spinners never end, and scroll timelines don't run on their own.
    const isPlaying = (animation: Animation) =>
      animation.playState === "running" &&
      animation.timeline instanceof DocumentTimeline &&
      Number.isFinite(animation.effect?.getComputedTiming().endTime);
    while (
      document.getAnimations().some(isPlaying) ||
      // some images are only added once the page is running.
      [...document.images].some((image) => !image.complete) ||
      performance.now() - lastChange < 100
    )
      await frame();

    // a full-page shot draws fixed layers once, in the middle of the page.
    for (const element of document.querySelectorAll<HTMLElement>("body *"))
      if (getComputedStyle(element).position === "fixed")
        element.style.setProperty("visibility", "hidden", "important");
    return true;
  };
  return Promise.race([
    work(),
    new Promise<boolean>((done) => setTimeout(() => done(false), 10_000)),
  ]);
}

/** Runs in the page. Long enough for rulers to be measured and drawn. */
async function nextFrames() {
  for (let count = 0; count < 3; count += 1)
    await new Promise(requestAnimationFrame);
  for (const animation of document.getAnimations())
    if (Number.isFinite(animation.effect?.getComputedTiming().endTime))
      animation.finish();
  await new Promise(requestAnimationFrame);
}

async function shoot(
  browser: Browser,
  job: Job,
  rulerScript: string | undefined,
): Promise<Shot> {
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
    if (!(await page.evaluate(settle, status < 400)))
      problems.push("still changing after 10s");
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
      await page.evaluate(nextFrames);
    }

    const height = await pageHeight(page);
    const images: Shot["images"] = {};
    const snap = async (mode: Mode) => {
      const name = `${route.replaceAll("/", "_")}-${width}-${side}-${mode}`;
      const image = await page.screenshot(width < 500 ? 440 : 900, 60);
      writeFileSync(join(out, "images", `${name}.webp`), image);
      bytes[width] = (bytes[width] ?? 0) + image.length;
      images[mode] = name;
    };
    await snap("off");
    let shown: Ruler | undefined;
    for (const ruler of hasRulers ? rulers : []) {
      if (shown) await toggle(page, shown);
      await toggle(page, ruler);
      shown = ruler;
      await page.evaluate(nextFrames);
      // the grid shows on every page. the others can have nothing to measure.
      if (ruler === "grid" && !(await gridShows(page)))
        problems.push("the grid didn't show");
      if ((await pageHeight(page)) !== height)
        problems.push(`${ruler} rulers moved the page`);
      await snap(ruler);
    }
    return { ...job, status, height, images, problems };
  } finally {
    await page.close();
  }
}

const escape = (text: string) =>
  text.replace(
    /[&<>"]/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char] ?? char,
  );

function renderPage(shots: Shot[], widths: number[]): string {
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
    return `<button class="t" data-m="${mode}" aria-expanded="false" aria-label="${escape(title)}: open full page"><img loading="lazy" data-k="${shot.side}" alt="${escape(title)}" src="${escape(join(out, "images", `${name}.webp`))}"></button>`;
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

const bytes: Record<number, number> = {};
const [rulerScript, ...browsers] = await Promise.all([
  buildRulers(),
  ...Array.from({ length: BROWSERS }, () => launch(browserPath)),
]).catch((error: unknown) => fail(String(error)));
const jobs = routes.flatMap((route) =>
  widths.flatMap((width) => sides.map((side) => ({ route, width, side }))),
);
const queue = [...jobs];
const shots: Shot[] = [];
const failures: string[] = [];
const work = async (browser: Browser) => {
  for (let job = queue.shift(); job; job = queue.shift()) {
    const attempt = () => shoot(browser, job, rulerScript);
    try {
      // dev servers reload while they compile a route for the first time.
      shots.push(await attempt().catch(attempt));
    } catch (error) {
      failures.push(
        `${job.route} ${job.width} ${job.side}: ${String(error).split("\n")[0]}`,
      );
    }
  }
};
await Promise.all(
  browsers.flatMap((browser) =>
    Array.from({ length: TABS }, () => work(browser)),
  ),
);
for (const browser of browsers) browser.close();
if (!shots.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}

// they finish in any order.
const place = (shot: Shot) =>
  jobs.findIndex(
    ({ route, width, side }) =>
      route === shot.route && width === shot.width && side === shot.side,
  );
shots.sort((a, b) => place(a) - place(b));

// html_render takes 25 MiB, and inlining the images as base64 adds a third.
const isTooBig = (some: number[]) =>
  some.reduce((sum, width) => sum + (bytes[width] ?? 0), 0) * (4 / 3) >
  24 * 1024 * 1024;
const sheets = isTooBig(widths) ? widths.map((width) => [width]) : [widths];
for (const some of sheets) {
  const name =
    sheets.length > 1 ? `sheet-${some.join("-")}.html` : "sheet.html";
  writeFileSync(join(out, name), renderPage(shots, some));
  console.log(join(out, name));
  if (isTooBig(some))
    console.log("! too big for html_render. use fewer --routes");
}

console.log(
  `${routes.length} routes, ${shots.length}/${jobs.length} pages captured`,
);
for (const shot of shots) {
  for (const problem of new Set(shot.problems))
    console.log(`! ${shot.route} ${shot.width} ${shot.side}: ${problem}`);
}
for (const failure of failures) console.log(`! failed ${failure}`);
if (failures.length) process.exitCode = 1;
