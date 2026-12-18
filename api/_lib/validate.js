import { ICON_SET } from "./icons.js";
import { defaultServices } from "./defaults.js";

export const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const TIME_RE = /^([01]\d|2[0-3]):(00|30)$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ID_RE = /^[a-z0-9-]{1,40}$/;
const FX = new Set(["sparkle", "sweep", "shimmer", "pulse", "scan", "guard", "glow", "lift", ""]);

const MEDIA = new Map(defaultServices().map((service) => [service.id, {
  image: service.image,
  fx: service.fx,
  width: service.width,
  height: service.height
}]));

export function problem(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function minutes(value) {
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}

export function cleanLine(value, min, max) {
  if (typeof value !== "string") return null;
  const text = value.normalize("NFC").replace(/[\u0000-\u001F\u007F]/g, "").trim();
  if (text.length < min || text.length > max) return null;
  return text;
}

export function cleanComment(value) {
  if (typeof value !== "string") return null;
  const text = value.normalize("NFC").replace(/\u0000/g, "").replace(/\r\n/g, "\n").trim();
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text)) return null;
  if (text.length < 5 || text.length > 800) return null;
  return text;
}

export function cleanRating(value) {
  if (!Number.isInteger(value) || value < 1 || value > 5) return null;
  return value;
}

export function cleanId(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9-]{8,80}$/.test(value)) return null;
  return value;
}

export function validDate(value) {
  if (typeof value !== "string" || !DATE_RE.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  if (year < 2024 || year > 2100) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function normalizeSchedule(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const schedule = {};
  for (const key of DAY_KEYS) {
    const day = input[key];
    if (!day || typeof day !== "object" || Array.isArray(day)) return null;
    if (typeof day.open !== "boolean") return null;
    if (typeof day.start !== "string" || !TIME_RE.test(day.start)) return null;
    if (typeof day.end !== "string" || !TIME_RE.test(day.end)) return null;
    if (minutes(day.end) < minutes(day.start)) return null;
    schedule[key] = { open: day.open, start: day.start, end: day.end };
  }
  return schedule;
}

export function normalizeBlockedDates(input) {
  if (!Array.isArray(input) || input.length > 120) return null;
  const seen = new Set();
  const dates = [];
  for (const value of input) {
    if (!validDate(value) || seen.has(value)) return null;
    seen.add(value);
    dates.push(value);
  }
  dates.sort();
  return dates;
}

export function normalizeService(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  if (typeof input.id !== "string" || !ID_RE.test(input.id)) return null;
  const name = cleanLine(input.name, 1, 80);
  const description = cleanLine(input.description, 1, 400);
  if (!name || !description) return null;
  if (typeof input.icon !== "string" || !ICON_SET.has(input.icon)) return null;
  if (typeof input.active !== "boolean") return null;
  const media = MEDIA.get(input.id) || { image: "", fx: "", width: 0, height: 0 };
  const fx = FX.has(media.fx) ? media.fx : "";
  return {
    id: input.id,
    name,
    description,
    icon: input.icon,
    active: input.active,
    soft: input.soft === true,
    image: typeof media.image === "string" && /^\/img\/[a-z0-9-]+\.webp$/.test(media.image) ? media.image : "",
    fx,
    width: Number.isInteger(media.width) ? media.width : 0,
    height: Number.isInteger(media.height) ? media.height : 0
  };
}

export function normalizeServices(input) {
  if (!Array.isArray(input) || input.length > 24) return null;
  const seen = new Set();
  const services = [];
  for (const item of input) {
    const service = normalizeService(item);
    if (!service || seen.has(service.id)) return null;
    seen.add(service.id);
    services.push(service);
  }
  return services;
}

export function normalizeConfig(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const schedule = normalizeSchedule(input.schedule);
  const blockedDates = normalizeBlockedDates(Array.isArray(input.blockedDates) ? input.blockedDates : null);
  const services = normalizeServices(input.services);
  if (!schedule || !blockedDates || !services) return null;
  return { schedule, blockedDates, services };
}

export function isStoredReview(review) {
  return Boolean(
    review &&
    typeof review.id === "string" &&
    typeof review.name === "string" &&
    Number.isInteger(review.rating) &&
    review.rating >= 1 &&
    review.rating <= 5 &&
    typeof review.comment === "string" &&
    typeof review.createdAt === "string" &&
    typeof review.approved === "boolean"
  );
}

export function adminReview(review) {
  return {
    id: review.id,
    name: review.name,
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt,
    approved: review.approved === true
  };
}

export function publicReview(review) {
  return {
    id: review.id,
    name: review.name,
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt
  };
}

export function publicService(service) {
  return {
    id: service.id,
    name: service.name,
    description: service.description,
    icon: service.icon,
    active: true,
    soft: service.soft === true,
    image: service.image || "",
    fx: service.fx || "",
    width: service.width || 0,
    height: service.height || 0
  };
}

export function sortNewest(reviews) {
  return reviews.slice().sort((a, b) => {
    if (a.createdAt === b.createdAt) return 0;
    return a.createdAt < b.createdAt ? 1 : -1;
  });
}
