# A city's live server on Render (free)

The map is on Cloudflare Pages (docs/CLOUDFLARE.md). The live layers (trains, buses, planes, weather) come from a small
server. `render.yaml` describes one free Render web service per city for it: Madinah, Makkah and Jeddah, Qatar,
Hyderabad, Detroit, and one for each of Michigan's four regions (a server runs one city at a time).
Render's 750 free hours a month are shared by all of them; a sleeping service uses none.

## Steps (once)

1. Sign in at render.com with GitHub.
2. **New → Blueprint**, pick this repository, branch `main`. Render reads `render.yaml` and shows the services.
3. **Apply**. The first build takes a few minutes. When the service shows **Live**, copy its address
   (`https://living-madinah.onrender.com`; Render adds letters if the name is taken) and send it back.
4. Each address goes into `deploy/pages/live.json` under its Pages project's name (`living-michigan/<region>` for
   a region), and the site is published again (no new bake). After adding services to render.yaml later, open the
   Blueprint in Render and choose **Manual sync**. From then on the page's `/api/` requests reach the server.

## What to expect

- A free service sleeps after 15 minutes with no visitors. The first visit after that waits about a minute while it
  wakes; until then the page shows the map and says its live data is offline.
- The disk is not kept between restarts, so recent history starts empty after each one and fills again as it polls.
- It rebuilds only when files it uses change (`buildFilter` in render.yaml).
- To add a city, copy its block in `render.yaml` with a new `name`, `CITY` and the city's folder in `buildFilter`.
