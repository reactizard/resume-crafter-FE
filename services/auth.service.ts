import { api } from "./api"

export interface User {
  id: string
  name: string
  email: string
  role: string
}

export interface UpdateProfilePayload {
  name: string
}

// Backend wraps auth payloads as { status, data: { user, token } }. Auth is
// cookie-based (httpOnly `jwt`), so the client never needs the token itself —
// we only surface the user.
interface AuthEnvelope {
  status: string
  data: { user: User; token: string }
}

interface MeEnvelope {
  status: string
  data: { user: User }
}

export const authService = {
  // `credential` is the Google ID token from the "Sign in with Google" button.
  // The backend verifies it, creates the account on first use, and sets the
  // httpOnly `jwt` cookie.
  loginWithGoogle: async (credential: string): Promise<User> => {
    const response = await api<AuthEnvelope>("auth/google", {
      method: "POST",
      body: { credential },
    })
    return response.data.user
  },

  getCurrentUser: async (): Promise<User> => {
    const response = await api<MeEnvelope>("auth/me", { method: "GET" })
    return response.data.user
  },

  updateProfile: async (payload: UpdateProfilePayload): Promise<User> => {
    const response = await api<MeEnvelope>("auth/me", {
      method: "PATCH",
      body: payload,
    })
    return response.data.user
  },

  logout: async () => {
    await api<Record<string, never>>("auth/logout", {
      method: "POST",
    })
  },
}
