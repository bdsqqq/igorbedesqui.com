import assert from "node:assert/strict";
import test from "node:test";
import { createImageLoad, defaultOgText, generateOgUrl } from "./-model.ts";

function imageFixture() {
  let src: string | undefined;
  return {
    onload: null as (() => void) | null,
    onerror: null as (() => void) | null,
    /** Fire the handler the code under test installed; a missing one fails the test. */
    fire(event: "onload" | "onerror") {
      const handler = this[event];
      assert.equal(typeof handler, "function", `${event} was not installed`);
      handler?.();
    },
    set src(value: string | undefined) {
      assert.equal(typeof this.onload, "function");
      assert.equal(typeof this.onerror, "function");
      src = value;
    },
    get src() {
      return src;
    },
  };
}

test("default URL encoding, multiline input and empty supplied text remain compatible", () => {
  assert.equal(
    generateOgUrl(defaultOgText),
    "/api/og?text=hello%2C%20*world*%2Fnthis%20is%20a%20new%20line",
  );
  assert.equal(generateOgUrl(""), "/api/og?text=");
  assert.equal(generateOgUrl("a\nb"), "/api/og?text=a%2Fnb");
});

test("a rejected URL can retry; simultaneous loads own distinct image handlers", async () => {
  const first = imageFixture();
  const rejected = createImageLoad(
    "/same.png",
    () => first as unknown as HTMLImageElement,
  );
  first.fire("onerror");
  const failure = await rejected.promise;
  assert.equal(failure.status, "error");
  assert.match(failure.error.message, /Unable to load preview/);
  rejected.dispose();
  assert.equal(first.onload, null);
  const second = imageFixture();
  const retry = createImageLoad(
    "/same.png",
    () => second as unknown as HTMLImageElement,
  );
  const third = imageFixture();
  const parallel = createImageLoad(
    "/same.png",
    () => third as unknown as HTMLImageElement,
  );
  second.fire("onload");
  third.fire("onload");
  assert.deepEqual(await retry.promise, { status: "ready", src: "/same.png" });
  assert.deepEqual(await parallel.promise, {
    status: "ready",
    src: "/same.png",
  });
  retry.dispose();
  parallel.dispose();
  assert.equal(second.onerror, null);
  assert.equal(third.onload, null);
});
