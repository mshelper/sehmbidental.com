import { assertJson, assertSameOrigin, clientIp, methodNotAllowed, rateLimit, readJson, run, sendEmpty, sendJson } from "../_lib/http.js";
import { createSessionToken, credentialsMatch, passwordConfigured, setSessionCookie } from "../_lib/auth.js";
import { problem } from "../_lib/validate.js";

export default function handler(req, res) {
  return run(req, res, async () => {
    if (req.method === "OPTIONS") {
      res.setHeader("Allow", "POST, OPTIONS");
      sendEmpty(res, 204);
      return;
    }
    if (req.method !== "POST") {
      methodNotAllowed(res, "POST, OPTIONS");
      return;
    }
    assertSameOrigin(req);
    if (!passwordConfigured()) {
      throw problem(503, "Admin sign in is not configured. Set ADMIN_PASSWORD.");
    }
    if (!rateLimit(`login:${clientIp(req)}`, 8, 15 * 60 * 1000)) {
      throw problem(429, "Too many attempts. Please wait and try again.");
    }
    assertJson(req);
    const body = await readJson(req);
    if (typeof body.username !== "string" || typeof body.password !== "string") {
      throw problem(400, "Enter your username and password.");
    }
    if (!credentialsMatch(body.username, body.password)) {
      throw problem(401, "Incorrect username or password.");
    }
    setSessionCookie(req, res, createSessionToken());
    sendJson(res, 200, { ok: true });
  });
}
