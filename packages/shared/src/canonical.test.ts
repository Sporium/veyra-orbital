import { describe, expect, it } from 'vitest';
import { canonicalJson } from './canonical';

describe('canonicalJson', () => {
  it('ignores key order at every depth', () => {
    const a = { b: 1, a: { d: [1, { z: 1, y: 2 }], c: 'x' } };
    const b = { a: { c: 'x', d: [1, { y: 2, z: 1 }] }, b: 1 };
    expect(canonicalJson(a)).toBe(canonicalJson(b));
    expect(canonicalJson(a)).toBe('{"a":{"c":"x","d":[1,{"y":2,"z":1}]},"b":1}');
  });

  it('drops undefined properties but keeps null and empty strings', () => {
    expect(canonicalJson({ a: undefined, b: null, c: '' })).toBe('{"b":null,"c":""}');
  });

  it('preserves array order', () => {
    expect(canonicalJson([2, 1])).not.toBe(canonicalJson([1, 2]));
  });

  it('is stable for primitives', () => {
    expect(canonicalJson('é')).toBe('"é"');
    expect(canonicalJson(undefined)).toBe('null');
  });
});
