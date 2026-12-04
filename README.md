# tesseract.city

Static site built from Design Components (`*.dc.html`). No build step.

## Pages
- `/` → Home.dc.html
- `/climate-resilience`, `/integrated-development`, `/for-developers`, `/compare` (Compare.dc.html), `/learn-more` (Process.dc.html), `/about`, `/contact`

Old Webflow URLs (`/climate-resillience`, `/intergrated-development`) redirect permanently.

## Inquiry form
"Inquire now" opens a modal form (`inquire.js`) that saves each inquiry to the "Tesseract Website Inquiries" Google Sheet through an Apps Script web app. The links fall back to `mailto:connect@tesseract.city`.

## Deploy (Vercel)
1. Push this folder (including `_ds/`, `assets/`, `support.js`) to `edwardwest/tesseract` on `main`.
2. Vercel → New Project → import the repo → Framework preset "Other", no build command, output directory `.`.
3. Project → Domains → add `tesseract.city` and `www.tesseract.city`, then update DNS at the registrar.

All images and the homepage film are self-hosted in `assets/site/` — nothing depends on Webflow.
