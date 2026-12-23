export const config = {
  apiUrl: (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:3001/api' : '/api')).replace(/\/$/, ''),
  recaptchaSiteKey: import.meta.env.VITE_RECAPTCHA_SITE_KEY || '',
  /**
   * Demo mode: the shop runs on built-in data (src/demo) with no API or
   * database, to show it to the shop owner. On by default; set
   * VITE_DEMO_MODE=off once the API and Supabase are connected.
   */
  demo: (import.meta.env.VITE_DEMO_MODE ?? 'on') !== 'off',
} as const
