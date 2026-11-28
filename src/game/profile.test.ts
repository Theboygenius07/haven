import { describe, expect, it } from 'vitest';
import { cleanName } from './profile';

describe('ruler names', () => {
  it('are short and plain, with a fallback', () => {
    expect(cleanName('  Seyi  ')).toBe('Seyi');
    expect(cleanName('<b>Hacker</b>!!')).toBe('bHackerb');
    expect(cleanName('A very very long name indeed')).toHaveLength(14);
    expect(cleanName('   ')).toBe('Ruler');
  });
});
