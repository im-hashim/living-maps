import { waterLevels } from '../../../_shared/us/coops.ts';

/** Lake Michigan's level at Holland, on NOAA's gauge (position from NOAA's station list, to about 200 m). */
export default waterLevels('water-levels', [
  { station: 9087031, label: 'Lake Michigan at Holland', lat: 42.7672, lon: -86.2142 },
]);
