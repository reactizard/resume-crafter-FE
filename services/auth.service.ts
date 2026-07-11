import { api } from "./api"

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegisterCredentials {
  name: string
  email: string
  password: string
}

export interface User {
  id: string
  name: string
  email: string
  role: string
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
  login: async (credentials: LoginCredentials): Promise<User> => {
    const response = await api<AuthEnvelope>("auth/login", {
      method: "POST",
      body: credentials,
    })
    return response.data.user
  },

  register: async (credentials: RegisterCredentials): Promise<User> => {
    const response = await api<AuthEnvelope>("auth/register", {
      method: "POST",
      body: credentials,
    })
    return response.data.user
  },

  // `credential` is the Google ID token from the "Sign in with Google" button.
  // The backend verifies it and sets the same httpOnly `jwt` cookie as
  // email/password login, so nothing else in the client changes.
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

  logout: async () => {
    await api<Record<string, never>>("auth/logout", {
      method: "POST",
    })
  },
}
