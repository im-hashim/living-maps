import { usgsRivers } from '../../../_shared/us/usgs.ts';

/** River gauges from USGS (positions from each USGS site page, to about 1 km). */
export default usgsRivers('rivers', [
  { site: '04040000', label: 'Ontonagon River near Rockland', lat: 46.7186, lon: -89.2072 },
  { site: '04040500', label: 'Sturgeon River near Alston', lat: 46.8247, lon: -88.6650 },
  { site: '04045500', label: 'Tahquamenon River near Paradise', lat: 46.5753, lon: -85.2700 },
  { site: '04059000', label: 'Escanaba River at Cornell', lat: 45.9089, lon: -87.2128 },
  { site: '04067500', label: 'Menominee River near McAllister', lat: 45.3256, lon: -87.6631 },
]);
