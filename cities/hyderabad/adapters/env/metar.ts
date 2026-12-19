import { metar } from '../../../_shared/metar.ts';

/** Observed weather at Rajiv Gandhi International (VOHS) and Begumpet (VOHY), beside the engine's model weather. */
export default metar(['VOHS', 'VOHY'], { VOHS: 'Rajiv Gandhi International weather', VOHY: 'Begumpet weather' });
