import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { defaultConfig } from "./defaults.js";
import { problem } from "./validate.js";

export const BLOB_PATHS = {
  reviews: "sehmbi-data/reviews.json",
  config: "sehmbi-data/config.json"
};

const LOCAL_NAMES = {
  reviews: "reviews.json",
  config: "config.json"
};

let queue = Promise.resolve();

function withLock(fn) {
  const run = queue.then(() => fn());
  queue = run.then(() => {}, () => {});
  return run;
}

export function storageMode() {
  if (process.env.BLOB_READ_WRITE_TOKEN) return "blob";
  const vercelEnv = process.env.VERCEL_ENV || "";
  const onVercel = process.env.VERCEL === "1" || process.env.VERCEL === "true";
  const hosted = vercelEnv === "production"
    || vercelEnv === "preview"
    || (onVercel && process.env.NODE_ENV === "production");
  if (hosted) {
    throw problem(503, "Storage is not configured. Set BLOB_READ_WRITE_TOKEN.");
  }
  return "local";
}

function localDir() {
  if (process.env.SEHMBI_DATA_DIR) return process.env.SEHMBI_DATA_DIR;
  return path.join(os.tmpdir(), "sehmbi-dental-data");
}

function seedFor(kind) {
  if (kind === "reviews") return [];
  return defaultConfig();
}

async function loadLocal(kind) {
  const file = path.join(localDir(), LOCAL_NAMES[kind]);
  try {
    const raw = await fs.readFile(file, "utf8");
    return JSON.parse(raw);
  } catch (error) {
    if (error && error.code === "ENOENT") {
      const seed = seedFor(kind);
      await saveLocal(kind, seed);
      return seed;
    }
    throw problem(500, "Stored clinic data could not be read.");
  }
}

async function saveLocal(kind, data) {
  const dir = localDir();
  await fs.mkdir(dir, { recursive: true });
  const file = path.join(dir, LOCAL_NAMES[kind]);
  const tmp = `${file}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data), "utf8");
  await fs.rename(tmp, file);
}

async function blobClient() {
  try {
    return await import("@vercel/blob");
  } catch {
    throw problem(503, "Storage is not configured. Set BLOB_READ_WRITE_TOKEN.");
  }
}

async function loadBlob(kind) {
  const { get } = await blobClient();
  let result;
  try {
    result = await get(BLOB_PATHS[kind], {
      access: "private",
      useCache: false
    });
  } catch {
    throw problem(503, "Could not read clinic data. Check BLOB_READ_WRITE_TOKEN and the private blob store.");
  }
  if (!result || result.statusCode !== 200 || !result.stream) {
    const seed = seedFor(kind);
    await saveBlob(kind, seed);
    return seed;
  }
  try {
    const text = await new Response(result.stream).text();
    if (!text.trim()) {
      const seed = seedFor(kind);
      await saveBlob(kind, seed);
      return seed;
    }
    return JSON.parse(text);
  } catch (error) {
    if (error && error.statusCode) throw error;
    throw problem(500, "Stored clinic data could not be read.");
  }
}

async function saveBlob(kind, data) {
  const { put } = await blobClient();
  try {
    await put(BLOB_PATHS[kind], JSON.stringify(data), {
      access: "private",
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: "application/json",
      cacheControlMaxAge: 60
    });
  } catch {
    throw problem(503, "Could not save clinic data. Check BLOB_READ_WRITE_TOKEN and the private blob store.");
  }
}

async function loadKind(kind) {
  if (storageMode() === "local") return loadLocal(kind);
  return loadBlob(kind);
}

async function saveKind(kind, data) {
  if (storageMode() === "local") return saveLocal(kind, data);
  return saveBlob(kind, data);
}

export function readReviews() {
  return withLock(() => loadKind("reviews"));
}

export function readConfig() {
  return withLock(() => loadKind("config"));
}

export function mutateReviews(mutator) {
  return withLock(async () => {
    const current = await loadKind("reviews");
    const next = await mutator(Array.isArray(current) ? current : []);
    if (!Array.isArray(next)) throw problem(500, "Something went wrong.");
    await saveKind("reviews", next);
    return next;
  });
}

export function mutateConfig(mutator) {
  return withLock(async () => {
    const current = await loadKind("config");
    const next = await mutator(current);
    if (!next || typeof next !== "object" || Array.isArray(next)) throw problem(500, "Something went wrong.");
    await saveKind("config", next);
    return next;
  });
}
