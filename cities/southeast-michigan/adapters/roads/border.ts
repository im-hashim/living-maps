import { cbpWaits } from '../../../_shared/us/cbp.ts';
import { cbsaWaits } from '../../../_shared/ca/cbsa.ts';

/** Waits at the three Windsor crossings and the Blue Water Bridge, both ways (positions as in Living Detroit; Blue Water plazas read from the map, to about 200 m). */
export default [
  cbpWaits({
    '380002': { label: 'Detroit–Windsor Tunnel', lat: 42.3290, lon: -83.0441 },
    '380001': { label: 'Ambassador Bridge', lat: 42.3170, lon: -83.0750 },
    '380102': { label: 'Gordie Howe Bridge', lat: 42.2960, lon: -83.1060 },
    '380201': { label: 'Blue Water Bridge', lat: 42.9990, lon: -82.4310 },
  }),
  cbsaWaits({
    'Windsor and Detroit Tunnel': { label: 'Detroit–Windsor Tunnel', lat: 42.3156, lon: -83.0362 },
    'Ambassador Bridge': { label: 'Ambassador Bridge', lat: 42.3013, lon: -83.0659 },
    'Gordie Howe International Bridge': { label: 'Gordie Howe Bridge', lat: 42.2755, lon: -83.0898 },
    'Blue Water Bridge': { label: 'Blue Water Bridge', lat: 42.9940, lon: -82.4140 },
  }),
];
