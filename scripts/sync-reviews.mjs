import fs from "node:fs";
import path from "node:path";

const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();
const placeId = process.env.GOOGLE_PLACE_ID?.trim();

if (!apiKey || !placeId) {
  console.log("GOOGLE_PLACES_API_KEY or GOOGLE_PLACE_ID not set; skipping sync.");
  process.exit(0);
}

const reviewsPath = path.resolve("data/reviews.json");
const existing = JSON.parse(fs.readFileSync(reviewsPath, "utf8"));

const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`;
const res = await fetch(url, {
  headers: {
    "X-Goog-Api-Key": apiKey,
    "X-Goog-FieldMask": "rating,userRatingCount,reviews"
  }
});

if (!res.ok) {
  const errBody = await res.text();
  throw new Error(`Google Places API failed (${res.status}): ${errBody}`);
}

const payload = await res.json();

if (typeof payload.rating === "number") {
  existing.config.averageRating = Number(payload.rating.toFixed(1));
}
if (typeof payload.userRatingCount === "number") {
  existing.config.totalReviews = payload.userRatingCount;
}

const byKey = new Map();
for (const item of existing.reviews || []) {
  const key = `${(item.author || "").toLowerCase().trim()}::${(item.text || "").slice(0, 40).toLowerCase().trim()}`;
  byKey.set(key, item);
}

for (const rev of payload.reviews || []) {
  const author = rev.authorAttribution?.displayName || "Google Customer";
  const text = rev.text?.text || rev.originalText?.text || "";
  if (!text) continue;

  const key = `${author.toLowerCase().trim()}::${text.slice(0, 40).toLowerCase().trim()}`;
  const publishIso = rev.publishTime || new Date().toISOString();
  const prev = byKey.get(key);

  byKey.set(key, {
    id: prev?.id || `rev-${author.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${publishIso.slice(0, 10)}`,
    author,
    rating: rev.rating || 5,
    date: publishIso,
    relativeDate: rev.relativePublishTimeDescription || prev?.relativeDate || "Google Review",
    verifiedLabel: prev?.verifiedLabel || "Google Maps Review",
    text
  });
}

existing.reviews = Array.from(byKey.values()).sort(
  (a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()
);

fs.writeFileSync(reviewsPath, JSON.stringify(existing, null, 2) + "\n", "utf8");
console.log(`Synced ${existing.reviews.length} reviews (rating ${existing.config.averageRating}, total ${existing.config.totalReviews}).`);
