import crypto from "node:crypto";
import { problem } from "./validate.js";

const COOKIE = "sehmbi_admin";
const WEEK_SECONDS = 7 * 24 * 60 * 60;

export function safeEqual(left, right) {
  const a = crypto.createHash("sha256").update(String(left), "utf8").digest();
  const b = crypto.createHash("sha256").update(String(right), "utf8").digest();
  return crypto.timingSafeEqual(a, b);
}

export function expectedUsername() {
  const raw = process.env.ADMIN_USERNAME;
  if (typeof raw === "string" && raw.trim()) return raw.trim().toLowerCase();
  return "admin";
}

export function passwordConfigured() {
  return typeof process.env.ADMIN_PASSWORD === "string" && process.env.ADMIN_PASSWORD.length > 0;
}

export function credentialsMatch(username, password) {
  if (!passwordConfigured()) {
    throw problem(503, "Admin sign in is not configured. Set ADMIN_PASSWORD.");
  }
  const givenUser = typeof username === "string" ? username.trim().toLowerCase() : "";
  const givenPass = typeof password === "string" ? password : "";
  const userOk = safeEqual(givenUser, expectedUsername());
  const passOk = safeEqual(givenPass, process.env.ADMIN_PASSWORD);
  return userOk && passOk;
}

function sessionKey() {
  const dedicated = process.env.ADMIN_SESSION_SECRET;
  if (typeof dedicated === "string" && dedicated.trim()) return dedicated;
  if (passwordConfigured()) {
    return crypto.createHmac("sha256", "sehmbi-admin-session-v1").update(process.env.ADMIN_PASSWORD).digest("hex");
  }
  return "";
}

export function requestIsSecure(req) {
  if (process.env.VERCEL === "1" || process.env.VERCEL === "true") return true;
  const proto = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim().toLowerCase();
  if (proto === "https") return true;
  return Boolean(req.socket && req.socket.encrypted);
}

function cookieFlags(req, maxAge) {
  const parts = ["HttpOnly", "SameSite=Lax", "Path=/", `Max-Age=${maxAge}`];
  if (requestIsSecure(req)) parts.push("Secure");
  return parts.join("; ");
}

function readCookie(req, name) {
  const header = req.headers.cookie;
  if (typeof header !== "string" || !header) return "";
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    if (part.slice(0, index).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(index + 1).trim());
    } catch {
      return "";
    }
  }
  return "";
}

export function createSessionToken() {
  const key = sessionKey();
  if (!key) throw problem(503, "Admin sign in is not configured. Set ADMIN_PASSWORD.");
  const now = Date.now();
  const payload = Buffer.from(JSON.stringify({
    v: 1,
    iat: now,
    exp: now + WEEK_SECONDS * 1000
  })).toString("base64url");
  const sig = crypto.createHmac("sha256", key).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function readSession(req) {
  const key = sessionKey();
  if (!key) return false;
  const token = readCookie(req, COOKIE);
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = crypto.createHmac("sha256", key).update(payload).digest("base64url");
  if (!safeEqual(sig, expected)) return false;
  let data;
  try {
    data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return false;
  }
  if (!data || data.v !== 1 || typeof data.exp !== "number" || typeof data.iat !== "number") return false;
  if (data.exp < Date.now()) return false;
  if (data.exp - data.iat > 8 * 24 * 60 * 60 * 1000) return false;
  return true;
}

export function setSessionCookie(req, res, token) {
  res.setHeader("Set-Cookie", `${COOKIE}=${encodeURIComponent(token)}; ${cookieFlags(req, WEEK_SECONDS)}`);
}

export function clearSessionCookie(req, res) {
  res.setHeader("Set-Cookie", `${COOKIE}=; ${cookieFlags(req, 0)}`);
}

export function requireAdmin(req) {
  if (!readSession(req)) throw problem(401, "Sign in required.");
}
