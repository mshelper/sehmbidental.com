import { methodNotAllowed, run, sendJson } from "../_lib/http.js";
import { requireAdmin } from "../_lib/auth.js";

export default function handler(req, res) {
  return run(req, res, async () => {
    if (req.method !== "GET") {
      methodNotAllowed(res, "GET");
      return;
    }
    requireAdmin(req);
    sendJson(res, 200, { authenticated: true });
  });
}
