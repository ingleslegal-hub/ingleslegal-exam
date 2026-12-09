# share.ingleslegal.com

Each passed exam report gets a personal result page at `https://share.ingleslegal.com/r/{ReportID}`.
When someone shares that link on LinkedIn, WhatsApp or by email, the preview shows the candidate's own
score card. The page shows the score by area, a "Take the free exam" button and "Invite a colleague" buttons.

`_worker.js` is the whole service. It runs on Cloudflare Pages (free plan) in advanced mode.

## How it works

1. The exam page registers the report with the Apps Script webhook (`type: "certificate"`), including a random
   token that only that browser knows (the sheet stores its SHA-256), the candidate's name choice and the score by area.
2. The exam page draws the 1200x627 card and posts it to `/api/card` with the token. The service checks the token
   against Apps Script (`?share=ID&token=...`) and keeps the image in the `CARDS` KV namespace.
3. `/r/{id}` reads the report from Apps Script (`?share=ID`, cached 5 minutes) and serves the page with
   Open Graph tags pointing to `/c/{id}.jpg`.

Name choice: full name, first name and last initial, or no name. Reports issued before this feature show
first name and last initial.

## Cloudflare setup (one time)

1. Workers & Pages, Create, Pages, Connect to Git: pick `ingleslegal-hub/ingleslegal-exam`, branch `main`.
   Framework preset: None. Build command: empty. Build output directory: `share-service`.
2. Storage & Databases, KV: create a namespace named `ingleslegal-cards`.
3. The Pages project, Settings, Bindings, Add, KV namespace: variable name `CARDS`, namespace `ingleslegal-cards`.
   Then Deployments, retry the latest deployment so the binding takes effect.
4. The Pages project, Custom domains, Set up a custom domain: `share.ingleslegal.com`.
5. At the DNS provider for ingleslegal.com, add a CNAME record: name `share`, value `<project>.pages.dev`.

Every merge to `main` redeploys the service automatically.
