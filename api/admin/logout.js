import { assertSameOrigin, methodNotAllowed, run, sendEmpty, sendJson } from "../_lib/http.js";
import { clearSessionCookie } from "../_lib/auth.js";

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
    clearSessionCookie(req, res);
    sendJson(res, 200, { ok: true });
  });
}
