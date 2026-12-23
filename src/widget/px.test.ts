/* eslint-disable @typescript-eslint/no-floating-promises */
import assert from "node:assert/strict";
import { it } from "node:test";
import { px } from "./px";

it("px gives numbers a unit and leaves the rest", () => {
  assert.deepEqual(px({ left: 12.5, top: 0, right: "auto" }), {
    left: "12.5px",
    top: "0px",
    right: "auto",
  });
});
