// Built like the widget, and loaded by page.html as if it were: gives the
// tests the widget's own screenshot function, and html2canvas-pro's (which the
// widget used before) to compare it with.
import html2canvas, { createDefaultValidator } from "html2canvas-pro";
import { captureRegion } from "../../src/widget/capture";

const host = document.getElementById("widget")!;

export const captures = {
  widget: (x: number, y: number, w: number, h: number) =>
    captureRegion({ x, y, w, h }, host),

  /** at the widget's size and JPEG quality, and with an image proxy too */
  html2canvas: async (x: number, y: number, w: number, h: number) => {
    const canvas = await html2canvas(document.documentElement, {
      x: scrollX + x,
      y: scrollY + y,
      width: w,
      height: h,
      scale: Math.min(devicePixelRatio, 2),
      // it only uses the proxy without this
      useCORS: false,
      proxy: `${location.origin}/open-proxy`,
      validator: createDefaultValidator({ allowLocalhostProxy: true }),
      logging: false,
      ignoreElements: (element) => element === host,
    });
    return canvas.toDataURL("image/jpeg", 0.85);
  },
};

Object.assign(window, { captures });
