/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API origin, e.g. https://api.example.com (no trailing slash, no /api). Default http://localhost:3001. */
  readonly VITE_API_URL?: string;
  /** `off` ships the calm site: the fx chunk is removed from the bundle. */
  readonly VITE_FX?: 'on' | 'off';
  /** Public origin for canonical and OG tags. */
  readonly VITE_SITE_URL?: string;
}
