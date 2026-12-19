import { usgsRivers } from '../../../_shared/us/usgs.ts';

/** River gauges from USGS (positions from each USGS site page, to about 200 m). */
export default usgsRivers('rivers', [
  { site: '04136500', label: 'Au Sable River at Mio', lat: 44.6528, lon: -84.1311 },
  { site: '04124000', label: 'Manistee River near Sherman', lat: 44.4364, lon: -85.6986 },
  { site: '04121500', label: 'Muskegon River at Evart', lat: 43.8986, lon: -85.2553 },
  { site: '04156000', label: 'Tittabawassee River at Midland', lat: 43.6022, lon: -84.2350 },
]);
