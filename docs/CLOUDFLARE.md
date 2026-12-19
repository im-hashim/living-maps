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

## Steps (each city)

1. **Actions → pages → Run workflow**. Pick the branch that holds the city and type its folder name, such as
   `southeast-michigan`. A large region takes one to three hours to bake.
2. The run's last step prints the address. If `living-<city>` was already taken on Pages, Cloudflare adds a few letters
   to it; run again with that address in **url** so the page names itself correctly.
3. Without the two secrets the run still bakes and packs the city, and keeps the folder as a download for a day.

## The live server (optional)

Run the city's server on any computer that stays on (`CITY=<city> npm start`, or Docker as in `docs/DEPLOY.md`) and give
it a free Cloudflare Tunnel address, as `docs/DEPLOY.md` describes. Then, in the Pages project: **Settings → Variables
and Secrets → Add**, name `API_ORIGIN`, value the tunnel address (such as `https://live.example.org`), and run the
workflow again. Feeds that need a key take it from that server's `.env`, as before.
