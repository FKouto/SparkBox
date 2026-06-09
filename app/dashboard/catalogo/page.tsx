import { AppSidebar } from "@/components/app-sidebar"
import { MediaCatalog } from "@/components/dashboard/media-catalog"
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbList,
    BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
    SidebarInset,
    SidebarProvider,
    SidebarTrigger,
} from "@/components/ui/sidebar"
import { TorBoxTorrent, TorBoxUserData } from "@/lib/types/torbox"
import { LogoutIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"

export default async function Page() {
  const cookieStore = await cookies()
  const apiKey = cookieStore.get("torbox_api_key")?.value

  if (!apiKey) {
    redirect("/login")
  }

  let userData: TorBoxUserData | null = null
  let torrents: TorBoxTorrent[] = []
  let authFailed = false

  try {
    const [userRes, torrentsRes] = await Promise.all([
      fetch("https://api.torbox.app/v1/api/user/me", {
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        cache: "no-store",
      }),
      fetch("https://api.torbox.app/v1/api/torrents/mylist", {
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        cache: "no-store",
      }),
    ])

    if (
      userRes.status === 401 ||
      userRes.status === 403 ||
      torrentsRes.status === 401 ||
      torrentsRes.status === 403
    ) {
      authFailed = true
    } else {
      if (userRes.ok) {
        const userJson = await userRes.json()
        if (userJson.success) {
          userData = userJson.data
        }
      }
      if (torrentsRes.ok) {
        const torrentsJson = await torrentsRes.json()
        if (torrentsJson.success) {
          torrents = torrentsJson.data || []
        }
      }
    }
  } catch (error) {
    console.error(
      "Erro ao buscar dados do TorBox para o catálogo no servidor:",
      error
    )
  }

  if (authFailed || !userData) {
    const { logout } = await import("@/app/actions")
    await logout()
    redirect("/login")
  }

  const handleLogout = async () => {
    "use server"
    const { logout } = await import("@/app/actions")
    await logout()
    redirect("/login")
  }

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "16rem",
        } as React.CSSProperties
      }
    >
      <AppSidebar />
      <SidebarInset className="bg-black flex flex-col min-h-screen relative overflow-hidden">
        {/* Conteúdo Principal (Ocupará toda a tela, o header foi movido para o MediaCatalog) */}
        <div className="flex-1 w-full h-full animate-in fade-in duration-300">
          <MediaCatalog initialTorrents={torrents} userData={userData} />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
