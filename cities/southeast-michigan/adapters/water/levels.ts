import { waterLevels } from '../../../_shared/us/coops.ts';

/** NOAA water levels from the St. Clair River's head to western Lake Erie (positions from NOAA's station list). */
export default waterLevels('water-levels', [
  { station: 9014098, label: 'St. Clair River at Fort Gratiot', lat: 43.0069, lon: -82.4225 },
  { station: 9034052, label: 'Lake St. Clair at St. Clair Shores', lat: 42.4732, lon: -82.8793 },
  { station: 9044049, label: 'Detroit River at Windmill Point', lat: 42.3578, lon: -82.9300 },
  { station: 9044036, label: 'Detroit River at Fort Wayne', lat: 42.2989, lon: -83.0926 },
  { station: 9044030, label: 'Detroit River at Wyandotte', lat: 42.2023, lon: -83.1475 },
  { station: 9063090, label: 'Lake Erie at Fermi Power Plant', lat: 41.9600, lon: -83.2567 },
]);
