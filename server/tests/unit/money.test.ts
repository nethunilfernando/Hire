import { describe, expect, it } from 'vitest';
import { platformFee } from '../../src/utils/money.js';
import { slugify } from '../../src/utils/slug.js';

describe('platformFee', () => {
  it('takes the configured percentage, rounded to whole cents', () => {
    expect(platformFee(10000)).toBe(1000);
    expect(platformFee(1555)).toBe(156);
  });
});

describe('slugify', () => {
  it('makes URL-safe slugs', () => {
    expect(slugify('Tech & IT')).toBe('tech-and-it');
    expect(slugify('  Home Services ')).toBe('home-services');
  });
});
