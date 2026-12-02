import { describe, expect, it } from 'vitest';
import { resolveClientIp } from '../lib/client-ip';

const socketAddress = '10.0.0.9';

describe('resolveClientIp', () => {
  it('takes the last entry behind one trusted proxy', () => {
    expect(resolveClientIp({ forwardedFor: '203.0.113.7', socketAddress, hops: 1 })).toBe(
      '203.0.113.7',
    );
  });

  it('ignores spoofed left-most entries', () => {
    const forwardedFor = '1.1.1.1, 2.2.2.2, 203.0.113.7';
    expect(resolveClientIp({ forwardedFor, socketAddress, hops: 1 })).toBe('203.0.113.7');
  });

  it('counts hops from the right behind two proxies', () => {
    const forwardedFor = '6.6.6.6, 203.0.113.7, 198.51.100.2';
    expect(resolveClientIp({ forwardedFor, socketAddress, hops: 2 })).toBe('203.0.113.7');
  });

  it('uses the socket address when no proxy is trusted, even if the header is set', () => {
    expect(resolveClientIp({ forwardedFor: '1.1.1.1', socketAddress, hops: 0 })).toBe(
      socketAddress,
    );
  });

  it('falls back to the socket address when the header is missing or too short', () => {
    expect(resolveClientIp({ forwardedFor: undefined, socketAddress, hops: 1 })).toBe(
      socketAddress,
    );
    expect(resolveClientIp({ forwardedFor: '', socketAddress, hops: 1 })).toBe(socketAddress);
    expect(resolveClientIp({ forwardedFor: '1.1.1.1', socketAddress, hops: 2 })).toBe(
      socketAddress,
    );
  });

  it('reports "unknown" when nothing is available and unwraps IPv4-mapped addresses', () => {
    expect(resolveClientIp({ forwardedFor: null, socketAddress: undefined, hops: 0 })).toBe(
      'unknown',
    );
    expect(resolveClientIp({ forwardedFor: null, socketAddress: '::ffff:10.0.0.1', hops: 0 })).toBe(
      '10.0.0.1',
    );
  });
});
