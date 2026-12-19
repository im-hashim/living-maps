import { describe, expect, it } from 'vitest';
import { keyed } from '../server/src/adapters/transit/gtfs-rt.ts';
import { check } from '../shared/city.ts';
import { readFileSync } from 'node:fs';

// A GTFS-realtime feed that hands out keys (Swiftly, for one) takes it from the environment, never from city.json.
describe('keyed transit feeds', () => {
  const u = 'https://api.example.org/rt/vehicles?format=pb';
  it('asks without a key when none is set', () => expect(keyed(u)).toEqual([u, {}]));
  it('puts the key in the Authorization header by default', () => expect(keyed(u, 'k1')).toEqual([u, { headers: { Authorization: 'k1' } }]));
  it('puts the key in another header when asked', () => expect(keyed(u, 'k1', 'x-api-key')).toEqual([u, { headers: { 'x-api-key': 'k1' } }]));
  it('puts the key in the query for "?name"', () => expect(keyed(u, 'a b', '?api_key')[0]).toBe('https://api.example.org/rt/vehicles?format=pb&api_key=a+b'));
  it('takes only an environment variable name as the key', () => {
    const base = JSON.parse(readFileSync(new URL('../cities/seattle/city.json', import.meta.url), 'utf8'));
    const ok = (t: object) => { try { check({ ...base, transit: [{ id: 'x', name: 'X', vehicles: u, ...t }] }, 'seattle'); return true; } catch { return false; } };
    expect(ok({})).toBe(true);
    expect(ok({ key: 'SWIFTLY_API_KEY', keyIn: 'Authorization' })).toBe(true);
    expect(ok({ key: 'abc123-secret' })).toBe(false);
  });
});
