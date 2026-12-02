// Vollständige App-URL inkl. Unterpfad (z. B. GitHub Pages) für Supabase-Redirects.
export function appRedirectUrl(loc = window.location) {
  const override = import.meta.env.VITE_SITE_URL
  if (override) return override
  const path = loc.pathname.replace(/index\.html$/, '')
  const withSlash = path.endsWith('/') ? path : `${path}/`
  return loc.origin + withSlash
}
