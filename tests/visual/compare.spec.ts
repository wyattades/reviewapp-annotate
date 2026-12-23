import { expect } from "@playwright/test";
import { difference, regionOf, test, widgetScreenshot } from "./fixtures.ts";

/**
 * The widget's screenshots (snapdom) beside html2canvas-pro's: how much of
 * each differs from the browser's own, case by case. Prints a table; the
 * images are in the HTML report.
 */
test("closer than html2canvas-pro", async ({ cases: page }, info) => {
  const names = await page
    .locator("[data-case]")
    .evaluateAll((all) => all.map((el) => (el as HTMLElement).dataset.case!));
  const libraries = ["widget", "html2canvas"] as const;
  const rows: Record<string, Record<(typeof libraries)[number], number>> = {};

  for (const name of names) {
    const region = await regionOf(page, name);
    const expected = await page.screenshot({ clip: region });
    const row = { widget: 0, html2canvas: 0 };
    for (const library of libraries) {
      const actual = await widgetScreenshot(page, region, library);
      const ratio = await difference(
        info,
        actual,
        expected,
        `${name}, ${library}`,
      );
      row[library] = Number((ratio * 100).toFixed(2));
    }
    rows[name] = row;
  }

  const average = (library: (typeof libraries)[number]) =>
    Number(
      (
        Object.values(rows).reduce((sum, row) => sum + row[library], 0) /
        names.length
      ).toFixed(2),
    );
  rows.average = {
    widget: average("widget"),
    html2canvas: average("html2canvas"),
  };
  console.log(`${info.project.name}: % of pixels that differ`);
  console.table(rows);
  expect(rows.average.widget).toBeLessThan(rows.average.html2canvas);
});
