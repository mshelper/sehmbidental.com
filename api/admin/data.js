import { methodNotAllowed, run, sendJson } from "../_lib/http.js";
import { requireAdmin } from "../_lib/auth.js";
import { readConfig, readReviews } from "../_lib/storage.js";
import { adminReview, isStoredReview, normalizeConfig, problem, sortNewest } from "../_lib/validate.js";

export default function handler(req, res) {
  return run(req, res, async () => {
    if (req.method !== "GET") {
      methodNotAllowed(res, "GET");
      return;
    }
    requireAdmin(req);
    const [storedReviews, storedConfig] = await Promise.all([readReviews(), readConfig()]);
    const config = normalizeConfig(storedConfig);
    if (!config) throw problem(500, "Stored clinic settings could not be read.");
    const reviews = sortNewest((Array.isArray(storedReviews) ? storedReviews : []).filter(isStoredReview)).map(adminReview);
    sendJson(res, 200, { reviews, config });
  });
}
