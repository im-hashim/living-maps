import { waterLevels } from '../../../_shared/us/coops.ts';

/** Lake Michigan and Lake Huron levels on NOAA's gauges (positions from NOAA's station list, to about 200 m). */
export default waterLevels('water-levels', [
  { station: 9087023, label: 'Lake Michigan at Ludington', lat: 43.9473, lon: -86.4412 },
  { station: 9075080, label: 'Straits of Mackinac at Mackinaw City', lat: 45.7772, lon: -84.7253 },
  { station: 9075035, label: 'Saginaw Bay at Essexville', lat: 43.6400, lon: -83.8467 },
  { station: 9075014, label: 'Lake Huron at Harbor Beach', lat: 43.8461, lon: -82.6431 },
]);
