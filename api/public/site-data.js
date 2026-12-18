import { methodNotAllowed, run, sendJson } from "../_lib/http.js";
import { defaultConfig } from "../_lib/defaults.js";
import { readConfig, readReviews } from "../_lib/storage.js";
import { isStoredReview, normalizeConfig, publicReview, publicService, sortNewest } from "../_lib/validate.js";

export default function handler(req, res) {
  return run(req, res, async () => {
    if (req.method !== "GET") {
      methodNotAllowed(res, "GET");
      return;
    }
    const [storedReviews, storedConfig] = await Promise.all([readReviews(), readConfig()]);
    const reviews = sortNewest((Array.isArray(storedReviews) ? storedReviews : []).filter((review) => {
      return isStoredReview(review) && review.approved === true;
    })).map(publicReview);
    const config = normalizeConfig(storedConfig) || defaultConfig();
    const services = config.services.filter((service) => service.active).map(publicService);
    sendJson(res, 200, {
      reviews,
      schedule: config.schedule,
      blockedDates: config.blockedDates,
      services
    });
  });
}
