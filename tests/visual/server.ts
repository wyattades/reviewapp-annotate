import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { createServer, type RequestListener } from "node:http";
import type { AddressInfo } from "node:net";
import { PNG } from "pngjs";
import { widgetOptions } from "../../scripts/widget-options.ts";

export const TOKEN = "test-token";

/** Something like a photo: no two pixels in a row the same. */
const photo = (() => {
  const png = new PNG({ width: 240, height: 160 });
  for (let i = 0; i < 240 * 160; i++) {
    const [x, y] = [i % 240, Math.floor(i / 240)];
    const hill = y > 90 + 30 * Math.sin(x / 38);
    png.data.set(
      hill
        ? [30 + x / 4, 120 - y / 4, 90, 255]
        : [250 - y, 140 + y / 3, 60 + x / 2, 255],
      i * 4,
    );
  }
  return PNG.sync.write(png);
})();

const file = (path: string) => readFileSync(new URL(path, import.meta.url));
const font = readFileSync(
  new URL(
    "../../node_modules/@fontsource/fraunces/files/fraunces-latin-700-normal.woff2",
    import.meta.url,
  ),
);

async function listen(handler: RequestListener) {
  const server = createServer(handler);
  await new Promise<void>((done) => server.listen(0, "localhost", done));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://localhost:${port}`,
    close: () => {
      server.close();
      server.closeAllConnections();
    },
  };
}

/**
 * The page under test on one origin, and "another site" on a second: `/cors/`
 * there sends CORS headers, `/plain/` doesn't. The page's origin also has the
 * image proxy, which (like the real one) wants the sign-in token in a header
 * and only takes images.
 */
export async function serve() {
  const bundle = await build({
    ...widgetOptions,
    entryPoints: ["tests/visual/entry.ts"],
    write: false,
  });
  const script = bundle.outputFiles[0]!.contents;
  /** the URLs the image proxy was asked for */
  const proxied: string[] = [];

  const other = await listen((req, res) => {
    if (req.url!.startsWith("/cors/"))
      res.setHeader("access-control-allow-origin", "*");
    if (req.url!.endsWith(".woff2")) {
      res.setHeader("content-type", "font/woff2");
      res.end(font);
    } else {
      res.setHeader("content-type", "image/png");
      res.end(photo);
    }
  });
  const site = await listen((req, res) => {
    const url = new URL(req.url!, "http://localhost");
    const send = (type: string, body: Uint8Array | string) => {
      res.setHeader("content-type", type);
      // Safari only plays a video from a server that does ranges
      const range = /bytes=(\d+)-(\d*)/.exec(req.headers.range ?? "");
      if (range) {
        const from = Number(range[1]);
        const to = range[2] ? Number(range[2]) : body.length - 1;
        res.statusCode = 206;
        res.setHeader("content-range", `bytes ${from}-${to}/${body.length}`);
        body = body.slice(from, to + 1);
      }
      res.end(body);
    };
    switch (url.pathname) {
      case "/":
        return send(
          "text/html",
          file("page.html").toString().replaceAll("OTHER", other.url),
        );
      case "/video.mp4":
        return send("video/mp4", file("video.mp4"));
      case "/photo.png":
        return send("image/png", photo);
      case "/api/widget.js":
        return send("text/javascript", script);
      // html2canvas-pro's, which can't send a token (see entry.ts)
      case "/open-proxy":
        return send("image/png", photo);
      case "/api/image-proxy": {
        const target = url.searchParams.get("url")!;
        proxied.push(target);
        const allowed =
          req.headers.authorization === `Bearer ${TOKEN}` &&
          target.endsWith(".png");
        if (allowed) return send("image/png", photo);
      }
    }
    res.statusCode = 404;
    res.end();
  });
  return {
    url: site.url,
    proxied,
    close: () => {
      site.close();
      other.close();
    },
  };
}
