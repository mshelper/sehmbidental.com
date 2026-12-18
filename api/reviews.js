import crypto from "node:crypto";
import { assertJson, assertSameOrigin, clientIp, methodNotAllowed, rateLimit, readJson, run, sendEmpty, sendJson } from "./_lib/http.js";
import { mutateReviews } from "./_lib/storage.js";
import { cleanComment, cleanLine, cleanRating, isStoredReview, problem } from "./_lib/validate.js";

const MAX_REVIEWS = 400;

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
    if (!rateLimit(`review:${clientIp(req)}`, 5, 10 * 60 * 1000)) {
      throw problem(429, "Too many reviews. Please wait and try again.");
    }
    assertJson(req);
    const body = await readJson(req);
    if (typeof body.website === "string" && body.website.trim()) {
      sendJson(res, 200, { ok: true });
      return;
    }
    const name = cleanLine(body.name, 1, 80);
    const comment = cleanComment(body.comment);
    const rating = cleanRating(body.rating);
    if (!name || !comment || !rating) throw problem(400, "Check the name, rating, and comment.");
    const review = {
      id: crypto.randomUUID(),
      name,
      rating,
      comment,
      createdAt: new Date().toISOString(),
      approved: false
    };
    await mutateReviews((reviews) => {
      const list = reviews.filter(isStoredReview);
      if (list.length >= MAX_REVIEWS) throw problem(429, "The clinic cannot take more reviews right now.");
      list.push(review);
      return list;
    });
    sendJson(res, 201, { ok: true });
  });
}
