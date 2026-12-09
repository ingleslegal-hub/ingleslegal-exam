# share.ingleslegal.com

Each passed exam report gets a personal result page at `https://share.ingleslegal.com/r/{ReportID}`.
When someone shares that link on LinkedIn, WhatsApp or by email, the preview shows the candidate's own
score card. The page shows the score by area, a "Take the free exam" button and "Invite a colleague" buttons.

`_worker.js` is the whole service. It runs on Cloudflare Pages (free plan) in advanced mode.

## How it works

1. When the result appears, the exam page draws the 1200x627 card and posts it to `/api/card` together with the
   report details and a random token that only that browser knows. The service keeps both in the `CARDS` KV
   namespace (key `r:{id}`, with the token's SHA-256). The page is ready in a second or two.
2. A later upload for the same report (a new name choice) must bring the same token.
3. In parallel, the page registers the report with Apps Script for the Certificates sheet, the verify page and
   the email. Nobody waits for it.
4. `/r/{id}` serves the page from KV. Reports issued before this fast path are read from Apps Script (`?share=ID`).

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
