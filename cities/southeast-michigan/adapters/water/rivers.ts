import { usgsRivers } from '../../../_shared/us/usgs.ts';

/** River gauges from USGS (positions from each USGS site page): the Huron at Ann Arbor and two on the Rouge. */
export default usgsRivers('rivers', [
  { site: '04174500', label: 'Huron River at Ann Arbor', lat: 42.2870, lon: -83.7338 },
  { site: '04166500', label: 'River Rouge at Detroit', lat: 42.3731, lon: -83.2547 },
  { site: '04168400', label: 'Lower River Rouge at Dearborn', lat: 42.3084, lon: -83.2527 },
]);
