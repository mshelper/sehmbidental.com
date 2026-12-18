import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import login from "../api/admin/login.js";
import logout from "../api/admin/logout.js";
import session from "../api/admin/session.js";
import data from "../api/admin/data.js";
import reviewsAdmin from "../api/admin/reviews.js";
import availability from "../api/admin/availability.js";
import services from "../api/admin/services.js";
import reviews from "../api/reviews.js";
import siteData from "../api/public/site-data.js";
import { resetRateLimits } from "../api/_lib/http.js";
import { safeEqual } from "../api/_lib/auth.js";
import { storageMode } from "../api/_lib/storage.js";
import { defaultConfig } from "../api/_lib/defaults.js";

const dataDir = path.join(os.tmpdir(), `sehmbi-test-${process.pid}`);

function mockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    writableEnded: false,
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; this.writableEnded = true; return this; },
    end() { this.writableEnded = true; return this; }
  };
}

function mockReq(method, body, headers = {}) {
  return {
    method,
    body,
    headers: Object.assign({
      host: "clinic.test",
      origin: "https://clinic.test",
      "content-type": "application/json",
      "x-forwarded-for": "203.0.113.20"
    }, headers),
    socket: {}
  };
}

async function call(handler, method, body, headers) {
  const req = mockReq(method, body, headers);
  const res = mockRes();
  await handler(req, res);
  return res;
}

function cookie(res) {
  return String(res.headers["set-cookie"] || "").split(";")[0];
}

describe("clinic api", { concurrency: 1 }, () => {
  beforeEach(async () => {
    await fs.rm(dataDir, { recursive: true, force: true });
    process.env.SEHMBI_DATA_DIR = dataDir;
    process.env.NODE_ENV = "test";
    process.env.ADMIN_PASSWORD = "clinic-test-password";
    process.env.ADMIN_SESSION_SECRET = "test-session-secret-value";
    delete process.env.ADMIN_USERNAME;
    delete process.env.BLOB_READ_WRITE_TOKEN;
    delete process.env.VERCEL;
    delete process.env.VERCEL_ENV;
    resetRateLimits();
  });

  it("compares unequal strings without throwing", () => {
    assert.equal(safeEqual("a", "clinic-test-password"), false);
    assert.equal(safeEqual("same", "same"), true);
  });

  it("uses local storage off Vercel and refuses a hosted environment without a token", () => {
    assert.equal(storageMode(), "local");
    process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_example";
    assert.equal(storageMode(), "blob");
    delete process.env.BLOB_READ_WRITE_TOKEN;
    process.env.VERCEL = "1";
    process.env.VERCEL_ENV = "preview";
    assert.throws(() => storageMode(), (error) => error.statusCode === 503);
  });

  it("seeds public booking data and hides reviews until approval", async () => {
    const seeded = await call(siteData, "GET");
    assert.equal(seeded.statusCode, 200);
    assert.deepEqual(seeded.body.reviews, []);
    assert.equal(seeded.body.schedule.fri.open, true);
    assert.equal(seeded.body.schedule.fri.end, "13:30");
    assert.equal(seeded.body.schedule.thu.open, false);
    assert.equal(seeded.body.schedule.sun.open, false);
    assert.equal(seeded.body.schedule.mon.start, "10:00");
    assert.equal(seeded.body.schedule.mon.end, "18:30");
    assert.ok(seeded.body.services.some((service) => service.id === "checkup" && service.soft === true));
    assert.equal(seeded.headers["cache-control"], "no-store");
    assert.equal(seeded.headers["x-content-type-options"], "nosniff");

    const created = await call(reviews, "POST", {
      name: "Aman",
      rating: 5,
      comment: "Gentle and calm.",
      website: ""
    });
    assert.equal(created.statusCode, 201);
    const hidden = await call(siteData, "GET");
    assert.deepEqual(hidden.body.reviews, []);

    const denied = await call(data, "GET");
    assert.equal(denied.statusCode, 401);
  });

  it("signs in with a trimmed username and an exact password", async () => {
    const bad = await call(login, "POST", { username: "admin", password: "nope" });
    assert.equal(bad.statusCode, 401);

    const spacedPassword = await call(login, "POST", { username: "admin", password: "clinic-test-password " }, {
      "x-forwarded-for": "203.0.113.21"
    });
    assert.equal(spacedPassword.statusCode, 401);

    const ok = await call(login, "POST", { username: "  Admin ", password: "clinic-test-password" }, {
      "x-forwarded-proto": "https",
      "x-forwarded-for": "203.0.113.22"
    });
    assert.equal(ok.statusCode, 200);
    const setCookie = ok.headers["set-cookie"];
    assert.match(setCookie, /sehmbi_admin=/);
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /Secure/);
    assert.match(setCookie, /SameSite=Lax/);
    assert.match(setCookie, /Path=\//);
    assert.match(setCookie, /Max-Age=604800/);

    process.env.VERCEL = "1";
    const onVercel = await call(login, "POST", { username: "admin", password: "clinic-test-password" }, {
      "x-forwarded-for": "203.0.113.23"
    });
    assert.match(onVercel.headers["set-cookie"], /Secure/);

    process.env.ADMIN_USERNAME = "Ramneek";
    const custom = await call(login, "POST", { username: " ramneek ", password: "clinic-test-password" }, {
      "x-forwarded-for": "203.0.113.24"
    });
    assert.equal(custom.statusCode, 200);
    const wrongUser = await call(login, "POST", { username: "admin", password: "clinic-test-password" }, {
      "x-forwarded-for": "203.0.113.25"
    });
    assert.equal(wrongUser.statusCode, 401);
  });

  it("refuses login when the password is not configured", async () => {
    delete process.env.ADMIN_PASSWORD;
    const res = await call(login, "POST", { username: "admin", password: "clinic-test-password" });
    assert.equal(res.statusCode, 503);
    assert.match(res.body.error, /ADMIN_PASSWORD/);
  });

  it("blocks cross-site changes and limits repeated sign in attempts", async () => {
    const blocked = await call(login, "POST", { username: "admin", password: "clinic-test-password" }, {
      origin: "https://evil.test",
      "x-forwarded-for": "203.0.113.30"
    });
    assert.equal(blocked.statusCode, 403);
    const noOrigin = await call(reviews, "POST", { name: "Aman", rating: 5, comment: "Gentle visit today." }, {
      origin: "",
      referer: "",
      "x-forwarded-for": "203.0.113.31"
    });
    assert.equal(noOrigin.statusCode, 403);

    let last = null;
    for (let i = 0; i < 9; i += 1) {
      last = await call(login, "POST", { username: "admin", password: "wrong-password" }, {
        "x-forwarded-for": "203.0.113.32"
      });
    }
    assert.equal(last.statusCode, 429);
  });

  it("approves, lists, and deletes reviews", async () => {
    const signed = await call(login, "POST", { username: "admin", password: "clinic-test-password" });
    const auth = { cookie: cookie(signed), "x-forwarded-for": "203.0.113.40" };
    await call(reviews, "POST", { name: "Priya", rating: 4, comment: "Kind and unhurried." }, { "x-forwarded-for": "203.0.113.41" });
    await new Promise((resolve) => setTimeout(resolve, 5));
    await call(reviews, "POST", { name: "<script>", rating: 5, comment: "Still just text, thank you." }, { "x-forwarded-for": "203.0.113.42" });

    const desk = await call(data, "GET", undefined, auth);
    assert.equal(desk.statusCode, 200);
    assert.equal(desk.body.reviews.length, 2);
    assert.equal(desk.body.reviews[0].name, "<script>");
    assert.equal(desk.body.reviews[0].approved, false);
    const pendingId = desk.body.reviews[1].id;
    const newestId = desk.body.reviews[0].id;

    const unauth = await call(reviewsAdmin, "PATCH", { id: newestId, approved: true });
    assert.equal(unauth.statusCode, 401);
    const stillHidden = await call(siteData, "GET");
    assert.deepEqual(stillHidden.body.reviews, []);

    const shown = await call(reviewsAdmin, "PATCH", { id: newestId, approved: true }, auth);
    assert.equal(shown.statusCode, 200);
    const older = await call(reviewsAdmin, "PATCH", { id: pendingId, approved: true }, auth);
    const pub = await call(siteData, "GET");
    assert.deepEqual(pub.body.reviews.map((review) => review.name), ["<script>", "Priya"]);
    assert.equal(pub.body.reviews[0].comment, "Still just text, thank you.");
    assert.equal(older.body.reviews.length, 2);

    const removed = await call(reviewsAdmin, "DELETE", { id: newestId }, auth);
    assert.equal(removed.statusCode, 200);
    assert.equal(removed.body.reviews.some((review) => review.id === newestId), false);
  });

  it("rejects bad review input and drops the honeypot", async () => {
    const honeypot = await call(reviews, "POST", {
      name: "Bot",
      rating: 5,
      comment: "Buy something now.",
      website: "https://spam.test"
    }, { "x-forwarded-for": "203.0.113.50" });
    assert.equal(honeypot.statusCode, 200);
    const after = await call(data, "GET");
    assert.equal(after.statusCode, 401);
    const pub = await call(siteData, "GET");
    assert.deepEqual(pub.body.reviews, []);

    const badBodies = [
      { name: "", rating: 5, comment: "Hello there" },
      { name: "A", rating: 0, comment: "Hello there" },
      { name: "A", rating: "5", comment: "Hello there" },
      { name: "A", rating: 5, comment: "Hey" },
      { name: "A".repeat(81), rating: 5, comment: "Hello there" },
      { name: "A", rating: 5, comment: "x".repeat(801) }
    ];
    for (let index = 0; index < badBodies.length; index += 1) {
      const res = await call(reviews, "POST", badBodies[index], { "x-forwarded-for": `203.0.113.${80 + index}` });
      assert.equal(res.statusCode, 400, JSON.stringify(badBodies[index]));
    }
  });

  it("updates hours and services for the public site", async () => {
    const signed = await call(login, "POST", { username: "admin", password: "clinic-test-password" }, {
      "x-forwarded-for": "203.0.113.60"
    });
    const auth = { cookie: cookie(signed) };
    const current = defaultConfig();
    current.schedule.fri.open = false;
    const saved = await call(availability, "PUT", {
      schedule: current.schedule,
      blockedDates: ["2026-12-25", "2026-02-31"]
    }, auth);
    assert.equal(saved.statusCode, 400);

    const hours = await call(availability, "PUT", {
      schedule: current.schedule,
      blockedDates: ["2026-12-25"]
    }, auth);
    assert.equal(hours.statusCode, 200);
    assert.equal(hours.body.config.schedule.fri.open, false);
    assert.deepEqual(hours.body.config.blockedDates, ["2026-12-25"]);
    const pub = await call(siteData, "GET");
    assert.equal(pub.body.schedule.fri.open, false);
    assert.deepEqual(pub.body.blockedDates, ["2026-12-25"]);
    assert.ok(pub.body.services.some((service) => service.id === "cleaning"));

    const badIcon = await call(services, "PUT", {
      services: [{
        id: "cleaning",
        name: "Cleaning",
        description: "Scaling to remove plaque and tartar.",
        icon: "not-a-real-icon",
        active: true,
        soft: false
      }]
    }, auth);
    assert.equal(badIcon.statusCode, 400);

    const next = defaultConfig().services.map((service) => ({
      id: service.id,
      name: service.name,
      description: service.description,
      icon: service.icon,
      active: service.id !== "polish",
      soft: service.soft,
      image: "https://evil.test/x.webp"
    }));
    next.reverse();
    next.push({
      id: "comfort",
      name: "Comfort visit",
      description: "A quiet first visit.",
      icon: "leaf",
      active: true,
      soft: false
    });
    const savedServices = await call(services, "PUT", { services: next }, auth);
    assert.equal(savedServices.statusCode, 200);
    const ids = savedServices.body.config.services.map((service) => service.id);
    assert.equal(ids[0], "checkup");
    assert.equal(ids.at(-1), "comfort");
    const cleaning = savedServices.body.config.services.find((service) => service.id === "cleaning");
    assert.equal(cleaning.image, "/img/tooth-cleaning.webp");
    const comfort = savedServices.body.config.services.find((service) => service.id === "comfort");
    assert.equal(comfort.image, "");
    assert.equal(comfort.icon, "leaf");
    const live = await call(siteData, "GET");
    assert.equal(live.body.services.some((service) => service.id === "polish"), false);
    assert.equal(live.body.services.at(-1).id, "comfort");

    const crossSite = await call(services, "PUT", { services: next }, { origin: "https://evil.test", cookie: cookie(signed) });
    assert.equal(crossSite.statusCode, 403);
  });

  it("logs out and drops the session", async () => {
    const signed = await call(login, "POST", { username: "admin", password: "clinic-test-password" }, {
      "x-forwarded-for": "203.0.113.70"
    });
    const auth = { cookie: cookie(signed) };
    const seen = await call(session, "GET", undefined, auth);
    assert.equal(seen.statusCode, 200);
    const out = await call(logout, "POST", {}, auth);
    assert.match(out.headers["set-cookie"], /Max-Age=0/);
    const gone = await call(data, "GET", undefined, { cookie: "sehmbi_admin=forged.token" });
    assert.equal(gone.statusCode, 401);
    const again = await call(data, "GET", undefined, auth);
    assert.equal(again.statusCode, 200);
  });
});
