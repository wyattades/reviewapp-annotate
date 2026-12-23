import type { SnapdomPlugin } from "@zumer/snapdom";
import { isSafari } from "./safari";

// Safari draws the form controls in an SVG image in an old style: grey
// checkboxes, square text fields. These draw the ones a page hasn't styled the
// way Safari does on the page.

const BLUE = "#007aff";

const svgUrl = (size: string, body: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${size}">${body}</svg>`,
  )}")`;

const accent = (style: CSSStyleDeclaration) =>
  style.accentColor && style.accentColor !== "auto" ? style.accentColor : BLUE;

/** snapdom's copy of an element, as it's made (see `scripts/snapdom-patch.ts`). */
export function styleControl(copy: Element, source: Element) {
  if (!isSafari || !/^(input|select|button|textarea)$/.test(source.localName))
    return;
  const look = lookOf(source as HTMLInputElement);
  if (!look) return;
  // over the page's computed styles, which snapdom adds next
  for (const [property, value] of Object.entries({
    "-webkit-appearance": "none",
    appearance: "none",
    ...look,
  })) {
    (copy as HTMLElement).style.setProperty(property, value, "important");
  }
}

/** How Safari draws a control; null if the page styles it, so it's drawn right as it is. */
function lookOf(source: HTMLInputElement): Record<string, string> | null {
  const style = getComputedStyle(source);
  if (style.appearance === "none") return null;
  const disabled = source.matches(":disabled");
  const border = `${style.borderTopWidth} ${style.borderTopStyle} ${style.borderTopColor}`;
  const white = style.backgroundColor === "rgb(255, 255, 255)";
  /** the border made `width` wide, with the padding taking up the rest */
  const box = (width: number) =>
    Object.fromEntries(
      ["top", "right", "bottom", "left"].map((side) => [
        `padding-${side}`,
        `${
          parseFloat(style.getPropertyValue(`padding-${side}`)) +
          parseFloat(style.getPropertyValue(`border-${side}-width`)) -
          width
        }px`,
      ]),
    );

  if (source.type === "checkbox" || source.type === "radio") {
    const radio = source.type === "radio";
    const face = radio
      ? (inset: number) => `<circle cx="12" cy="12" r="${12 - inset}"`
      : (inset: number) =>
          `<rect x="${inset}" y="${inset}" width="${24 - inset * 2}" height="${24 - inset * 2}" rx="${7 - inset}"`;
    // snapdom draws an indeterminate one itself
    const on = `${face(0)} fill="${accent(style)}"/>${
      radio
        ? '<circle cx="12" cy="12" r="4" fill="#fff"/>'
        : '<path d="M6.5 13l4 4.5 7-10.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
    }`;
    const off = `${face(1.25)} fill="#fff" stroke="#808080" stroke-width="2.5"/>`;
    return {
      background: `${svgUrl("0 0 24 24", source.checked ? on : off)} center / contain no-repeat`,
      border: "0",
      ...(disabled && { opacity: "0.5" }),
    };
  }
  // the rest are the page's own once it gives them a border or a background,
  // so only the browser's defaults are redrawn
  if (
    source.localName === "textarea"
      ? white && border === "1px solid rgb(0, 0, 0)"
      : source.localName === "input" &&
        white &&
        border === "2px inset rgb(128, 128, 128)"
  ) {
    // half a pixel wide, which a CSS border in an SVG image can't be
    const { offsetWidth: w, offsetHeight: h } = source;
    return {
      border: "0",
      "border-radius": "5px",
      background: `${svgUrl(`0 0 ${w} ${h}`, `<rect x=".25" y=".25" width="${w - 0.5}" height="${h - 0.5}" rx="4.75" fill="#fff" stroke="#c0c0c0" stroke-width=".5"/>`)} center / 100% 100% no-repeat`,
      ...box(0),
    };
  }
  if (
    border.startsWith("2px outset") &&
    style.backgroundColor === style.borderTopColor
  ) {
    return {
      border: "1px solid transparent",
      "border-radius": "6px",
      background: `${disabled ? "#f7f7f7" : "#ebebeb"} padding-box`,
      ...box(1),
    };
  }
  if (
    source.localName === "select" &&
    source.type === "select-one" &&
    white &&
    border.startsWith("1px solid rgba(0, 0, 0, 0.8") &&
    style.borderRadius === "5px"
  ) {
    return {
      border: "1px solid transparent",
      "border-radius": "6px",
      "padding-left": "8px",
      background: `${svgUrl("0 0 14 18", '<path d="M.6 7.2L3 4.8l2.4 2.4M.6 10.8L3 13.2l2.4-2.4" fill="none" stroke="#000" stroke-opacity=".85" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>')} right center / 14px 18px no-repeat, ${disabled ? "#f7f7f7" : "#ebebeb"}`,
      "background-clip": "padding-box",
    };
  }
  return null;
}

/** A progress bar's fill can't be styled inline: draws it as a box instead. */
export const progressBars: SnapdomPlugin = {
  name: "progress-bars",
  resolveNode(node) {
    if (node.localName !== "progress") return undefined;
    const { position } = node as HTMLProgressElement;
    const style = getComputedStyle(node);
    if (position < 0 || style.appearance === "none") return undefined;
    const bar = document.createElement("span");
    const fill = document.createElement("span");
    const height = Math.min(8, node.clientHeight);
    bar.style.cssText = `display:inline-block!important;box-sizing:border-box!important;border:0!important;padding:${(node.clientHeight - height) / 2}px 1px!important;overflow:hidden!important`;
    const track = document.createElement("span");
    track.style.cssText = `display:block;height:${height}px;border-radius:${height / 2}px;background:#e6e6e6;overflow:hidden`;
    fill.style.cssText = `display:block;height:100%;width:${position * 100}%;border-radius:${height / 2}px;background:${accent(style)}`;
    track.append(fill);
    bar.append(track);
    return bar;
  },
};
