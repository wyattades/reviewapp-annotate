/** A style with its numbers as pixel lengths: Preact sets a bare number as it is, and the browser ignores that. */
export function px(style: Record<string, string | number | undefined>) {
  return Object.fromEntries(
    Object.entries(style).map(([name, value]) => [
      name,
      typeof value === "number" ? `${value}px` : value,
    ]),
  );
}
