interface ApiOptions {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
  body?: object
}

// Defaults to this app's own origin, which next.config.ts forwards to the
// backend. Set NEXT_PUBLIC_API_URL only to call a backend directly.
const API_URL = process.env.NEXT_PUBLIC_API_URL || "/api/v1"

const LOGIN_ROUTE = "/login"
let isHandlingUnauthorized = false

const isAuthEndpoint = (endpoint: string) => endpoint.startsWith("auth/")

const handleUnauthorized = async () => {
  if (typeof window === "undefined" || isHandlingUnauthorized) return

  isHandlingUnauthorized = true

  try {
    // Use raw fetch to avoid recursive calls to api().
    await fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      credentials: "include",
    }).catch(() => undefined)
  } finally {
    if (window.location.pathname !== LOGIN_ROUTE) {
      window.location.replace(LOGIN_ROUTE)
    }
    isHandlingUnauthorized = false
  }
}

export const api = async <T extends object>(endpoint: string, options: ApiOptions): Promise<T> => {
  const { method, body } = options

  const url = `${API_URL}/${endpoint}`
  const res = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: body ? JSON.stringify(body) : undefined,
  })

  if ((res.status === 401 || res.status === 403) && !isAuthEndpoint(endpoint)) {
    await handleUnauthorized()
  }

  if (!res.ok) {
    const error = await res.json().catch(() => ({}))
    throw new Error(error.message || `HTTP ${res.status}`)
  }

  const contentType = res.headers.get("content-type") ?? ""
  if (!contentType.includes("application/json")) {
    return {} as T
  }

  return res.json() as T
}
