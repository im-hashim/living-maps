import { usgsRivers } from '../../../_shared/us/usgs.ts';

/** River gauges from USGS (positions from each USGS site page, to about 100 m). */
export default usgsRivers('rivers', [
  { site: '04174500', label: 'Huron River at Ann Arbor', lat: 42.2870, lon: -83.7338 },
  { site: '04166500', label: 'River Rouge at Detroit', lat: 42.3731, lon: -83.2547 },
  { site: '04168400', label: 'Lower River Rouge at Dearborn', lat: 42.3084, lon: -83.2527 },
  { site: '04148500', label: 'Flint River near Flint', lat: 43.0389, lon: -83.7722 },
  { site: '04157005', label: 'Saginaw River at Saginaw', lat: 43.4214, lon: -83.9522 },
  { site: '04165500', label: 'Clinton River at Mount Clemens', lat: 42.5959, lon: -82.9088 },
  { site: '04176500', label: 'River Raisin near Monroe', lat: 41.9606, lon: -83.5311 },
]);
