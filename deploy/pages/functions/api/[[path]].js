// Cloudflare Pages Function: the page and its map are static files; everything under /api/ is passed to the city's live
// server, wherever it runs (API_ORIGIN, a project variable such as https://live.example.org). Without API_ORIGIN the map
// still works and the live layers say they are offline. Each /api request counts toward the free plan's 100,000 a day;
// the map's files do not.
export async function onRequest({ request, env }) {
  if (!env.API_ORIGIN) return new Response(JSON.stringify({ error: 'offline', note: 'This city has no live server yet.' }), { status: 503, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  const u = new URL(request.url), target = new URL(u.pathname + u.search, env.API_ORIGIN);
  const init = { method: request.method, headers: request.headers, redirect: 'manual' };
  if (!['GET', 'HEAD'].includes(request.method)) init.body = request.body;
  const r = await fetch(target, init);
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: r.headers });
}
