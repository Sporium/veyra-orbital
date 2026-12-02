import type { Context } from 'hono';
import type { AppEnv } from '../types';

export interface ClientIpInput {
  forwardedFor: string | null | undefined;
  socketAddress: string | null | undefined;
  /** Number of trusted reverse proxies in front of the API. */
  hops: number;
}

function clean(address: string): string {
  const trimmed = address.trim().slice(0, 64);
  return trimmed.toLowerCase().startsWith('::ffff:') ? trimmed.slice(7) : trimmed;
}

/**
 * Each trusted proxy appends the address it received the request from, so the real client sits
 * `hops` entries from the right. Entries further left are client-supplied and never trusted. With
 * no trusted proxy, or a header shorter than the hop count, the socket address is used.
 */
export function resolveClientIp({ forwardedFor, socketAddress, hops }: ClientIpInput): string {
  const fallback = socketAddress ? clean(socketAddress) : 'unknown';
  if (hops <= 0 || !forwardedFor) return fallback;
  const entries = forwardedFor
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
  const picked = entries[entries.length - hops];
  return picked ? clean(picked) : fallback;
}

export function clientIpOf(c: Context<AppEnv>, hops: number): string {
  return resolveClientIp({
    forwardedFor: c.req.header('x-forwarded-for'),
    socketAddress: c.env?.incoming?.socket?.remoteAddress,
    hops,
  });
}
