import { openaq } from '../../../_shared/openaq.ts';

/** Air quality monitors in the box, through OpenAQ. Dormant until OPENAQ_API_KEY is set. */
export default openaq(25);
