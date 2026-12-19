import { metar } from '../../../_shared/metar.ts';

/** Observed weather at Hamad International (OTHH) and Doha's older airfield (OTBD), beside the engine's model weather. */
export default metar(['OTHH', 'OTBD'], { OTHH: 'Hamad International weather', OTBD: 'Doha airfield weather' });
