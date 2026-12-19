/** Where the app is served from: "/" for a city at its own address, "/southeast/" for one region of a combined site
 * (vite's base, BASE_PATH at build time). The app's own files and its server are both under it. */
export const BASE: string = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
