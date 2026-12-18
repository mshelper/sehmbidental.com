import { assertJson, assertSameOrigin, methodNotAllowed, readJson, run, sendEmpty, sendJson } from "../_lib/http.js";
import { requireAdmin } from "../_lib/auth.js";
import { defaultConfig } from "../_lib/defaults.js";
import { mutateConfig } from "../_lib/storage.js";
import { normalizeBlockedDates, normalizeConfig, normalizeSchedule, problem } from "../_lib/validate.js";

export default function handler(req, res) {
  return run(req, res, async () => {
    if (req.method === "OPTIONS") {
      res.setHeader("Allow", "PUT, OPTIONS");
      sendEmpty(res, 204);
      return;
    }
    if (req.method !== "PUT") {
      methodNotAllowed(res, "PUT, OPTIONS");
      return;
    }
    requireAdmin(req);
    assertSameOrigin(req);
    assertJson(req);
    const body = await readJson(req);
    const schedule = normalizeSchedule(body.schedule);
    const blockedDates = normalizeBlockedDates(body.blockedDates);
    if (!schedule || !blockedDates) throw problem(400, "Check the hours and blocked dates.");
    const saved = await mutateConfig((current) => {
      const config = normalizeConfig(current) || defaultConfig();
      return {
        schedule,
        blockedDates,
        services: config.services
      };
    });
    sendJson(res, 200, { config: normalizeConfig(saved) });
  });
}
