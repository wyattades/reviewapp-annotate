import type { SnapdomPlugin } from "@zumer/snapdom";

/**
 * `result.to("sharp")`: a canvas like `toCanvas()`'s, for Safari.
 *
 * Safari draws the shadows in an SVG image at the wrong size unless it draws
 * the image 1:1, so for a page with any shadow snapdom draws 1:1 and enlarges
 * that, which blurs everything on a 2x screen. Here the page is drawn sharp
 * without its shadows, and they're added from the 1:1 drawing: what they
 * change there is the difference between drawing it with and without them.
 */
export const sharpShadows: SnapdomPlugin = {
  name: "sharp-shadows",
  defineExports: ({ exports }) => ({
    sharp: async (_context, options) => {
      const draw = (
        dpr: number,
        editSvg: (svg: string) => string,
      ): Promise<HTMLCanvasElement> =>
        exports!.canvas!({ ...options, dpr, editSvg });
      const dpr: number = options.dpr;

      let shadows = false;
      const filterScale = (await scalesFilters()) ? 1 : dpr;
      const sharp = await draw(dpr, (svg) =>
        editStyles(svg, (css) =>
          scaleFilters(
            replaceShadows(css, "none", () => (shadows = true)),
            filterScale,
          ),
        ),
      );
      if (!shadows) return sharp;

      const { width, height } = sharp;
      const ctx = sharp.getContext("2d")!;
      const image = ctx.getImageData(0, 0, width, height);
      /** the 1:1 drawing's pixels, enlarged to the sharp one's size */
      const pixels = async (edit: (css: string) => string) => {
        const small = await draw(1, (svg) => editStyles(svg, edit));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d")!;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(small, 0, 0, width, height);
        return ctx.getImageData(0, 0, width, height).data;
      };
      const shaded = await pixels((css) => css);
      // not "none": Safari smooths text without a shadow differently
      const plain = await pixels((css) =>
        replaceShadows(css, "0 0 transparent"),
      );
      // clamps to 0–255
      for (let i = 0; i < image.data.length; i++) {
        image.data[i] = image.data[i]! + shaded[i]! - plain[i]!;
      }
      ctx.putImageData(image, 0, 0);
      return sharp;
    },
  }),
};

/** `edit` over the CSS of the svg: its style elements and attributes. */
export function editStyles(svg: string, edit: (css: string) => string) {
  return svg
    .replace(
      /(<style[^>]*>)([\s\S]*?)(<\/style>)/gi,
      (_, open: string, css: string, close: string) => open + edit(css) + close,
    )
    .replace(
      /(\sstyle=")([^"]*)"/gi,
      // a line break in an attribute is written `&#10;`, and snapdom, taking
      // its `;` for the end of a declaration, breaks the svg
      (_, open: string, css: string) =>
        `${open}${edit(css.replace(/&#(?:9|10|13|x9|xA|xD);/gi, " "))}"`,
    );
}

/** `css` with every shadow made `shadow`; calls `onShadow` for each. */
export function replaceShadows(
  css: string,
  shadow: string,
  onShadow?: () => void,
) {
  return css.replace(
    /((?:box|text)-shadow\s*:)([^;}]*)/gi,
    (all, property: string, value: string) => {
      if (/^\s*none\b/i.test(value)) return all;
      onShadow?.();
      return property + shadow;
    },
  );
}

/** `css` with the lengths in its `blur()` and `drop-shadow()` filters times `scale`. */
export function scaleFilters(css: string, scale: number) {
  if (scale === 1) return css;
  return css.replace(
    /\b(?:blur|drop-shadow)\((?:[^()]|\([^()]*\))*\)/gi,
    (filter) =>
      filter.replace(
        /(?<![\w#.])(-?(?:\d*\.)?\d+)(px|r?em)\b/gi,
        (_, length: string, unit: string) => Number(length) * scale + unit,
      ),
  );
}

let scales: Promise<boolean> | undefined;
/**
 * Whether filters in an SVG image grow with it. They don't in Safari, but do
 * in the build of its engine that Playwright has: so this looks, by drawing a
 * 4px box with a shadow 8px below it at 2x.
 */
const scalesFilters = () =>
  (scales ??= (async () => {
    const image = new Image();
    image.src = `data:image/svg+xml,${encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="12"><foreignObject width="4" height="12"><div xmlns="http://www.w3.org/1999/xhtml" style="width:4px;height:4px;background:#000;filter:drop-shadow(0 8px 0 #000)"></div></foreignObject></svg>',
    )}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 8;
    canvas.height = 24;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0, 8, 24);
    return ctx.getImageData(4, 20, 1, 1).data[3]! > 128;
  })().catch(() => true));
