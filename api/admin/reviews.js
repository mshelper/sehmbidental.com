import { assertJson, assertSameOrigin, methodNotAllowed, readJson, run, sendEmpty, sendJson } from "../_lib/http.js";
import { requireAdmin } from "../_lib/auth.js";
import { mutateReviews } from "../_lib/storage.js";
import { adminReview, cleanId, isStoredReview, problem, sortNewest } from "../_lib/validate.js";

function storedList(reviews) {
  return (Array.isArray(reviews) ? reviews : []).filter(isStoredReview).map((review) => ({
    id: review.id,
    name: review.name,
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt,
    approved: review.approved === true
  }));
}

export default function handler(req, res) {
  return run(req, res, async () => {
    if (req.method === "OPTIONS") {
      res.setHeader("Allow", "PATCH, DELETE, OPTIONS");
      sendEmpty(res, 204);
      return;
    }
    if (req.method !== "PATCH" && req.method !== "DELETE") {
      methodNotAllowed(res, "PATCH, DELETE, OPTIONS");
      return;
    }
    requireAdmin(req);
    assertSameOrigin(req);
    assertJson(req);
    const body = await readJson(req);
    const id = cleanId(body.id);
    if (!id) throw problem(400, "Invalid review.");
    if (req.method === "PATCH" && typeof body.approved !== "boolean") {
      throw problem(400, "Invalid review update.");
    }
    const next = await mutateReviews((reviews) => {
      const list = storedList(reviews);
      const index = list.findIndex((review) => review.id === id);
      if (index === -1) throw problem(404, "Review not found.");
      if (req.method === "DELETE") {
        list.splice(index, 1);
        return list;
      }
      list[index] = {
        id: list[index].id,
        name: list[index].name,
        rating: list[index].rating,
        comment: list[index].comment,
        createdAt: list[index].createdAt,
        approved: body.approved
      };
      return list;
    });
    sendJson(res, 200, { reviews: sortNewest(next).map(adminReview) });
  });
}
