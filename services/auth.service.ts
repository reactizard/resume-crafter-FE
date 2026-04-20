import { api } from "./api"

export interface LoginCredentials {
  email: string
  password: string
}

export interface User {
  id: string
  name: string
  email: string
  role: string
}

export interface AuthResponse extends Response {
  status: number
  user: User
}

export const authService = {
  login: async (credentials: LoginCredentials): Promise<User> => {
    const response = await api<User>("auth/login", {
      method: "POST",
      body: credentials,
    })

    return response
  },
  logout: async () => {
    await api<Record<string, never>>("auth/logout", {
      method: "POST",
    })
  },
}
