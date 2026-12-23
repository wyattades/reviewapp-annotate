import { test as base, type Page, type TestInfo } from "@playwright/test";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import type { captures } from "./entry.ts";
import { serve, TOKEN } from "./server.ts";

export const test = base.extend<
  { cases: Page },
  { server: Awaited<ReturnType<typeof serve>> }
>({
  server: [
    async ({}, use) => {
      const server = await serve();
      await use(server);
      server.close();
    },
    { scope: "worker" },
  ],
  /** page.html, signed in, with everything on it loaded */
  cases: async ({ page, server }, use) => {
    await page.addInitScript(
      (token) => localStorage.setItem("reviewapp-annotate-token", token),
      TOKEN,
    );
    await page.goto(server.url);
    await page.evaluate(async () => {
      await document.fonts.ready;
      const video = document.querySelector("video")!;
      if (video.readyState < 2) {
        await new Promise((done) =>
          video.addEventListener("loadeddata", done, { once: true }),
        );
      }
      video.currentTime = 0.1;
      await new Promise((done) =>
        video.addEventListener("seeked", done, { once: true }),
      );
    });
    await use(page);
  },
});

export type Region = { x: number; y: number; width: number; height: number };

/** Where a section of page.html is in the viewport, in whole pixels like a dragged rectangle. */
export async function regionOf(page: Page, name: string): Promise<Region> {
  const section = page.locator(`[data-case="${name}"]`);
  await section.scrollIntoViewIfNeeded();
  const box = (await section.boundingBox())!;
  return {
    x: Math.round(box.x),
    y: Math.round(box.y),
    width: Math.round(box.width),
    height: Math.round(box.height),
  };
}

/** The widget's screenshot of `region` (viewport pixels), or another library's, as a PNG. */
export async function widgetScreenshot(
  page: Page,
  region: Region,
  library: keyof typeof captures = "widget",
) {
  const url = await page.evaluate(
    async ({ x, y, width, height, library }) => {
      const all = (window as unknown as { captures: typeof captures }).captures;
      const jpeg = await all[library](x, y, width, height);
      if (!jpeg) return null;
      const image = new Image();
      image.src = jpeg;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      canvas.getContext("2d")!.drawImage(image, 0, 0);
      return canvas.toDataURL();
    },
    { ...region, library },
  );
  if (!url) throw new Error("The widget couldn't take the screenshot");
  return Buffer.from(url.split(",")[1]!, "base64");
}

/** How much of `actual` looks different from `expected`, from 0 to 1. Attaches both, and the difference, to the test. */
export async function difference(
  info: TestInfo,
  actual: Buffer,
  expected: Buffer,
  name = "widget",
) {
  const a = PNG.sync.read(actual);
  const b = PNG.sync.read(expected);
  const diff = new PNG({ width: b.width, height: b.height });
  const same = a.width === b.width && a.height === b.height;
  const ratio = same
    ? pixelmatch(a.data, b.data, diff.data, b.width, b.height, {
        threshold: 0.1,
        // count antialiasing: a blurry screenshot is only wrong at the edges
        includeAA: true,
      }) /
      (b.width * b.height)
    : 1;
  for (const [title, body] of [
    [name, actual],
    ["browser", expected],
    [`${name} difference`, PNG.sync.write(diff)],
  ] as const) {
    await info.attach(title, { body, contentType: "image/png" });
  }
  return ratio;
}
