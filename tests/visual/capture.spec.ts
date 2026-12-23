import { expect, type Page } from "@playwright/test";
import { difference, type Region, test, widgetScreenshot } from "./fixtures.ts";

/**
 * Each section of page.html, and how much of its screenshot may differ from
 * the browser's own, in percent of its pixels. Safari rounds the position of
 * a few things to half a pixel differently in an SVG image, so some of its
 * edges differ; Linux draws other fonts, so there's room for that too.
 */
const CASES: Record<string, { chrome: number; safari: number }> = {
  text: { chrome: 0.5, safari: 1 },
  shadows: { chrome: 1, safari: 2.2 },
  filters: { chrome: 0.3, safari: 0.6 },
  shapes: { chrome: 0.8, safari: 0.8 },
  images: { chrome: 0.2, safari: 0.5 },
  media: { chrome: 0.3, safari: 1 },
  "styled-controls": { chrome: 0.3, safari: 4 },
  "native-controls": { chrome: 0.3, safari: 3 },
  scrolled: { chrome: 0.2, safari: 2 },
};

/** Where a section is in the viewport, in whole pixels like a dragged rectangle. */
async function regionOf(page: Page, name: string): Promise<Region> {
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

for (const [name, limits] of Object.entries(CASES)) {
  test(name, async ({ cases: page }, info) => {
    const region = await regionOf(page, name);
    const expected = await page.screenshot({ clip: region });
    const actual = await widgetScreenshot(page, region);
    const percent = (await difference(info, actual, expected)) * 100;
    info.annotations.push({
      type: "difference",
      description: `${percent.toFixed(2)}%`,
    });
    expect(percent).toBeLessThan(
      limits[info.project.name as keyof typeof limits],
    );
  });
}

test("part of a page, scrolled both ways", async ({ cases: page }, info) => {
  await page.evaluate(() => {
    document.body.style.width = "1600px";
    scrollTo(60, 250);
  });
  const region = { x: 33, y: 41, width: 300, height: 220 };
  const expected = await page.screenshot({ clip: region });
  const actual = await widgetScreenshot(page, region);
  expect(await difference(info, actual, expected)).toBeLessThan(0.022);
});

test("leaves the widget out", async ({ cases: page }, info) => {
  const region = await regionOf(page, "images");
  const expected = await page.screenshot({ clip: region });
  await page.evaluate(() => {
    document.getElementById("widget")!.hidden = false;
  });
  const covered = await page.screenshot({ clip: region });
  expect(await difference(info, covered, expected)).toBeGreaterThan(0.9);
  const actual = await widgetScreenshot(page, region);
  expect(await difference(info, actual, expected)).toBeLessThan(0.005);
});

test("asks the image proxy only for what the page can't read", async ({
  cases: page,
  server,
}) => {
  server.proxied.length = 0;
  await widgetScreenshot(page, await regionOf(page, "images"));
  const paths = server.proxied.map((url) => new URL(url).pathname);
  expect([...new Set(paths)].sort()).toEqual([
    "/plain/background.png",
    "/plain/photo.png",
  ]);
});

test("leaves the page as it was", async ({ cases: page }) => {
  const html = () =>
    page.evaluate(() => {
      const copy = document.documentElement.cloneNode(true) as Element;
      // a hidden frame snapdom keeps for its next screenshot
      for (const own of copy.querySelectorAll("[data-snapdom-internal]"))
        own.remove();
      return copy.outerHTML;
    });
  const before = await html();
  await widgetScreenshot(page, await regionOf(page, "native-controls"));
  expect(await html()).toBe(before);
});
