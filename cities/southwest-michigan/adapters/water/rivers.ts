import { usgsRivers } from '../../../_shared/us/usgs.ts';

/** River gauges from USGS (positions from each USGS site page, to about 200 m). */
export default usgsRivers('rivers', [
  { site: '04119000', label: 'Grand River at Grand Rapids', lat: 42.9645, lon: -85.6764 },
  { site: '04113000', label: 'Grand River at Lansing', lat: 42.7503, lon: -84.5553 },
  { site: '04112500', label: 'Red Cedar River at East Lansing', lat: 42.7275, lon: -84.4781 },
  { site: '04106000', label: 'Kalamazoo River at Comstock', lat: 42.2856, lon: -85.5136 },
  { site: '04101500', label: 'St. Joseph River at Niles', lat: 41.8292, lon: -86.2597 },
]);
