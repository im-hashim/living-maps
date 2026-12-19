// Cloudflare Pages Function for a site that holds several regions, each under its own path (/southeast/, /northern/ ...):
// /<region>/api/... goes to that region's live server, API_ORIGIN_<REGION> (the path in capitals, "-" as "_"), as
// https://live-southeast.example.org. A region without one says its live layers are offline; the map still works.
export async function onRequest({ request, env, params }) {
  const key = 'API_ORIGIN_' + String(params.region).toUpperCase().replace(/[^A-Z0-9]/g, '_'), origin = env[key];
  if (!origin) return new Response(JSON.stringify({ error: 'offline', note: 'This region has no live server yet.' }), { status: 503, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  const u = new URL(request.url), rest = u.pathname.slice(`/${params.region}`.length), target = new URL(rest + u.search, origin);
  const init = { method: request.method, headers: request.headers, redirect: 'manual' };
  if (!['GET', 'HEAD'].includes(request.method)) init.body = request.body;
  const r = await fetch(target, init);
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: r.headers });
}
