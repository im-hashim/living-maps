# Shared feeds for this fork's cities

`cities/_shared/` is not a city: it has no `city.json`, the engine never loads it, and the city check skips it. It holds
feed *factories*: functions that take a few place-specific settings and return adapters. A city uses one by adding a
two-line file under its own `adapters/` folder, for example:

```ts
import { nwsAlerts } from '../../../_shared/us/nws.ts';
export default nwsAlerts({ wfo: 'DTX', areas: ['MI', 'LC', 'LE'], counties: ['026163', '026125', '026099'] });
```

Each city still keeps its own source record for every feed (`cities/<id>/registry/`), because terms are read per city.

| Folder | What is in it | Reused by |
|---|---|---|
| `us/` | NWS alerts and storm reports, NOAA CO-OPS water levels (Great Lakes datum, no tide), CBP border waits, FAA airport status | every US city here (Detroit, Ann Arbor) |
| `ca/` | CBSA border waits, Ontario 511 (key) | Detroit, for the Windsor side of its box |
| `in/` | India-wide feeds | every Indian city here (Hyderabad first) |
| `gbfs.ts` | Any GBFS bike or scooter share, versions 1 to 3 | any city |

Where a factory came from another Living Boston fork, its header says so. Living Boston and its forks are MIT licensed.
These are candidates to send upstream: the engine's own notes say US-wide feeds still live in Boston's folder.
