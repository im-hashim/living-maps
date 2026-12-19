import { nwsAlerts } from '../../../_shared/us/nws.ts';

/** NWS alerts for the counties of the northern Lower Peninsula (Gaylord, Grand Rapids and Detroit offices) and Lakes Michigan and Huron, and NWS Gaylord's storm reports. */
export default nwsAlerts({ wfo: 'APX', areas: ['MI', 'LM', 'LH'], counties: ['026017', '026111', '026073', '026107', '026123', '026127', '026105', '026085', '026133', '026035', '026051', '026011', '026063', '026157', '026069', '026129', '026143', '026113', '026165', '026101', '026019', '026055', '026079', '026039', '026135', '026001', '026007', '026119', '026137', '026009', '026089', '026029', '026047', '026031', '026141', '026145', '026097'] });
