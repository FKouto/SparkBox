import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { AppSidebar } from "@/components/app-sidebar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { DownloadList } from "@/components/dashboard/download-list"
import { TorBoxTorrent, TorBoxUserData } from "@/lib/types/torbox"
import { Button } from "@/components/ui/button"
import { HugeiconsIcon } from "@hugeicons/react"
import { LogoutIcon } from "@hugeicons/core-free-icons"

export default async function Page() {
  const cookieStore = await cookies()
  const apiKey = cookieStore.get("torbox_api_key")?.value

  if (!apiKey) {
    redirect("/login")
  }

  // Faz a requisição paralela das informações do usuário e da lista de torrents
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

    if (userRes.status === 401 || userRes.status === 403 || torrentsRes.status === 401 || torrentsRes.status === 403) {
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
    console.error("Erro ao buscar dados do TorBox no servidor:", error)
  }

  if (authFailed) {
    // Se a autenticação falhou (chave inválida/expirada), remove o cookie e redireciona
    const { logout } = await import("@/app/actions")
    await logout()
    redirect("/login")
  }

  // Server Action para logout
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
      <SidebarInset className="bg-slate-50 dark:bg-zinc-950 flex flex-col min-h-screen">
        {/* Barra Superior / Header */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 backdrop-blur px-6 sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1 text-slate-500 hover:text-slate-900 dark:hover:text-zinc-50" />
            <Separator
              orientation="vertical"
              className="mr-2 data-vertical:h-4 data-vertical:self-auto"
            />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbPage className="font-semibold">Downloads</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          <div className="flex items-center gap-4">
            {userData?.email && (
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Conta Conectada</span>
                <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">{userData.email}</span>
              </div>
            )}
            <form action={handleLogout}>
              <Button type="submit" variant="outline" size="sm" className="gap-2 text-xs h-8">
                <HugeiconsIcon icon={LogoutIcon} strokeWidth={2} className="size-3.5" />
                Sair
              </Button>
            </form>
          </div>
        </header>

        {/* Conteúdo Principal */}
        <div className="flex-1 p-6 md:p-8 max-w-5xl w-full mx-auto animate-in fade-in slide-in-from-bottom-2 duration-300">
          <DownloadList initialTorrents={torrents} />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
