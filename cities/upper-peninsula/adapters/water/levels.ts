import { waterLevels } from '../../../_shared/us/coops.ts';

/** Lake Superior, the St. Marys River and Lake Michigan on NOAA's gauges (positions from NOAA's station list, to about 200 m). */
export default waterLevels('water-levels', [
  { station: 9099018, label: 'Lake Superior at Marquette', lat: 46.5458, lon: -87.3786 },
  { station: 9076070, label: 'St. Marys River at Sault Ste. Marie', lat: 46.5000, lon: -84.3400 },
  { station: 9087096, label: 'Green Bay at Port Inland', lat: 45.9700, lon: -85.8700 },
]);
