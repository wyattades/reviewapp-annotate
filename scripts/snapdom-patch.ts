import type { Plugin } from "esbuild";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * Changes to snapdom that its options and plugins can't make, applied as the
 * widget is bundled. (snapdom ships minified, so a `pnpm patch` of one call
 * would be hundreds of kB of diff.) Each `find` has to match exactly once, so
 * the build fails if a snapdom update moves it: find the same code in the new
 * version, and check the patch is still needed.
 */
const patches = [
  {
    // (src/modules/snapFetch.js: `await fetch(finalURL, …)`; `t` is the url
    // before the proxy) With `useProxy`, snapdom fetches everything from other
    // sites through it, and it can't send a header.
    find: "await fetch(f,{signal:m.signal,credentials:d,headers:s})",
    replace: "await proxyFetch(t,f,{signal:m.signal,credentials:d,headers:s})",
  },
];

const api = fileURLToPath(new URL("../src/widget/api.ts", import.meta.url));

export const snapdomPatch: Plugin = {
  name: "snapdom-patch",
  setup(build) {
    build.onLoad(
      { filter: /[\\/]@zumer[\\/]snapdom[\\/]dist[\\/]snapdom\.mjs$/ },
      ({ path }) => {
        let contents = readFileSync(path, "utf8");
        for (const { find, replace } of patches) {
          const count = contents.split(find).length - 1;
          if (count !== 1) {
            return {
              errors: [
                {
                  text: `snapdom patch: expected 1 match, found ${count}: ${find}`,
                },
              ],
            };
          }
          contents = contents.replace(find, () => replace);
        }
        return {
          contents: `import { proxyFetch } from ${JSON.stringify(api)};\n${contents}`,
          loader: "js",
        };
      },
    );
  },
};
