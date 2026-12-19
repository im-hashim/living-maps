import { nwsAlerts } from '../../../_shared/us/nws.ts';

/** NWS Detroit/Pontiac (DTX) alerts for Washtenaw County, and its storm reports. */
export default nwsAlerts({ wfo: 'DTX', areas: ['MI'], counties: ['026161'] });
