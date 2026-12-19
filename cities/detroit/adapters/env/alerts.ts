import { nwsAlerts } from '../../../_shared/us/nws.ts';

/** NWS Detroit/Pontiac (DTX) alerts for Wayne, Oakland and Macomb counties, Lake St. Clair and western Lake Erie, and its storm reports. */
export default nwsAlerts({ wfo: 'DTX', areas: ['MI', 'LC', 'LE'], counties: ['026163', '026125', '026099'] });
