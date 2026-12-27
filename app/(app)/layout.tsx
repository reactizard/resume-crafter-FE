import { AppNavbar } from "@/components/app-navbar"
import { AppSidebar } from "@/components/app-sidebar"
import { UserProvider } from "@/components/user-provider"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Toaster } from "@/components/ui/sonner"
import "../globals.css"

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <>
      <UserProvider>
        <SidebarProvider>
          <AppSidebar />
          <SidebarInset className="min-w-0">
            <AppNavbar />
            <div className="bg-background min-h-screen px-3 py-8 sm:px-4 lg:px-6">
              <div className="mx-auto max-w-6xl">{children}</div>
            </div>
          </SidebarInset>
        </SidebarProvider>
      </UserProvider>
      <Toaster />
    </>
  )
}
