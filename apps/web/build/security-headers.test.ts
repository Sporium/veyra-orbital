import { describe, expect, it } from 'vitest';
import { buildCsp, securityHeaders, toHeadersFile, toNginxInclude } from './security-headers';

const hashes = { script: ["'sha256-AAA='"], style: ["'sha256-BBB='"] };

describe('security headers', () => {
  it('hash-gates inline script and style elements, no unsafe-inline for them', () => {
    const csp = buildCsp(hashes, 'https://api.example');
    expect(csp).toContain("script-src 'self' 'sha256-AAA='");
    expect(csp).toContain("style-src-elem 'self' 'sha256-BBB='");
    expect(csp).toContain("connect-src 'self' https://api.example");
    expect(csp).not.toMatch(/script-src[^;]*unsafe-inline/);
  });
  it('renders the same set for _headers and nginx', () => {
    const h = securityHeaders(hashes, 'http://localhost:3001');
    expect(toHeadersFile(h)).toMatch(/^\/\*\n {2}Content-Security-Policy: /);
    expect(toNginxInclude(h)).toContain('add_header X-Content-Type-Options "nosniff" always;');
  });
});
