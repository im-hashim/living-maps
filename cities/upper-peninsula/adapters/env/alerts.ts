import { nwsAlerts } from '../../../_shared/us/nws.ts';

/** NWS alerts for the Upper Peninsula's counties and the Wisconsin and Minnesota counties in the box, Lakes Superior, Michigan and Huron, and NWS Marquette's storm reports. */
export default nwsAlerts({ wfo: 'MQT', areas: ['MI', 'WI', 'MN', 'LS', 'LM', 'LH'], counties: ['027031', '026053', '026131', '026061', '026083', '026013', '026071', '026043', '026109', '026103', '026003', '026041', '026153', '026095', '026033', '026097', '055051', '055125', '055041', '055037', '055075', '055085', '055099', '055003', '055083', '055067', '055069'] });
