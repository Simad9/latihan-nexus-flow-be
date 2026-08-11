import { describe, expect, test } from 'bun:test';
import { generateSlug } from '../../src/utils/slug';

describe('Util: slug.ts', () => {
  test('generateSlug converts strings to clean URL slugs', () => {
    expect(generateSlug('Hello World')).toBe('hello-world');
    expect(generateSlug('  Nodewave Core API   ')).toBe('nodewave-core-api');
    expect(generateSlug('Special @#$% Characters!')).toBe('special-characters');
    expect(generateSlug('Multi---Dash---Cleanup')).toBe('multi-dash-cleanup');
    expect(generateSlug('')).toBe('project');
  });
});
