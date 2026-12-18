# Olia Bakes — Website & Hosting Guide

Static, zero-build, SEO-optimized website for **Olia Bakes** built for fast mobile & laptop loading, Google Business Profile conversion, and direct WhatsApp ordering (`+91 78891 13434`).

## Updating Menu, Sizes, Pricing & Google Reviews

All editable data lives in two JSON files (no build step required):

1. **Menu, Sizes & Pricing (`data/menu.json`):**
   - Set `"showSizes": true` and/or `"showPrices": true` under `"config"` when ready.
   - Add `"variants": [{"size": "500g", "price": 650}]` inside any item, or add new items to `"items"`.
2. **Google Reviews (`data/reviews.json`) & Daily Automation:**
   - Reviews automatically sort **newest-first** by `"date"` (`ISO` timestamp or `YYYY-MM-DD`).
   - **Automated Daily Sync (`.github/workflows/sync-reviews.yml`):** Add `GOOGLE_PLACES_API_KEY` and `GOOGLE_PLACE_ID` under **GitHub → Settings → Secrets and variables → Actions** to sync reviews automatically once daily at 09:30 AM IST (merges new reviews without deleting older ones). Until those secrets are added, the workflow safely skips without errors and you can edit `data/reviews.json` anytime.

## Free Hosting & Connecting `oliabakes.com` (Squarespace Domains)

1. **Deploy Free ($0/month) on Cloudflare Pages (Recommended):**
   - Create a free Cloudflare account → **Workers & Pages** → **Create** → **Pages**.
   - Either connect a GitHub repository containing this folder (recommended so `data/menu.json` and `data/reviews.json` updates auto-deploy) or use **Upload assets** (drag & drop this folder). Leave build command empty and output directory as `/`.
2. **Connect `oliabakes.com` from Squarespace Domains:**
   - In Cloudflare Pages → **Custom domains** → add `oliabakes.com` and `www.oliabakes.com`.
   - Open **Squarespace → Domains → `oliabakes.com` → DNS** and point your nameservers to Cloudflare (or add the `CNAME` / `A` records shown by Cloudflare Pages).
   - Once SSL shows **Active** (`https://oliabakes.com`), add `https://oliabakes.com` to your **Google Business Profile** and **Instagram (`@olia.bakes`)** bio.
