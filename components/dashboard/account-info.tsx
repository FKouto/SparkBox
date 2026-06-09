"use client"

import { useState } from "react"
import { TorBoxUserData, TorBoxTorrent } from "@/lib/types/torbox"
import { Button } from "@/components/ui/button"

interface AccountInfoProps {
  userData: TorBoxUserData
  torrents: TorBoxTorrent[]
}

export function AccountInfo({ userData, torrents }: AccountInfoProps) {
  const [copied, setCopied] = useState(false)

  // Mapeamento dos códigos de planos da API do TorBox
  const getPlanName = (planCode: number, isSubscribed: boolean) => {
    if (!isSubscribed) return "Plano Gratuito"
    switch (planCode) {
      case 1:
        return "Plano Essential"
      case 2:
        return "Plano Pro"
      case 3:
        return "Plano Standard"
      default:
        return "Plano Premium Ativo"
    }
  }

  // Obter cores temáticas para cada plano
  const getPlanBadgeStyles = (planCode: number, isSubscribed: boolean) => {
    if (!isSubscribed) {
      return "bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300 border-slate-200 dark:border-zinc-700"
    }
    switch (planCode) {
      case 1: // Essential
        return "bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400 border-blue-200 dark:border-blue-800"
      case 2: // Pro
        return "bg-purple-50 text-purple-700 dark:bg-purple-950/30 dark:text-purple-400 border-purple-200 dark:border-purple-800"
      case 3: // Standard
        return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800"
      default:
        return "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800"
    }
  }

  // Formatação de bytes para formato legível (KB, MB, GB, TB)
  const formatBytes = (bytes: number, decimals = 2) => {
    if (!bytes || bytes === 0) return "0 Bytes"
    const k = 1024
    const dm = decimals < 0 ? 0 : decimals
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i]
  }

  // Formatação de datas
  const formatDate = (dateString: string | null) => {
    if (!dateString) return "Nunca / Não Expira"
    try {
      const date = new Date(dateString)
      return new Intl.DateTimeFormat("pt-BR", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date)
    } catch {
      return dateString
    }
  }

  // Link de recomendação
  const referralLink = `https://torbox.app/?referral=${userData.user_referral}`

  // Cópia do link de recomendação
  const handleCopyReferral = async () => {
    try {
      await navigator.clipboard.writeText(referralLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error("Falha ao copiar link de indicação:", err)
    }
  }

  // Estatísticas calculadas
  const activeDownloadsCount = torrents.filter(
    t => t.status && t.status.toLowerCase() === "downloading"
  ).length

  const totalUsedStorage = torrents.reduce((acc, t) => acc + (t.size || 0), 0)

  return (
    <div className="flex flex-col gap-8">
      {/* Título e Descrição */}
      <div>
        <h2 className="text-xl font-bold tracking-tight">Minha Conta</h2>
        <p className="text-sm text-muted-foreground">
          Gerencie suas informações de perfil, assinatura, indicações e estatísticas de uso.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Card do Perfil */}
        <div className="md:col-span-2 flex flex-col gap-6 p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 shadow-sm">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 dark:border-zinc-800/60 pb-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-2xl bg-primary/10 text-primary">
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Perfil do Usuário</span>
                <span className="text-base font-bold text-slate-900 dark:text-zinc-100">{userData.email}</span>
              </div>
            </div>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${getPlanBadgeStyles(userData.plan, userData.is_subscribed)}`}>
              {getPlanName(userData.plan, userData.is_subscribed)}
            </span>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 text-sm">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Conta Criada em</span>
              <span className="font-semibold text-slate-800 dark:text-zinc-200">{formatDate(userData.created_at)}</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Última Atualização</span>
              <span className="font-semibold text-slate-800 dark:text-zinc-200">{formatDate(userData.updated_at)}</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Expiração do Plano</span>
              <span className="font-semibold text-slate-800 dark:text-zinc-200">
                {userData.is_subscribed ? formatDate(userData.premium_expires_at) : "Sem expiração (Gratuito)"}
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">ID de Autenticação</span>
              <span className="font-mono text-xs font-semibold text-slate-600 dark:text-zinc-400 block truncate" title={userData.auth_id}>
                {userData.auth_id}
              </span>
            </div>
          </div>
        </div>

        {/* Card do Programa de Indicações */}
        <div className="flex flex-col justify-between p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-12 -mt-6 -mr-6 rounded-full bg-blue-500/5 blur-3xl pointer-events-none"></div>
          
          <div className="flex flex-col gap-4 relative">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              </div>
              <h3 className="text-base font-bold">Ganhe Dias Grátis</h3>
            </div>
            
            <p className="text-xs text-muted-foreground leading-relaxed">
              Compartilhe seu link de indicação. Você e o convidado ganham **7 dias extras de Premium** para cada mês adquirido por ele!
            </p>

            <div className="flex flex-col gap-1.5 mt-2">
              <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Código de Indicação</span>
              <span className="font-mono text-xs font-bold bg-slate-50 dark:bg-zinc-800/50 px-2 py-1 rounded border border-slate-100 dark:border-zinc-800 select-all block truncate">
                {userData.user_referral}
              </span>
            </div>
          </div>

          <div className="mt-6">
            <Button
              onClick={handleCopyReferral}
              variant={copied ? "default" : "outline"}
              className={`w-full gap-2 text-xs font-semibold py-2 rounded-xl border transition-all ${
                copied 
                  ? "bg-emerald-600 hover:bg-emerald-600 border-emerald-600 text-white dark:bg-emerald-700 dark:hover:bg-emerald-700" 
                  : "border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
              }`}
            >
              {copied ? (
                <>
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Link Copiado!
                </>
              ) : (
                <>
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                  </svg>
                  Copiar Link de Indicação
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Seção de Estatísticas */}
      <div className="flex flex-col gap-4 mt-2">
        <h3 className="text-base font-bold tracking-tight">Estatísticas de Uso</h3>
        
        <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
          {/* Card 1: Downloads Totais */}
          <div className="p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 shadow-sm flex flex-col justify-between gap-4">
            <div className="flex justify-between items-start">
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider block">Downloads</span>
              <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                </svg>
              </div>
            </div>
            <div>
              <span className="text-2xl font-bold block leading-none text-slate-900 dark:text-zinc-100">
                {userData.torrents_downloaded}
              </span>
              <span className="text-[10px] text-muted-foreground mt-1 block font-medium">Torrents baixados no total</span>
            </div>
          </div>

          {/* Card 2: Uploads Totais / Web / Usenet */}
          <div className="p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 shadow-sm flex flex-col justify-between gap-4">
            <div className="flex justify-between items-start">
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider block">Webs & Usenets</span>
              <div className="p-2 rounded-lg bg-violet-50 dark:bg-violet-950/20 text-violet-600 dark:text-violet-400">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                </svg>
              </div>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-slate-900 dark:text-zinc-100 leading-none">
                  {userData.web_downloads_downloaded}
                </span>
                <span className="text-xs text-muted-foreground">Web</span>
                <span className="text-2xl font-bold text-slate-900 dark:text-zinc-100 leading-none ml-2">
                  {userData.usenet_downloads_downloaded}
                </span>
                <span className="text-xs text-muted-foreground">Usenet</span>
              </div>
              <span className="text-[10px] text-muted-foreground mt-1 block font-medium">Downloads diretos efetuados</span>
            </div>
          </div>

          {/* Card 3: Bandwidth */}
          <div className="p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 shadow-sm flex flex-col justify-between gap-4">
            <div className="flex justify-between items-start">
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider block">Bandwidth Usada</span>
              <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                </svg>
              </div>
            </div>
            <div>
              <div className="flex flex-col gap-1">
                <div className="flex items-baseline justify-between text-xs font-semibold">
                  <span className="text-emerald-600 dark:text-emerald-400">↓ {formatBytes(userData.total_bytes_downloaded)}</span>
                </div>
                <div className="flex items-baseline justify-between text-xs font-semibold">
                  <span className="text-muted-foreground font-medium">↑ {formatBytes(userData.total_bytes_uploaded)}</span>
                </div>
              </div>
              <span className="text-[10px] text-muted-foreground mt-1 block font-medium">Total de tráfego de download/upload</span>
            </div>
          </div>

          {/* Card 4: Armazenamento Total Usado / Torrents Baixando */}
          <div className="p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 shadow-sm flex flex-col justify-between gap-4">
            <div className="flex justify-between items-start">
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider block">Fila Spark Box</span>
              <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
                </svg>
              </div>
            </div>
            <div>
              <span className="text-xl font-bold block leading-none text-slate-900 dark:text-zinc-100">
                {formatBytes(totalUsedStorage)}
              </span>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                <span className="text-[10px] text-muted-foreground font-medium">
                  {activeDownloadsCount} {activeDownloadsCount === 1 ? "torrent baixando" : "torrents baixando"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
