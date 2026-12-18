import { assertJson, assertSameOrigin, methodNotAllowed, readJson, run, sendEmpty, sendJson } from "../_lib/http.js";
import { requireAdmin } from "../_lib/auth.js";
import { defaultConfig } from "../_lib/defaults.js";
import { mutateConfig } from "../_lib/storage.js";
import { normalizeConfig, normalizeServices, problem } from "../_lib/validate.js";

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
    const services = normalizeServices(body.services);
    if (!services) throw problem(400, "Check the service list.");
    const saved = await mutateConfig((current) => {
      const config = normalizeConfig(current) || defaultConfig();
      return {
        schedule: config.schedule,
        blockedDates: config.blockedDates,
        services
      };
    });
    sendJson(res, 200, { config: normalizeConfig(saved) });
  });
}
