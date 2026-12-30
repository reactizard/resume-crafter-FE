import type { NextConfig } from "next"

// Origin of the backend, e.g. https://resume-crafter-api.onrender.com (no path).
const backendUrl = process.env.BACKEND_URL?.replace(/\/+$/, "")

if (process.env.VERCEL && !backendUrl) {
  throw new Error("Set BACKEND_URL in the Vercel project: without it, every API call would 404.")
}

if (process.env.VERCEL && !process.env.NEXT_PUBLIC_CONTACT_EMAIL) {
  throw new Error(
    "Set NEXT_PUBLIC_CONTACT_EMAIL in the Vercel project: the privacy policy shows it."
  )
}

const nextConfig: NextConfig = {
  // Serve the API from this app's own origin, so the login cookie is
  // first-party and browsers that block third-party cookies still work.
  async rewrites() {
    if (!backendUrl) return []
    return [{ source: "/api/v1/:path*", destination: `${backendUrl}/api/v1/:path*` }]
  },
}

export default nextConfig
