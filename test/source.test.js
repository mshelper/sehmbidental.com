import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ICON_KEYS } from "../api/_lib/icons.js";
import { defaultServices } from "../api/_lib/defaults.js";

const root = path.resolve(import.meta.dirname, "..");
const textExt = new Set([".js", ".html", ".css", ".md", ".json", ".example"]);

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git" || entry.name === "img") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (textExt.has(path.extname(entry.name)) || entry.name === ".env.example") files.push(full);
  }
  return files;
}

describe("source safety", () => {
  it("has no em dashes or en dashes in project text", () => {
    const hits = [];
    for (const file of walk(root)) {
      const text = fs.readFileSync(file, "utf8");
      if (/[\u2013\u2014]/.test(text)) hits.push(path.relative(root, file));
    }
    assert.deepEqual(hits, []);
  });

  it("renders user text without innerHTML in the new client scripts", () => {
    for (const name of ["booking.js", "site.js", "reviews.js", "admin.js", "icons.js"]) {
      const text = fs.readFileSync(path.join(root, "js", name), "utf8");
      assert.equal(text.includes("innerHTML"), false, name);
      assert.equal(text.includes("insertAdjacentHTML"), false, name);
      assert.equal(text.includes("30 min"), false, name);
    }
  });

  it("uses private blob writes with a stable pathname", () => {
    const text = fs.readFileSync(path.join(root, "api/_lib/storage.js"), "utf8");
    assert.match(text, /access:\s*"private"/);
    assert.match(text, /allowOverwrite:\s*true/);
    assert.match(text, /addRandomSuffix:\s*false/);
    assert.match(text, /sehmbi-data\/reviews\.json/);
    assert.match(text, /sehmbi-data\/config\.json/);
  });

  it("keeps icon keys aligned with the picker", () => {
    const text = fs.readFileSync(path.join(root, "js/icons.js"), "utf8");
    for (const key of ICON_KEYS) assert.match(text, new RegExp(`\\b${key}:\\s*\\[`));
    assert.ok(ICON_KEYS.length >= 12);
  });

  it("matches the homepage service tiles to the seeded list", () => {
    const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
    const home = defaultServices().filter((service) => service.active && !service.soft);
    const cards = [...html.matchAll(/<article class="svc" data-id="([^"]+)"[\s\S]*?<h3>([^<]+)<\/h3>\s*<p>([^<]+)<\/p>/g)];
    assert.deepEqual(cards.map((card) => [card[1], card[2], card[3]]), home.map((service) => [service.id, service.name, service.description]));
    assert.match(html, /id="patient-reviews"/);
    assert.ok(html.indexOf('id="patient-reviews"') < html.indexOf('id="book"'));
    assert.ok(html.indexOf('id="every-visit"') < html.indexOf('id="patient-reviews"'));
  });

  it("fills selected and hovered stars in gold", () => {
    const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
    const reviews = fs.readFileSync(path.join(root, "js/reviews.js"), "utf8");
    assert.match(css, /\.star-pick button\.is-on svg[\s\S]*fill:\s*currentColor/);
    assert.match(css, /\.star-pick button\.is-preview svg[\s\S]*fill:\s*currentColor/);
    assert.match(css, /\.review-stars \.is-on svg[\s\S]*fill:\s*currentColor/);
    assert.match(css, /\.star-pick button \{[\s\S]*color:\s*var\(--gold\)/);
    assert.match(css, /\.review-stars \{[\s\S]*color:\s*var\(--gold\)/);
    assert.match(css, /\.star-pick svg \{ width: 40px; height: 40px; \}/);
    assert.match(css, /\.review-stars svg \{ width: 28px; height: 28px; \}/);
    assert.match(fs.readFileSync(path.join(root, "js/icons.js"), "utf8"), /name === "star" \? "5 2\.8 18 18"/);
    assert.match(reviews, /is-preview/);
    assert.match(reviews, /pointerenter/);
  });

  it("asks for a username and a password, and does not embed a password", () => {
    const admin = fs.readFileSync(path.join(root, "admin.html"), "utf8");
    assert.match(admin, /<span>Username<\/span>/);
    assert.match(admin, /<span>Password<\/span>/);
    assert.match(admin, /noindex, nofollow/);
    const auth = fs.readFileSync(path.join(root, "api/_lib/auth.js"), "utf8");
    assert.match(auth, /return "admin"/);
    assert.doesNotMatch(auth, /ADMIN_PASSWORD\s*=\s*["']/);
    assert.match(fs.readFileSync(path.join(root, "reviews.html"), "utf8"), /Thank you for your review! It has been submitted\./);
  });
});
