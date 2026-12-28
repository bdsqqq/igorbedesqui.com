import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";

/** The few devtools protocol commands used here.
 * https://chromedevtools.github.io/devtools-protocol */
type Commands = {
  "Target.createBrowserContext": [object, { browserContextId: string }];
  "Target.closeTarget": [{ targetId: string }, object];
  "Target.createTarget": [
    { url: string; browserContextId: string; newWindow: boolean },
    { targetId: string },
  ];
  "Target.attachToTarget": [
    { targetId: string; flatten: true },
    { sessionId: string },
  ];
  "Page.enable": [object, object];
  "Runtime.enable": [object, object];
  "Network.enable": [object, object];
  "Emulation.setFocusEmulationEnabled": [{ enabled: boolean }, object];
  "Emulation.setDeviceMetricsOverride": [
    {
      width: number;
      height: number;
      deviceScaleFactor: number;
      mobile: boolean;
    },
    object,
  ];
  "Emulation.setEmulatedMedia": [
    { features: { name: string; value: string }[] },
    object,
  ];
  "Page.navigate": [{ url: string }, { errorText?: string }];
  "Page.captureScreenshot": [
    {
      format: "webp";
      quality: number;
      captureBeyondViewport: boolean;
      optimizeForSpeed: boolean;
      clip: {
        x: number;
        y: number;
        width: number;
        height: number;
        scale: number;
      };
    },
    { data: string },
  ];
  "Runtime.evaluate": [
    { expression: string; awaitPromise: boolean; returnByValue: boolean },
    { result: { value?: unknown }; exceptionDetails?: ExceptionDetails },
  ];
};
type ExceptionDetails = { text: string; exception?: { description?: string } };
type Events = {
  "Page.loadEventFired": object;
  "Network.responseReceived": { type: string; response: { status: number } };
  "Runtime.exceptionThrown": { exceptionDetails: ExceptionDetails };
};
type Message = {
  id?: number;
  sessionId?: string;
  method?: string;
  params?: unknown;
  result?: unknown;
  error?: { message: string };
};

const LOAD_TIMEOUT = 45_000;

const describe = ({ exception, text }: ExceptionDetails) =>
  exception?.description?.split("\n")[0] ?? text;

const MAC_APPS = [
  "Helium",
  "Google Chrome",
  "Chromium",
  "Brave Browser",
  "Microsoft Edge",
];
const COMMANDS = ["google-chrome", "chromium", "chromium-browser"];

export function findBrowser(): string | undefined {
  return [
    ...MAC_APPS.map(
      (name) => `/Applications/${name}.app/Contents/MacOS/${name}`,
    ),
    ...(process.env.PATH ?? "")
      .split(delimiter)
      .flatMap((folder) => COMMANDS.map((command) => join(folder, command))),
  ].find((path) => existsSync(path));
}

export type Page = Awaited<ReturnType<Browser["open"]>>;
export type Browser = Awaited<ReturnType<typeof launch>>;

/** Starts a separate headless browser with an empty profile. */
export async function launch(executable: string) {
  const profile = mkdtempSync(join(tmpdir(), "contact-sheet-profile-"));
  const child = spawn(
    executable,
    [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-extensions",
      "--disable-background-timer-throttling",
      "--disable-backgrounding-occluded-windows",
      "--disable-renderer-backgrounding",
      "--force-color-profile=srgb",
      "--hide-scrollbars",
      "--mute-audio",
      // or macos asks for the keychain password.
      "--use-mock-keychain",
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  // also runs when the script fails or is interrupted.
  const stop = () => {
    child.kill("SIGKILL");
    rmSync(profile, {
      recursive: true,
      force: true,
      maxRetries: 10,
      retryDelay: 50,
    });
  };
  process.once("exit", stop);
  for (const signal of ["SIGINT", "SIGTERM"] as const)
    process.once(signal, () => process.exit(1));

  const address = await new Promise<string>((done, reject) => {
    let log = "";
    child.once("error", reject);
    child.once("exit", () => reject(new Error(`browser quit\n${log}`)));
    child.stderr.on("data", (chunk: Buffer) => {
      log += chunk.toString();
      const found = /DevTools listening on (ws:\S+)/.exec(log)?.[1];
      if (found) done(found);
    });
  });
  const socket = new WebSocket(address);
  await new Promise((done, reject) => {
    socket.addEventListener("open", done, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });

  let lastId = 0;
  const waiting = new Map<
    number,
    { done: (result: unknown) => void; reject: (error: Error) => void }
  >();
  const listeners = new Set<(message: Message) => void>();
  socket.addEventListener("message", ({ data }: MessageEvent<string>) => {
    const message = JSON.parse(data) as Message;
    if (message.id === undefined) {
      for (const listener of listeners) listener(message);
      return;
    }
    const call = waiting.get(message.id);
    waiting.delete(message.id);
    if (message.error) call?.reject(new Error(message.error.message));
    else call?.done(message.result);
  });
  socket.addEventListener("close", () => {
    for (const { reject } of waiting.values())
      reject(new Error("the browser closed"));
    waiting.clear();
  });

  const send = <Name extends keyof Commands>(
    method: Name,
    params: Commands[Name][0],
    sessionId?: string,
  ) =>
    new Promise<Commands[Name][1]>((done, reject) => {
      const id = (lastId += 1);
      waiting.set(id, {
        done: (result) => done(result as Commands[Name][1]),
        reject,
      });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });

  // shared, so pages reuse each other's downloads.
  const context = await send("Target.createBrowserContext", {});

  const open = async ({
    width = 1280,
    height = 900,
    scale = 1,
    scheme = "dark",
  }: {
    width?: number;
    height?: number;
    scale?: number;
    scheme?: "dark" | "light";
  } = {}) => {
    const { targetId } = await send("Target.createTarget", {
      url: "about:blank",
      // a tab behind another one stops drawing.
      newWindow: true,
      ...context,
    });
    const { sessionId } = await send("Target.attachToTarget", {
      targetId,
      flatten: true,
    });
    const call = <Name extends keyof Commands>(
      method: Name,
      params: Commands[Name][0],
    ) => send(method, params, sessionId);

    const owned = new Set<(message: Message) => void>();
    const on = <Name extends keyof Events>(
      method: Name,
      run: (params: Events[Name]) => void,
    ) => {
      const listener = (message: Message) => {
        if (message.sessionId === sessionId && message.method === method)
          run(message.params as Events[Name]);
      };
      listeners.add(listener);
      owned.add(listener);
      return () => {
        listeners.delete(listener);
        owned.delete(listener);
      };
    };

    await call("Page.enable", {});
    await call("Runtime.enable", {});
    await call("Network.enable", {});
    await call("Emulation.setFocusEmulationEnabled", { enabled: true });
    await call("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: scale,
      mobile: false,
    });
    await call("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-color-scheme", value: scheme }],
    });

    /** `run` is sent as source, so it can't use anything outside itself. */
    const evaluate = async <Result, Input = undefined>(
      run: (input: Input) => Result | Promise<Result>,
      input?: Input,
    ): Promise<Result> => {
      const { result, exceptionDetails } = await call("Runtime.evaluate", {
        expression: `(${run.toString()})(${JSON.stringify(input)})`,
        awaitPromise: true,
        returnByValue: true,
      });
      if (exceptionDetails) throw new Error(describe(exceptionDetails));
      return result.value as Result;
    };

    return {
      evaluate,
      onError: (run: (message: string) => void) =>
        on("Runtime.exceptionThrown", ({ exceptionDetails }) =>
          run(describe(exceptionDetails)),
        ),
      /** Resolves to the http status once the page has loaded. */
      goto: async (url: string): Promise<number> => {
        let status = 0;
        let timer: NodeJS.Timeout | undefined;
        const offs = [
          on("Network.responseReceived", ({ type, response }) => {
            // the first one is the page, later ones are its iframes.
            if (type === "Document") status ||= response.status;
          }),
        ];
        const loaded = new Promise<void>((done, reject) => {
          offs.push(on("Page.loadEventFired", () => done()));
          timer = setTimeout(
            () => reject(new Error(`${url} took too long`)),
            LOAD_TIMEOUT,
          );
        });
        // navigating can fail first, and this still has to be handled then.
        loaded.catch(() => {});
        try {
          const { errorText } = await call("Page.navigate", { url });
          if (errorText) throw new Error(`${errorText} at ${url}`);
          await loaded;
          return status;
        } finally {
          clearTimeout(timer);
          for (const off of offs) off();
        }
      },
      /** The whole page, not only the part in view, drawn `width` pixels wide. */
      screenshot: async (width: number, quality: number) => {
        const size = await evaluate(() => ({
          width: document.documentElement.scrollWidth,
          height: document.documentElement.scrollHeight,
          density: devicePixelRatio,
        }));
        const scale = Math.min(
          1,
          width / (size.width * size.density),
          // webp stops at 16383px, and the longest pages pass it.
          16000 / (size.height * size.density),
        );
        const { data } = await call("Page.captureScreenshot", {
          format: "webp",
          quality,
          captureBeyondViewport: true,
          optimizeForSpeed: true,
          clip: { x: 0, y: 0, width: size.width, height: size.height, scale },
        });
        return Buffer.from(data, "base64");
      },
      close: async () => {
        for (const listener of owned) listeners.delete(listener);
        await send("Target.closeTarget", { targetId });
      },
    };
  };

  const close = () => {
    process.off("exit", stop);
    stop();
  };

  return { open, close };
}
