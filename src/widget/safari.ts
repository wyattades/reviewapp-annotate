/** Safari: its own engine, and the browser snapdom takes its Safari paths in. */
export const isSafari =
  "GestureEvent" in window && !/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent);
