"use client"

import { ThemeProvider as NextThemesProvider, type ThemeProviderProps } from "next-themes"
import { usePathname } from "next/navigation"

// Public pages are always dark. Forcing the theme leaves the saved choice alone,
// so the app still opens in whatever theme the user picked.
const DARK_ONLY_PATHS = ["/", "/login", "/privacy"]

export function ThemeProvider({ children, value, ...props }: ThemeProviderProps) {
  const pathname = usePathname()
  const forcedTheme = DARK_ONLY_PATHS.includes(pathname) ? "dark" : undefined
  const realValue: typeof value = { ...value, glass: "glass" }
  return (
    <>
      <style jsx>{`
        html.glass::before {
          content: "";
          position: fixed;
          inset: 0;
          background-color: #0b1020;
          background-image:
            radial-gradient(900px circle at 10% 10%, rgba(167, 139, 250, 0.32), transparent 50%),
            radial-gradient(800px circle at 90% 20%, rgba(34, 211, 238, 0.24), transparent 45%),
            radial-gradient(900px circle at 50% 110%, rgba(52, 211, 153, 0.2), transparent 55%);
          background-attachment: fixed;
          z-index: -1;
        }
      `}</style>
      <NextThemesProvider {...props} value={realValue} forcedTheme={forcedTheme}>
        {children}
      </NextThemesProvider>
    </>
  )
}
