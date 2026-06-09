"use client"

import { useState, useEffect } from "react"
import { TorBoxUserData } from "@/lib/types/torbox"
import { Button } from "@/components/ui/button"

interface SettingsFormProps {
  userData: TorBoxUserData
}

// Players externos suportados com seus URI schemes
export const EXTERNAL_PLAYERS = [
  {
    id: "potplayer",
    name: "PotPlayer",
    icon: "▶️",
    platform: "Windows",
    platformColor: "blue",
    warning: null,
    description: "Registra o scheme potplayer:// durante instalação",
    scheme: (url: string) => `potplayer://${url}`,
  },
  {
    id: "iina",
    name: "IINA",
    icon: "🍎",
    platform: "macOS",
    platformColor: "zinc",
    warning: null,
    description: "Player moderno e nativo para Mac",
    scheme: (url: string) => `iina://weblink?url=${encodeURIComponent(url)}`,
  },
  {
    id: "vlc",
    name: "VLC Mobile",
    icon: "🎬",
    platform: "iOS / Android",
    platformColor: "orange",
    warning: "Apenas VLC Mobile (app). VLC Desktop não suporta URI scheme.",
    description: "App VLC para smartphone — não funciona no VLC desktop",
    scheme: (url: string) => `vlc://${url}`,
  },
  {
    id: "infuse",
    name: "Infuse",
    icon: "🔥",
    platform: "iOS / macOS",
    platformColor: "orange",
    warning: null,
    description: "Player premium com suporte a múltiplos formatos",
    scheme: (url: string) => `infuse://x-callback-url/play?url=${encodeURIComponent(url)}`,
  },
  {
    id: "outplayer",
    name: "Outplayer",
    icon: "🎯",
    platform: "iOS",
    platformColor: "orange",
    warning: null,
    description: "Player nativo premium com suporte a streams",
    scheme: (url: string) => `outplayer://${url}`,
  },
  {
    id: "vidhub",
    name: "VidHub",
    icon: "📺",
    platform: "iOS / tvOS",
    platformColor: "orange",
    warning: null,
    description: "Player com suporte a AirPlay e Apple TV",
    scheme: (url: string) => `vidhub://play?url=${encodeURIComponent(url)}`,
  },
  {
    id: "nplayer",
    name: "nPlayer",
    icon: "🎵",
    platform: "iOS / Android",
    platformColor: "orange",
    warning: null,
    description: "Player de alta performance para mobile",
    scheme: (url: string) => `nplayer-${url}`,
  },
  {
    id: "mxplayer",
    name: "MX Player",
    icon: "📱",
    platform: "Android",
    platformColor: "green",
    warning: null,
    description: "Um dos players mais populares no Android",
    scheme: (url: string) => `intent:${url}#Intent;package=com.mxtech.videoplayer.ad;end`,
  },
] as const

export type PlayerID = typeof EXTERNAL_PLAYERS[number]["id"]

// Abre via URI scheme sem normalização do browser
export const openViaUriScheme = (uri: string) => {
  const a = document.createElement("a")
  a.href = uri
  a.rel = "noopener noreferrer"
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

export function getPlayerScheme(playerId: string | null, url: string): string | null {
  if (!playerId) return null
  const player = EXTERNAL_PLAYERS.find(p => p.id === playerId)
  if (!player) return null
  return player.scheme(url)
}

export function SettingsForm({ userData }: SettingsFormProps) {
  const [tmdbKey, setTmdbKey] = useState("")
  const [showKey, setShowKey] = useState(false)
  const [isValidating, setIsValidating] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [validationResult, setValidationResult] = useState<{
    success: boolean
    message: string
  } | null>(null)

  const [selectedPlayer, setSelectedPlayer] = useState<string>("")
  const [playerSaved, setPlayerSaved] = useState(false)

  useEffect(() => {
    const savedKey = localStorage.getItem("tmdb_api_key") || ""
    setTmdbKey(savedKey)
    const savedPlayer = localStorage.getItem("preferred_player") || ""
    setSelectedPlayer(savedPlayer)
  }, [])

  const handleSavePlayer = () => {
    if (selectedPlayer) {
      localStorage.setItem("preferred_player", selectedPlayer)
    } else {
      localStorage.removeItem("preferred_player")
    }
    setPlayerSaved(true)
    setTimeout(() => setPlayerSaved(false), 2500)
  }

  const handleTestKey = async (keyToTest = tmdbKey) => {
    if (!keyToTest || keyToTest.trim() === "") {
      setValidationResult({
        success: false,
        message: "Por favor, informe uma chave de API para realizar o teste.",
      })
      return false
    }
    setIsValidating(true)
    setValidationResult(null)
    try {
      const res = await fetch(`https://api.themoviedb.org/3/configuration?api_key=${keyToTest.trim()}`)
      if (res.ok) {
        setValidationResult({ success: true, message: "Conexão estabelecida com sucesso! Chave de API TMDB válida." })
        return true
      } else {
        setValidationResult({ success: false, message: "Chave inválida. O TMDB retornou erro na validação." })
        return false
      }
    } catch (err) {
      console.error(err)
      setValidationResult({ success: false, message: "Erro de conexão ao testar a API do TMDB." })
      return false
    } finally {
      setIsValidating(false)
    }
  }

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    if (tmdbKey.trim() !== "") {
      const isOk = await handleTestKey(tmdbKey)
      if (!isOk) { setIsSaving(false); return }
      localStorage.setItem("tmdb_api_key", tmdbKey.trim())
    } else {
      localStorage.removeItem("tmdb_api_key")
      setValidationResult({ success: true, message: "Chave do TMDB removida com sucesso." })
    }
    setIsSaving(false)
    alert(tmdbKey.trim() !== "" ? "Configurações salvas e validadas com sucesso!" : "Configurações limpas com sucesso!")
  }

  const handleClearKey = () => {
    if (confirm("Deseja realmente remover a sua chave do TMDB?")) {
      localStorage.removeItem("tmdb_api_key")
      setTmdbKey("")
      setValidationResult(null)
      alert("Chave do TMDB removida.")
    }
  }

  const currentPlayerSchemeExample = selectedPlayer
    ? EXTERNAL_PLAYERS.find(p => p.id === selectedPlayer)?.scheme("https://cdn.exemplo.com/video.mkv") ?? ""
    : ""

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Personalização do Sistema</h2>
        <p className="text-sm text-muted-foreground">
          Gerencie chaves externas e integrações salvas localmente no seu navegador.
        </p>
      </div>

      {/* Seção TMDB */}
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 shadow-sm flex flex-col gap-6">
        <div className="flex items-start gap-3 border-b border-slate-100 dark:border-zinc-800/60 pb-5">
          <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
            </svg>
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Integração TMDB (The Movie Database)</h3>
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
              Adicione sua chave de desenvolvedor do TMDB para habilitar capas, banners, sinopses em português e detalhes de episódios no Catálogo.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveSettings} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground" htmlFor="tmdb_api_key">
              Chave de API do TMDB (v3 auth)
            </label>
            <div className="relative">
              <input
                id="tmdb_api_key"
                type={showKey ? "text" : "password"}
                placeholder="Insira sua API Key do TMDB (ex: a1b2c3d4...)"
                value={tmdbKey}
                onChange={(e) => setTmdbKey(e.target.value)}
                className="w-full bg-slate-50 dark:bg-zinc-800/30 border border-slate-200 dark:border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-mono"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-slate-900 dark:hover:text-zinc-100 p-1"
              >
                {showKey ? (
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
            <span className="text-[10px] text-muted-foreground leading-relaxed mt-0.5">
              Crie uma conta gratuita em{" "}
              <a href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-semibold">
                themoviedb.org
              </a>{" "}
              → Configurações → API.
            </span>
          </div>

          {validationResult && (
            <div className={`p-3 rounded-xl text-xs font-semibold border flex gap-2.5 items-start animate-in fade-in duration-200 ${
              validationResult.success
                ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-800"
                : "bg-destructive/5 text-destructive border-destructive/10 dark:bg-destructive/10 dark:text-red-400 dark:border-destructive/20"
            }`}>
              <span className="mt-0.5 shrink-0">
                {validationResult.success ? (
                  <svg className="h-4 w-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                ) : (
                  <svg className="h-4 w-4 text-destructive" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                )}
              </span>
              <p className="leading-relaxed">{validationResult.message}</p>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 mt-2">
            <Button type="submit" disabled={isSaving || isValidating} className="flex-1 rounded-xl font-semibold py-2.5 text-xs text-white">
              {isSaving ? "Validando e Salvando..." : "Salvar Configuração"}
            </Button>
            <Button type="button" onClick={() => handleTestKey()} disabled={isSaving || isValidating || !tmdbKey} variant="outline" className="rounded-xl font-semibold py-2.5 text-xs border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
              {isValidating ? "Testando..." : "Testar Conexão"}
            </Button>
            {tmdbKey && (
              <Button type="button" onClick={handleClearKey} variant="outline" className="rounded-xl font-semibold py-2.5 text-xs text-destructive border-slate-200 dark:border-zinc-800 hover:bg-destructive/5 bg-white dark:bg-zinc-900 shrink-0">
                Limpar Chave
              </Button>
            )}
          </div>
        </form>
      </div>

      {/* Seção Player Externo */}
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 shadow-sm flex flex-col gap-5">
        <div className="flex items-start gap-3 border-b border-slate-100 dark:border-zinc-800/60 pb-5">
          <div className="p-2.5 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Player Externo Preferido</h3>
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
              Selecione seu player de vídeo para abrir episódios diretamente do Catálogo via URI scheme. O player deve estar instalado no dispositivo.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* Opção: Nenhum */}
          <button
            type="button"
            onClick={() => setSelectedPlayer("")}
            className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all ${
              selectedPlayer === ""
                ? "border-primary/40 bg-primary/5 dark:bg-primary/10 ring-1 ring-primary/20"
                : "border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700"
            }`}
          >
            <div className="h-9 w-9 rounded-lg bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-lg shrink-0">🚫</div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-800 dark:text-zinc-200">Nenhum</p>
              <p className="text-[10px] text-muted-foreground">Não abrir em player externo</p>
            </div>
            {selectedPlayer === "" && (
              <svg className="h-4 w-4 text-primary ml-auto shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            )}
          </button>

          {EXTERNAL_PLAYERS.map((player) => (
            <button
              key={player.id}
              type="button"
              onClick={() => setSelectedPlayer(player.id)}
              className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all ${
                selectedPlayer === player.id
                  ? "border-violet-500/40 bg-violet-500/5 dark:bg-violet-500/10 ring-1 ring-violet-500/20"
                  : "border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700"
              }`}
            >
              <div className={`h-9 w-9 rounded-lg flex items-center justify-center text-lg shrink-0 ${
                selectedPlayer === player.id ? "bg-violet-500/10" : "bg-slate-100 dark:bg-zinc-800"
              }`}>
                {player.icon}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-800 dark:text-zinc-200">{player.name}</p>
                <p className="text-[10px] text-muted-foreground">{player.description}</p>
              </div>
              {selectedPlayer === player.id && (
                <svg className="h-4 w-4 text-violet-500 ml-auto shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              )}
            </button>
          ))}
        </div>

        {selectedPlayer && (
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800">
            <p className="text-[10px] text-muted-foreground mb-1 font-semibold uppercase tracking-wider">Esquema de URL gerado</p>
            <code className="text-[10px] font-mono text-violet-600 dark:text-violet-400 break-all leading-relaxed">
              {currentPlayerSchemeExample.substring(0, 80)}{currentPlayerSchemeExample.length > 80 ? "..." : ""}
            </code>
          </div>
        )}

        <Button
          type="button"
          onClick={handleSavePlayer}
          className={`rounded-xl font-semibold py-2.5 text-xs w-fit transition-all ${
            playerSaved ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "text-white"
          }`}
        >
          {playerSaved ? "✓ Player Salvo!" : "Salvar Player"}
        </Button>
      </div>
    </div>
  )
}
