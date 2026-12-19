# Publishing a city on Cloudflare Pages

Cloudflare Pages serves a city's page and map for free, with no limit on visitors. The map is baked on GitHub's runner,
packed to fit Pages, and published to its own address, `https://living-<city>.pages.dev`. The live layers (vehicles,
weather, alerts) come from the city's server (`npm start`), which keeps polling the feeds all day. Cloudflare's free
Workers cannot run it: a free Worker gets 10 ms of computing per request. So the server runs elsewhere, and Pages passes
`/api/` to it. Without a server the map still works and the live layers say they are offline.

## Limits that shape this

| Free plan | Limit | How it is handled |
|---|---|---|
| Files per Pages site | 20,000 | Tiles are packed: every tile of one kind in a square of tiles goes into one file. `tools/static-site.mjs` picks the smallest square that fits. |
| File size | 25 MiB | The packer refuses a larger file and says which. |
| Range requests | none (Pages sends the whole file) | The app reads a pack once and keeps the last few. |
| Worker requests | 100,000 a day | Only `/api/` goes through the Function in `deploy/pages/functions/`; the map's files do not count. |
| Deploys | 500 a month | The workflow runs only when started by hand. |

## Steps (once)

1. Make a free Cloudflare account at dash.cloudflare.com. No card is needed for Pages.
2. Copy the **Account ID**: in the dashboard, open **Workers & Pages**; it is shown on the right of that page.
3. Make an **API token**: **My Profile → API Tokens → Create Token → Create Custom Token**. Give it one permission,
   **Account → Cloudflare Pages → Edit**, for your account only. Create it and copy it; Cloudflare shows it once.
4. On GitHub, in this repository: **Settings → Secrets and variables → Actions → New repository secret**. Add
   `CLOUDFLARE_API_TOKEN` (the token) and `CLOUDFLARE_ACCOUNT_ID` (the ID).
5. The **Run workflow** button only appears once `.github/workflows/pages.yml` is on the default branch, `main`.

## Steps (each city or site)

1. **Actions → Deploy city site → Run workflow**, on `main`, and type a city's folder name (`detroit`) or a site's name
   (`michigan`). A large region takes one to three hours to bake.
2. A city is published as its own project, `living-<city>`, unless `deploy/pages/projects.json` names another
   (Makkah and Jeddah is `living-makkah`). A site in `deploy/sites/` bakes each of its regions in parallel, puts each
   under its own path, adds a front page with a map of them, and publishes them together: `michigan` becomes
   `living-michigan.pages.dev` with `/southeast/`, `/southwest/`, `/northern/` and `/upper-peninsula/`. Its regions share
   the 20,000 files, so each is packed to a quarter.
3. If the address `<project>.pages.dev` is taken by someone else's project, the run stops before publishing and says so;
   put another name in `deploy/pages/projects.json` (or the site's file) and run again.
4. Without the two secrets the run still bakes and packs everything, and keeps the folder as a download for a day.
5. To publish again without baking (after a change to the front page, `_headers` or the manifests), run it with
   **parts_from** set to the number of an earlier run for the same target from the last day (several, separated by
   commas, to combine them). For a site, **regions** bakes only the regions named, to be published with the others later. Each site also gets a
   `manifest.json` and open access to its tiles for other programs; see `docs/MANIFEST.md`.
6. A place too big to bake within GitHub's six hours on one runner: **Actions → Bake in pieces**, with the city or
   site, the region and how many runners share it. It keeps the result as a part; publish it with **parts_from** as
   in step 5, together with the runs that hold the site's other regions.

## The live server (optional)

Run the city's server on any computer that stays on (`CITY=<city> npm start`, or Docker as in `docs/DEPLOY.md`) and give
it a free Cloudflare Tunnel address, as `docs/DEPLOY.md` describes. Then, in the Pages project: **Settings → Variables
and Secrets → Add**, name `API_ORIGIN`, value the tunnel address (such as `https://live.example.org`), and run the
workflow again. For a site of regions, each region's server has its own variable, named after its path:
`API_ORIGIN_SOUTHEAST`, `API_ORIGIN_SOUTHWEST`, `API_ORIGIN_NORTHERN`, `API_ORIGIN_UPPER_PENINSULA`. Feeds that need a key take it from that server's `.env`, as before.
