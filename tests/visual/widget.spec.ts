import { expect, test } from "@playwright/test";

type Box = { x: number; y: number; width: number; height: number };

/** `actual` is where `expected` is, give or take a border. */
function near(actual: Box | null, expected: Box) {
  expect(actual).not.toBeNull();
  for (const side of ["x", "y", "width", "height"] as const) {
    expect(
      Math.abs(actual![side] - expected[side]),
      `${side}: ${actual![side]}, not ${expected[side]}`,
    ).toBeLessThanOrEqual(4);
  }
}

// The widget on the playground's page, used the way anyone would: what it
// draws has to land where it was put, and its screenshot has to come along.

test.beforeEach(async ({ page }) => {
  // the widget's shadow root is closed; open it so the test can reach in
  await page.addInitScript(() => {
    const attach = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (init) {
      return attach.call(this, { ...init, mode: "open" });
    };
  });
  await page.goto("/#screenshot");
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem(
      "playground-user",
      JSON.stringify({ author: "Ada", authorId: "ada" }),
    );
  });
  await page.goto("about:blank");
  await page.goto("/#screenshot");
  await page.locator(".seg.round.main .count").waitFor();
});

test("comments on a dragged region", async ({ page }) => {
  const button = page.locator("#plan-team .btn");
  await button.scrollIntoViewIfNeeded();
  const target = (await button.boundingBox())!;
  const drag = {
    x: Math.round(target.x) - 6,
    y: Math.round(target.y) - 6,
    width: Math.round(target.width) + 12,
    height: Math.round(target.height) + 12,
  };

  await page.locator(".seg.round.main").click();
  await page.mouse.move(drag.x, drag.y);
  await page.mouse.down();
  await page.mouse.move(drag.x + drag.width, drag.y + drag.height, {
    steps: 5,
  });
  const region = page.locator(".region");
  await region.waitFor();
  near(await region.boundingBox(), drag);
  await page.mouse.up();
  near(await region.boundingBox(), drag);

  // beside the region, and all of it on the screen
  const composer = page.locator(".composer");
  await expect(composer).toBeInViewport({ ratio: 1 });
  await composer.locator("textarea").fill("Shorter?");
  await composer.locator(".attachment").waitFor();
  await composer.locator(".primary").click();

  const pin = page.locator('.pin[aria-label^="Thread by Ada"]').last();
  await pin.waitFor();
  const at = (await pin.boundingBox())!;
  const middle = { x: at.x + at.width / 2, y: at.y + at.height / 2 };
  expect(middle.x).toBeGreaterThan(drag.x - 40);
  expect(middle.x).toBeLessThan(drag.x + drag.width + 40);
  expect(middle.y).toBeGreaterThan(drag.y - 40);
  expect(middle.y).toBeLessThan(drag.y + drag.height + 40);

  // the screenshot that was sent: the region, at the screen's 2x
  await page.waitForFunction(() => localStorage.getItem("playground-threads"));
  const size = await page.evaluate(async () => {
    const threads = JSON.parse(localStorage.getItem("playground-threads")!);
    const image = new Image();
    image.src = threads.at(-1).imageUrls[0];
    await image.decode();
    return { width: image.width, height: image.height };
  });
  expect(size).toEqual({ width: drag.width * 2, height: drag.height * 2 });
});

test("opens, resolves and reopens a thread", async ({ page }) => {
  const whole = { ratio: 1 };
  const pin = page.locator('.pin[aria-label^="Thread by Grace"]');
  const thread = page.locator(".thread");

  await pin.hover();
  await expect(page.locator(".preview")).toBeInViewport(whole);
  await pin.click();
  await expect(thread).toBeInViewport(whole);
  // lined up with its pin, unless the edge of the screen is in the way
  const at = (await pin.boundingBox())!;
  const card = (await thread.boundingBox())!;
  expect(card.x).toBeLessThanOrEqual(at.x + 4);
  expect(card.x + card.width).toBeGreaterThan(at.x);

  await thread.getByTitle("Resolve").click();
  await page.keyboard.press("Escape");
  await expect(pin).toHaveCount(0);

  // resolved: it's only in the list
  await page.locator(".seg.round.main").click();
  await page.locator(".seg.round.side").click();
  await expect(page.locator(".panel")).toBeInViewport(whole);
  await page
    .locator(".panel .item.resolved", { hasText: "Grace" })
    .first()
    .click();
  await expect(thread).toBeInViewport(whole);
  await thread.getByTitle("Reopen").click();
  await page.keyboard.press("Escape");
  await expect(pin).toBeVisible();
});
