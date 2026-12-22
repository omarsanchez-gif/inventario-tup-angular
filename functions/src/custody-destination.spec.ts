import { it, expect } from 'vitest';
import { requireDestination } from './custody-destination.js';
it('CA-15 CA-20 checks every physical destination and distinguishes empty from global', () => {
  expect(() => requireDestination(null, 'c')).not.toThrow();
  expect(() => requireDestination(['a', 'b'], 'b')).not.toThrow();
  for (const ids of [[], ['b']]) expect(() => requireDestination(ids, 'a')).toThrow();
  expect(() => requireDestination(null, 'r/x')).toThrow();
});
