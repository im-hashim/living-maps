// Cloudflare Pages Function for a site that holds several regions, each under its own path (/southeast/, /northern/ ...):
// /<region>/api/... goes to that region's live server: an API_ORIGIN_<REGION> project variable (the path in capitals,
// "-" as "_"), or "<project>/<region>" in deploy/pages/live.json. Without one the map still works and says so.
import { origin, proxy } from '../../../live.js';

export const onRequest = ({ request, env, params }) => {
  const region = String(params.region);
  return proxy(request, origin(request, env, region), new URL(request.url).pathname.slice(`/${region}`.length));
};
