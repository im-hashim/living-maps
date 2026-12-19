import { nwsAlerts } from '../../../_shared/us/nws.ts';

/** NWS alerts for the counties the region covers (NWS Grand Rapids and Northern Indiana) and Lake Michigan, and NWS Grand Rapids' storm reports. */
export default nwsAlerts({ wfo: 'GRR', areas: ['MI', 'LM'], counties: ['026081', '026139', '026121', '026005', '026159', '026021', '026027', '026149', '026077', '026025', '026023', '026015', '026045', '026065', '026067', '026037', '026117', '026123', '026075', '026059', '026057'] });
