import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { editStyles, replaceShadows, scaleFilters } from "./safari-shadows";

describe("Safari's screenshots", () => {
  it("edits only the CSS of the svg, not the page's text", () => {
    const css = "box-shadow:0 1px red";
    assert.equal(
      editStyles(
        `<style>a{${css}}</style><p style="${css}">${css}</p>`,
        () => "x",
      ),
      `<style>x</style><p style="x">${css}</p>`,
    );
  });

  it("takes the line breaks out of style attributes", () => {
    assert.equal(
      editStyles('<p style="&#10;color:red;&#xA;">a&#10;b</p>', (css) => css),
      '<p style=" color:red; ">a&#10;b</p>',
    );
  });

  it("replaces shadows, and says if there were any", () => {
    let count = 0;
    const css =
      ".a{box-shadow:0 1px 2px rgba(0,0,0,.5),inset 0 0 1px red;color:red}.b{text-shadow:none}.c{text-shadow:0 1px #000}";
    assert.equal(
      replaceShadows(css, "none", () => count++),
      ".a{box-shadow:none;color:red}.b{text-shadow:none}.c{text-shadow:none}",
    );
    assert.equal(count, 2);
  });

  it("scales the lengths of filters, not their colors or other filters", () => {
    assert.equal(
      scaleFilters(
        "filter:blur(4px) brightness(1.5) drop-shadow(-1px .5em 0 rgba(1, 2, 3, 0.5)) drop-shadow(0 2px #12e456);width:4px",
        2,
      ),
      "filter:blur(8px) brightness(1.5) drop-shadow(-2px 1em 0 rgba(1, 2, 3, 0.5)) drop-shadow(0 4px #12e456);width:4px",
    );
  });
});
