import { problem } from "./validate.js";

const hits = new Map();

export function applyHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
}

export function sendJson(res, status, payload) {
  applyHeaders(res);
  if (typeof res.status === "function" && typeof res.json === "function") {
    res.status(status).json(payload);
    return;
  }
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

export function sendEmpty(res, status) {
  applyHeaders(res);
  res.statusCode = status;
  if (typeof res.status === "function") res.status(status);
  res.end();
}

export function methodNotAllowed(res, allow) {
  res.setHeader("Allow", allow);
  sendJson(res, 405, { error: "Method not allowed" });
}

export function clientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim().slice(0, 80);
  }
  const address = req.socket && req.socket.remoteAddress;
  return address ? String(address).slice(0, 80) : "unknown";
}

export function rateLimit(key, limit, windowMs) {
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((stamp) => now - stamp < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

export function resetRateLimits() {
  hits.clear();
}

export function assertSameOrigin(req) {
  const host = req.headers.host;
  if (!host || typeof host !== "string") throw problem(403, "Forbidden");
  const origin = typeof req.headers.origin === "string" ? req.headers.origin : "";
  const refererHeader = req.headers.referer || req.headers.referrer;
  const referer = typeof refererHeader === "string" ? refererHeader : "";
  const source = origin || referer;
  if (!source) throw problem(403, "Forbidden");
  let url;
  try {
    url = new URL(source);
  } catch {
    throw problem(403, "Forbidden");
  }
  if (url.host.toLowerCase() !== host.toLowerCase()) throw problem(403, "Forbidden");
}

export function assertJson(req) {
  const type = String(req.headers["content-type"] || "").toLowerCase();
  if (!type.includes("application/json")) throw problem(415, "Use JSON for this request.");
}

export async function readJson(req) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body) && !Array.isArray(req.body)) {
    if (Buffer.byteLength(JSON.stringify(req.body)) > 16000) throw problem(413, "Payload too large");
    return req.body;
  }
  if (typeof req.body === "string") {
    if (Buffer.byteLength(req.body) > 16000) throw problem(413, "Payload too large");
    return parseBody(req.body);
  }
  const length = Number(req.headers["content-length"] || 0);
  if (Number.isFinite(length) && length > 16000) throw problem(413, "Payload too large");
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > 16000) throw problem(413, "Payload too large");
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw.trim()) return {};
  return parseBody(raw);
}

function parseBody(raw) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw problem(400, "Invalid JSON");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw problem(400, "Invalid request.");
  return parsed;
}

export async function run(req, res, fn) {
  try {
    applyHeaders(res);
    await fn();
  } catch (error) {
    const status = Number(error.statusCode) || 500;
    const message = status >= 500 && status !== 503
      ? "Something went wrong."
      : (error.message || "Something went wrong.");
    if (res.writableEnded) return;
    sendJson(res, status, { error: message });
  }
}
