// Shared by the Pages Functions: find a project's live server and pass /api requests to it.
import LIVE from './live.json';

const offline = (note) => new Response(JSON.stringify({ error: 'offline', note }), { status: 503, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
/** the Pages project a request was made to: living-madinah for living-madinah.pages.dev and its preview addresses */
export const project = (host) => { const p = host.split('.'); return p.length >= 3 && p.slice(-2).join('.') === 'pages.dev' ? p[p.length - 3] : ''; };
/** the live server for this project, or region of it: a variable in the project first, then deploy/pages/live.json */
export function origin(request, env, region) {
  const key = region ? 'API_ORIGIN_' + region.toUpperCase().replace(/[^A-Z0-9]/g, '_') : 'API_ORIGIN', name = project(new URL(request.url).hostname);
  const o = env[key] || LIVE[region ? `${name}/${region}` : name] || '';
  return /^https:\/\/[a-z0-9.-]+(:\d+)?\/?$/i.test(o) ? o : '';
}
/** pass the request on; when there is no server, or it cannot be reached, say the live data is offline */
export async function proxy(request, base, rest) {
  if (!base) return offline('This city has no live server yet.');
  const u = new URL(request.url), init = { method: request.method, headers: request.headers, redirect: 'manual' };
  if (!['GET', 'HEAD'].includes(request.method)) init.body = request.body;
  try {
    const r = await fetch(new URL(rest + u.search, base), init);
    // Render answers for a service that does not exist or is stopped itself, marked with x-render-routing
    if (r.status >= 400 && r.headers.get('x-render-routing')) return offline('The live server is not running just now.');
    return new Response(r.body, { status: r.status, statusText: r.statusText, headers: r.headers });
  } catch { return offline('The live server cannot be reached just now.'); }
}
