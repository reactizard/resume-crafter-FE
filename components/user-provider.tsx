"use client"

import { createContext, useContext, useEffect, useState } from "react"

import { authService, type User } from "@/services/auth.service"

interface UserContextValue {
  user: User | null
  setUser: (user: User) => void
  isLoading: boolean
}

const UserContext = createContext<UserContextValue | null>(null)

// Fetches the signed-in user once and shares it across the app shell (sidebar,
// account page). `setUser` lets the account page reflect edits live without a
// refetch. Failures are silent — the shell still renders; the api() wrapper
// already redirects to /login on 401.
export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const current = await authService.getCurrentUser()
        if (!cancelled) setUser(current)
      } catch {
        // Non-fatal — leave user null.
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <UserContext.Provider value={{ user, setUser, isLoading }}>{children}</UserContext.Provider>
  )
}

export function useCurrentUser(): UserContextValue {
  const ctx = useContext(UserContext)
  if (!ctx) {
    throw new Error("useCurrentUser must be used within a UserProvider")
  }
  return ctx
}
