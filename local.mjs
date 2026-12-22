import http from "node:http";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import worker from "./worker.mjs";
// Ephemeral test database. No order data is written to disk.
const db = new DatabaseSync(":memory:");
db.exec(readFileSync("schema.sql", "utf8"));
const env = {
  ORDERS_ENABLED: process.env.DEMO_ONLY === "1" ? "false" : "true",
  SAMEDAY_LOCKER_CLIENT_ID: process.env.TEST_LOCKER_CLIENT_ID,
  SAMEDAY_LOCKER_API_USERNAME: process.env.TEST_LOCKER_USERNAME,
  ASSETS: { fetch: async () => new Response(readFileSync("public/locker-picker.html"), {headers:{"Content-Type":"text/html; charset=utf-8"}}) },
  DB: {
    prepare(sql) {
      const stmt = db.prepare(sql);
      return {
        bind(...args) {
          return {
            run: () => ({ success: true, meta: stmt.run(...args) }),
            first: () => stmt.get(...args),
          };
        },
      };
    },
  },
};
const origin = "http://127.0.0.1:8787";
const files = {
  "/": "text/html; charset=utf-8",
  "/style.css": "text/css",
  "/app.js": "text/javascript",
  "/brand/logo-white.webp": "image/webp",
  "/brand/logo-black.webp": "image/webp",
  "/brand/icon-32.png": "image/png",
  "/brand/icon-64.png": "image/png",
  "/brand/icon-180.png": "image/png",
  "/locker-picker.js": "text/javascript",
  "/models.webp": "image/webp",
  "/pro.webp": "image/webp",
};
http
  .createServer(async (req, res) => {
    if (req.headers.host !== "127.0.0.1:8787") {
      res.writeHead(403).end();
      return;
    }
    if (Object.hasOwn(files, req.url)) {
      res.writeHead(200, {
        "Content-Type": files[req.url],
        "Content-Security-Policy": readFileSync("public/_headers", "utf8")
          .split("\n")[1]
          .split(": ")[1],
      });
      res.end(
        readFileSync("public" + (req.url === "/" ? "/index.html" : req.url)),
      );
      return;
    }
    if (!["/api/orders", "/api/status", "/api/locker-config", "/locker-picker.html"].includes(req.url)) {
      res.writeHead(404).end();
      return;
    }
    const request = new Request(origin + req.url, {
      headers: req.headers,
      method: req.method,
      body: req.method === "POST" ? req : undefined,
      duplex: "half",
    });
    const response = await worker.fetch(request, env);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(await response.text());
  })
  .listen(8787, "127.0.0.1", () => console.log(origin));
