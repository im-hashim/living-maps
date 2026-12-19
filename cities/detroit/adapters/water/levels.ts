import { waterLevels } from '../../../_shared/us/coops.ts';

/** The Detroit River from its head at Windmill Point to Wyandotte, and Lake St. Clair, on NOAA's gauges (positions from NOAA's station list). */
export default waterLevels('water-levels', [
  { station: 9044049, label: 'Detroit River at Windmill Point', lat: 42.3578, lon: -82.9300 },
  { station: 9044036, label: 'Detroit River at Fort Wayne', lat: 42.2989, lon: -83.0926 },
  { station: 9044030, label: 'Detroit River at Wyandotte', lat: 42.2023, lon: -83.1475 },
  { station: 9034052, label: 'Lake St. Clair at St. Clair Shores', lat: 42.4732, lon: -82.8793 },
]);
