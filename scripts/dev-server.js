import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.env.PORT || 4173);

const routes = {
  "/api/reviews": "../api/reviews.js",
  "/api/public/site-data": "../api/public/site-data.js",
  "/api/admin/login": "../api/admin/login.js",
  "/api/admin/logout": "../api/admin/logout.js",
  "/api/admin/session": "../api/admin/session.js",
  "/api/admin/data": "../api/admin/data.js",
  "/api/admin/reviews": "../api/admin/reviews.js",
  "/api/admin/availability": "../api/admin/availability.js",
  "/api/admin/services": "../api/admin/services.js"
};

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg"
};

function securityHeaders(res, extra = {}) {
  const headers = Object.assign({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin"
  }, extra);
  for (const [key, value] of Object.entries(headers)) res.setHeader(key, value);
}

function cleanFile(urlPath) {
  if (urlPath === "/" || urlPath === "") return path.join(root, "index.html");
  if (urlPath === "/book" || urlPath === "/book/") return path.join(root, "book", "index.html");
  if (urlPath === "/reviews" || urlPath === "/reviews.html") return path.join(root, "reviews.html");
  if (urlPath === "/admin" || urlPath === "/admin.html") return path.join(root, "admin.html");
  const decoded = decodeURIComponent(urlPath.split("?")[0]);
  const relative = decoded.replace(/^\/+/, "");
  if (!relative || relative.startsWith("..") || relative.includes("node_modules") || relative.startsWith(".git") || relative.startsWith(".env")) return null;
  const full = path.normalize(path.join(root, relative));
  if (!full.startsWith(root + path.sep) && full !== root) return null;
  return full;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "127.0.0.1"}`);
  const route = routes[url.pathname];
  if (route) {
    const mod = await import(route);
    await mod.default(req, res);
    return;
  }
  if (url.pathname.startsWith("/api/")) {
    securityHeaders(res, { "Cache-Control": "no-store" });
    res.statusCode = 404;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: "Not found" }));
    return;
  }
  const file = cleanFile(url.pathname);
  if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    securityHeaders(res);
    const missing = path.join(root, "404.html");
    res.statusCode = 404;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(fs.readFileSync(missing));
    return;
  }
  const extra = {};
  if (url.pathname === "/admin" || url.pathname === "/admin.html") {
    extra["Cache-Control"] = "no-store";
    extra["X-Robots-Tag"] = "noindex, nofollow";
  }
  securityHeaders(res, extra);
  res.setHeader("Content-Type", types[path.extname(file)] || "application/octet-stream");
  res.end(fs.readFileSync(file));
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Sehmbi dev server at http://127.0.0.1:${port}`);
});
