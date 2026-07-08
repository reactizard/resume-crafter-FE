"use client"
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Eye,
  FileStack,
  FileTerminal,
  FileText,
  GitCompareArrows,
  Home,
  MessagesSquare,
  NotebookTabs,
  Sparkles,
  User2,
} from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar"
import { authService } from "@/services/auth.service"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu"

// Menu items.
const items = [
  {
    title: "Dashboard",
    url: "/dashboard",
    icon: Home,
  },
  {
    title: "Application Tracker",
    url: "/application-tracker",
    icon: NotebookTabs,
  },
  {
    title: "Resume Crafter",
    url: "/resume-crafter",
    icon: FileTerminal,
    children: [
      { title: "Resume Versions", url: "/resume/versions", icon: GitCompareArrows },
      { title: "Resume Review", url: "/resume/review", icon: Eye },
    ],
  },
  {
    title: "Cover Letter",
    url: "/cover-letter",
    icon: FileText,
    children: [
      { title: "Generate", url: "/cover-letter", icon: Sparkles, exact: true },
      { title: "Saved", url: "/cover-letter/library", icon: FileStack },
    ],
  },
  {
    title: "Interview Prep",
    url: "/interview-prep",
    icon: MessagesSquare,
  },
]

type Item = (typeof items)[number]

function isParent(item: Item): item is Item & {
  children: {
    title: string
    url: string
    icon?: React.ComponentType<{ className?: string }>
    exact?: boolean
  }[]
} {
  return "children" in item && Array.isArray(item.children) && item.children.length > 0
}

function useIsActive() {
  const pathname = usePathname()
  return (url: string, exact = false) =>
    exact ? pathname === url : pathname === url || pathname.startsWith(`${url}/`)
}

export function AppSidebar() {
  const router = useRouter()
  const isActive = useIsActive()
  const [openKey, setOpenKey] = useState<string | null>("Resume Crafter")
  const [isMounted, setIsMounted] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  useEffect(() => {
    setIsMounted(true)
  }, [])

  const handleLogout = async () => {
    if (isLoggingOut) return
    setIsLoggingOut(true)

    try {
      await authService.logout()
    } catch {
      toast.error("Unable to sign out. Please try again.")
      setIsLoggingOut(false)
      return
    }

    router.replace("/login")
    router.refresh()
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Resume Crafter</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) =>
                isParent(item) ? (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      onClick={() => setOpenKey((k) => (k === item.title ? null : item.title))}
                      isActive={
                        openKey !== item.title &&
                        item.children.some((c) => isActive(c.url, c.exact))
                      }
                      className="cursor-pointer"
                    >
                      <item.icon />
                      <span>{item.title}</span>
                      {openKey === item.title ? (
                        <ChevronDown className="ml-auto size-4 shrink-0" />
                      ) : (
                        <ChevronRight className="ml-auto size-4 shrink-0" />
                      )}
                    </SidebarMenuButton>
                    {openKey === item.title && (
                      <SidebarMenuSub>
                        {item.children.map((child) => (
                          <SidebarMenuSubItem key={child.title}>
                            <SidebarMenuSubButton
                              asChild
                              isActive={isActive(child.url, child.exact)}
                            >
                              <Link href={child.url}>
                                {"icon" in child && child.icon ? (
                                  <child.icon className="size-4 shrink-0" />
                                ) : null}
                                <span>{child.title}</span>
                              </Link>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    )}
                  </SidebarMenuItem>
                ) : (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild isActive={isActive(item.url)}>
                      <Link href={item.url}>
                        <item.icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            {isMounted ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <SidebarMenuButton>
                    <User2 /> Username
                    <ChevronUp className="ml-auto" />
                  </SidebarMenuButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent side="top" className="w-[--radix-popper-anchor-width]">
                  <DropdownMenuItem>
                    <span>Account</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <span>Billing</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem disabled={isLoggingOut} onClick={handleLogout}>
                    <span>{isLoggingOut ? "Signing out..." : "Sign out"}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <SidebarMenuButton>
                <User2 /> Username
                <ChevronUp className="ml-auto" />
              </SidebarMenuButton>
            )}
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
