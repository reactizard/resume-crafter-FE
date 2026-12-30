import { NextResponse, type NextRequest } from "next/server"

// Signed-in visitors skip the landing page. This only checks that the login
// cookie exists: the backend still verifies it, and an expired one sends the
// user from /dashboard to /login through services/api.ts.
export function proxy(request: NextRequest) {
  if (request.cookies.has("jwt")) {
    return NextResponse.redirect(new URL("/dashboard", request.url))
  }
  return NextResponse.next()
}

export const config = { matcher: "/" }
