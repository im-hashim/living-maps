import { nwsAlerts } from '../../../_shared/us/nws.ts';

/** NWS Detroit/Pontiac (DTX) alerts for the counties the region covers, its lakes, and its storm reports. */
export default nwsAlerts({ wfo: 'DTX', areas: ['MI', 'LC', 'LE', 'LH'], counties: ['026161', '026163', '026125', '026099', '026093', '026049', '026087', '026147', '026115', '026091', '026145', '026155', '026157', '026151', '026075', '026065'] });
