/**
 * Security headers derived from the build: the CSP lists the sha256 of the two inline blocks the
 * prerender plugin injects (head script, boot css), so no 'unsafe-inline' is needed for either.
 * Emitted as dist/_headers (Cloudflare Pages / Netlify) and dist/security-headers.inc (nginx).
 */
export interface CspHashes {
  script: readonly string[];
  style: readonly string[];
}

export function buildCsp(hashes: CspHashes, apiOrigin: string): string {
  const style = ["'self'", ...hashes.style].join(' ');
  return [
    "default-src 'self'",
    `script-src 'self' ${hashes.script.join(' ')}`,
    `style-src ${style}`,
    `style-src-elem ${style}`,
    // The static hero carries a few style="" attributes; element styles stay hash-gated.
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self' ${apiOrigin}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

export function securityHeaders(hashes: CspHashes, apiOrigin: string): Record<string, string> {
  return {
    'Content-Security-Policy': buildCsp(hashes, apiOrigin),
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'X-Content-Type-Options': 'nosniff',
  };
}

export function toHeadersFile(h: Record<string, string>): string {
  return `/*\n${Object.entries(h)
    .map(([k, v]) => `  ${k}: ${v}`)
    .join('\n')}\n`;
}

/** add_header lines, included in every nginx location (add_header does not inherit once a location sets its own). */
export function toNginxInclude(h: Record<string, string>): string {
  return `${Object.entries(h)
    .map(([k, v]) => `add_header ${k} "${v.replace(/"/g, '\\"')}" always;`)
    .join('\n')}\n`;
}
