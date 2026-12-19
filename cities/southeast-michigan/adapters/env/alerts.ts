import { nwsAlerts } from '../../../_shared/us/nws.ts';

/** NWS Detroit/Pontiac (DTX) alerts for Washtenaw, Wayne and Oakland counties, and its storm reports. */
export default nwsAlerts({ wfo: 'DTX', areas: ['MI'], counties: ['026161', '026163', '026125'] });
