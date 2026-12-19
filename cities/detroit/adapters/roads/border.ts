import { cbpWaits } from '../../../_shared/us/cbp.ts';
import { cbsaWaits } from '../../../_shared/ca/cbsa.ts';

/**
 * Waits at the three crossings to Windsor, both ways. Into the U.S. (CBP) is shown at the Detroit plazas, into Canada
 * (CBSA) at the Windsor plazas. The Windsor positions are the Windsor-Essex fork's, read from OpenStreetMap
 * border_control nodes. The Detroit ones are placed by hand near each crossing's Detroit end, to about 200 m: replace
 * them with the border_control nodes from the baked OpenStreetMap layers once the bake has run (see TRACEABILITY.md, R11).
 */
export default [
  cbpWaits({
    '380002': { label: 'Detroit–Windsor Tunnel', lat: 42.3290, lon: -83.0441 },
    '380001': { label: 'Ambassador Bridge', lat: 42.3170, lon: -83.0750 },
    '380102': { label: 'Gordie Howe Bridge', lat: 42.2960, lon: -83.1060 },
  }),
  cbsaWaits({
    'Windsor and Detroit Tunnel': { label: 'Detroit–Windsor Tunnel', lat: 42.3156, lon: -83.0362 },
    'Ambassador Bridge': { label: 'Ambassador Bridge', lat: 42.3013, lon: -83.0659 },
    'Gordie Howe International Bridge': { label: 'Gordie Howe Bridge', lat: 42.2755, lon: -83.0898 },
  }),
];
