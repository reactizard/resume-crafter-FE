// The site's public address, used for link previews, robots.txt and the sitemap.
// Vercel fills in VERCEL_PROJECT_PRODUCTION_URL, and switches it to the custom
// domain once one is added, so NEXT_PUBLIC_SITE_URL is only needed to override it.
const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (productionHost ? `https://${productionHost}` : "http://localhost:3001")
).replace(/\/+$/, "")

// Chrome Web Store listing. While unset, the landing page says "coming soon".
export const CHROME_STORE_URL = process.env.NEXT_PUBLIC_CHROME_STORE_URL

export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL
