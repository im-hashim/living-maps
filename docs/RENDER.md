# A city's live server on Render (free)

The map is on Cloudflare Pages (docs/CLOUDFLARE.md). The live layers (trains, buses, planes, weather) come from a small
server. `render.yaml` describes one free Render web service per city for it. Today it lists Madinah.

## Steps (once)

1. Sign in at render.com with GitHub.
2. **New → Blueprint**, pick this repository, branch `main`. Render reads `render.yaml` and shows the services.
3. **Apply**. The first build takes a few minutes. When the service shows **Live**, copy its address
   (`https://living-madinah-live.onrender.com` or similar) and send it back.
4. That address goes into `deploy/pages/live.json` under the Pages project's name, and the site is published again
   (no new bake). From then on the page's `/api/` requests reach the server.

## What to expect

- A free service sleeps after 15 minutes with no visitors. The first visit after that waits about a minute while it
  wakes; until then the page shows the map and says its live data is offline.
- The disk is not kept between restarts, so recent history starts empty after each one and fills again as it polls.
- It rebuilds only when files it uses change (`buildFilter` in render.yaml).
- To add a city, copy its block in `render.yaml` with a new `name`, `CITY` and the city's folder in `buildFilter`.
