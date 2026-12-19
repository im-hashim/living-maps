// Cloudflare Pages Function: the page and its map are static files; everything under /api/ is passed to the city's live
// server (an API_ORIGIN project variable, or this project's entry in deploy/pages/live.json). Without one, or while it
// cannot be reached, the map still works and the page says its live data is offline. Each /api request counts toward
// the free plan's 100,000 a day; the map's files do not.
import { origin, proxy } from '../../live.js';

export const onRequest = ({ request, env }) => proxy(request, origin(request, env), new URL(request.url).pathname);
