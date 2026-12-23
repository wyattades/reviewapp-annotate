// Built like the widget, and loaded by page.html as if it were: gives the
// tests the widget's own screenshot function.
import { captureRegion } from "../../src/widget/capture";

const host = document.getElementById("widget")!;
Object.assign(window, {
  capture: (x: number, y: number, w: number, h: number) =>
    captureRegion({ x, y, w, h }, host),
});
