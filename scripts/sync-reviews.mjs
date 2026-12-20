import fs from "node:fs";
import path from "node:path";

function writeStepSummary(markdown) {
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (summaryPath) {
    fs.appendFileSync(summaryPath, `${markdown}\n`, "utf8");
  }
}

const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();
const placeId = process.env.GOOGLE_PLACE_ID?.trim();

if (!apiKey || !placeId) {
  const missing = [!apiKey && "GOOGLE_PLACES_API_KEY", !placeId && "GOOGLE_PLACE_ID"].filter(Boolean).join(", ");
  const msg = `Skipped review sync: missing GitHub secret(s) (${missing}).`;
  console.log(msg);
  writeStepSummary(`### Google Reviews Sync\n- Status: **Skipped** (${msg})\n- Add \`GOOGLE_PLACES_API_KEY\` and \`GOOGLE_PLACE_ID\` under **Settings → Secrets and variables → Actions** to enable live API polling.`);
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

const indexPath = path.resolve("index.html");
if (fs.existsSync(indexPath)) {
  const indexHtml = fs.readFileSync(indexPath, "utf8");
  const ratingStr = Number(existing.config.averageRating || 5).toFixed(1);
  const countStr = String(existing.config.totalReviews || existing.reviews.length);
  const updatedHtml = indexHtml.replace(
    /("ratingValue":\s*")[^"]+("\s*,\s*"reviewCount":\s*")[^"]+(")/,
    `$1${ratingStr}$2${countStr}$3`
  );
  if (updatedHtml !== indexHtml) {
    fs.writeFileSync(indexPath, updatedHtml, "utf8");
  }
}

const summaryMsg = `Synced ${existing.reviews.length} reviews (rating ${existing.config.averageRating}, total ${existing.config.totalReviews}).`;
console.log(summaryMsg);
writeStepSummary(`### Google Reviews Sync\n- Status: **Success**\n- ${summaryMsg}`);
