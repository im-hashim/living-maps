import { gbfs } from '../../../_shared/gbfs.ts';

/** MoGo docks, from its GBFS 3.0 feed (listed in the Transitland atlas, read 19 December 2026). */
export default gbfs('mogo', 'https://detroit.publicbikesystem.net/customer/gbfs/v3.0/gbfs.json', 'https://mogodetroit.org/');
