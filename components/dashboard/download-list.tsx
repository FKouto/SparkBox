"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { TorBoxTorrent } from "@/lib/types/torbox"
import { Button } from "@/components/ui/button"
import { getTorrentDownloadLink, deleteTorrent, addTorrentMagnet } from "@/app/actions"

interface DownloadListProps {
  initialTorrents: TorBoxTorrent[]
}

export function DownloadList({ initialTorrents }: DownloadListProps) {
  const router = useRouter()
  const [isRefreshing, setIsRefreshing] = useState(false)
  
  // Controle de carregamento individual por torrent e tipo de ação
  const [actionLoading, setActionLoading] = useState<{[key: number]: "download" | "copy" | "delete" | null}>({})
  
  // Torrent que foi recentemente copiado (para feedback visual de sucesso)
  const [copiedId, setCopiedId] = useState<number | null>(null)

  const handleRefresh = async () => {
    setIsRefreshing(true)
    router.refresh()
    setTimeout(() => {
      setIsRefreshing(false)
    }, 800)
  }

  // Controle de adição de novo magnet
  const [newMagnet, setNewMagnet] = useState("")
  const [isAdding, setIsAdding] = useState(false)

  const handleAddMagnet = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMagnet || newMagnet.trim() === "") return
    
    setIsAdding(true)
    try {
      const res = await addTorrentMagnet(newMagnet)
      if (res.success) {
        setNewMagnet("")
        // Atualiza a lista após sucesso
        router.refresh()
      } else {
        alert(res.error || "Erro ao adicionar o download.")
      }
    } catch (err) {
      console.error(err)
      alert("Erro ao adicionar download. Verifique sua conexão.")
    } finally {
      setIsAdding(false)
    }
  }

  // Extensões de vídeo comuns para priorizar
  const videoExtensions = [".mp4", ".mkv", ".avi", ".mov", ".webm", ".m4v", ".flv", ".ts"]

  // Retorna o ID do primeiro arquivo de vídeo encontrado no torrent, se houver
  const getPreferredVideoFileId = (torrent: TorBoxTorrent): number | null => {
    if (!torrent.files || torrent.files.length === 0) return null
    const videoFile = torrent.files.find(file => {
      const name = (file.name || "").toLowerCase()
      return videoExtensions.some(ext => name.endsWith(ext))
    })
    return videoFile ? videoFile.id : null
  }

  // Retorna o nome do primeiro arquivo de vídeo encontrado no torrent, se houver
  const getPreferredVideoFileName = (torrent: TorBoxTorrent): string | null => {
    if (!torrent.files || torrent.files.length === 0) return null
    const videoFile = torrent.files.find(file => {
      const name = (file.name || "").toLowerCase()
      return videoExtensions.some(ext => name.endsWith(ext))
    })
    return videoFile ? videoFile.name : null
  }

  // Verifica se o torrent está concluído ou disponível (completo no TorBox)
  const getIsCompleted = (torrent: TorBoxTorrent) => {
    if (torrent.download_finished === true || torrent.cached === true || torrent.progress === 1) {
      return true
    }
    const status = torrent.status
    if (!status) return false
    const cleanStatus = status.toLowerCase()
    return (
      cleanStatus === "completed" ||
      cleanStatus === "cached" ||
      cleanStatus === "uploading" ||
      cleanStatus === "seeding"
    )
  }

  // Função para baixar o arquivo do torrent
  const handleDownload = async (torrentId: number, name: string, torrent: TorBoxTorrent) => {
    setActionLoading(prev => ({ ...prev, [torrentId]: "download" }))
    
    try {
      const videoFileId = getPreferredVideoFileId(torrent)
      const res = await getTorrentDownloadLink(torrentId, videoFileId)
      
      if (res.success && res.downloadUrl) {
        window.open(res.downloadUrl, "_blank")
      } else {
        alert(res.error || `Não foi possível obter o link de download para "${name}".`)
      }
    } catch (err) {
      console.error(err)
      alert("Erro de conexão ao solicitar o link de download.")
    } finally {
      setActionLoading(prev => ({ ...prev, [torrentId]: null }))
    }
  }

  // Função para copiar o link temporário do CDN
  const handleCopyLink = async (torrentId: number, name: string, torrent: TorBoxTorrent) => {
    setActionLoading(prev => ({ ...prev, [torrentId]: "copy" }))
    
    try {
      const videoFileId = getPreferredVideoFileId(torrent)
      const res = await getTorrentDownloadLink(torrentId, videoFileId)
      
      if (res.success && res.downloadUrl) {
        await navigator.clipboard.writeText(res.downloadUrl)
        setCopiedId(torrentId)
        setTimeout(() => {
          setCopiedId(null)
        }, 2000)
      } else {
        alert(res.error || `Não foi possível gerar o link de download para "${name}".`)
      }
    } catch (err) {
      console.error(err)
      alert("Erro ao copiar o link de download.")
    } finally {
      setActionLoading(prev => ({ ...prev, [torrentId]: null }))
    }
  }

  // Função para deletar o torrent
  const handleDeleteTorrent = async (torrentId: number, name: string) => {
    const confirmed = window.confirm(`Deseja realmente deletar o torrent "${name}" da sua conta do TorBox?`)
    if (!confirmed) return

    setActionLoading(prev => ({ ...prev, [torrentId]: "delete" }))
    
    try {
      const res = await deleteTorrent(torrentId)
      if (res.success) {
        router.refresh()
      } else {
        alert(res.error || "Ocorreu um erro ao tentar deletar o torrent.")
      }
    } catch (err) {
      console.error(err)
      alert("Erro ao deletar o torrent. Verifique sua conexão.")
    } finally {
      setActionLoading(prev => ({ ...prev, [torrentId]: null }))
    }
  }

  // Formatação de bytes para KB, MB, GB, etc.
  const formatBytes = (bytes: number, decimals = 2) => {
    if (!bytes || bytes === 0) return "0 Bytes"
    const k = 1024
    const dm = decimals < 0 ? 0 : decimals
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i]
  }

  // Formatação de velocidade
  const formatSpeed = (bytesPerSec: number) => {
    if (!bytesPerSec || bytesPerSec === 0) return "0 KB/s"
    return formatBytes(bytesPerSec, 1) + "/s"
  }

  // Obter a porcentagem de progresso amigável (0-100)
  const getProgressPercent = (torrent: TorBoxTorrent) => {
    if (getIsCompleted(torrent)) {
      return 100
    }
    const prog = torrent.progress ?? 0
    if (prog > 1) {
      return Math.min(Math.round(prog), 100)
    }
    return Math.round(prog * 100)
  }

  // Renderizar a Badge de Status de acordo com o estado do download
  const renderStatusBadge = (torrent: TorBoxTorrent) => {
    if (getIsCompleted(torrent)) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 animate-in fade-in duration-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
          Concluído
        </span>
      )
    }

    const status = torrent.status
    if (!status) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-zinc-700">
          <span className="h-1.5 w-1.5 rounded-full bg-slate-400"></span>
          Desconhecido
        </span>
      )
    }

    const cleanStatus = status.toLowerCase()

    if (cleanStatus === "downloading") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 animate-pulse">
          <span className="h-1.5 w-1.5 rounded-full bg-blue-500"></span>
          Baixando
        </span>
      )
    }

    if (cleanStatus === "paused") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-zinc-700">
          <span className="h-1.5 w-1.5 rounded-full bg-slate-400"></span>
          Pausado
        </span>
      )
    }

    // Outros casos (stalled, checking, etc.)
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500"></span>
        {status}
      </span>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Barra de Ações */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Downloads Ativos</h2>
          <p className="text-sm text-muted-foreground">
            Gerencie as transferências de arquivos e torrents na sua conta do TorBox.
          </p>
        </div>
        <Button 
          onClick={handleRefresh} 
          disabled={isRefreshing}
          variant="outline" 
          size="sm" 
          className="gap-2 transition-all duration-200 hover:bg-slate-50 dark:hover:bg-zinc-800 shrink-0"
        >
          <svg 
            className={`h-4 w-4 text-muted-foreground ${isRefreshing ? "animate-spin" : "transition-transform hover:rotate-45"}`} 
            xmlns="http://www.w3.org/2000/svg" 
            fill="none" 
            viewBox="0 0 24 24" 
            stroke="currentColor" 
            strokeWidth="2"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 7.89H18" />
          </svg>
          {isRefreshing ? "Atualizando..." : "Atualizar"}
        </Button>
      </div>

      {/* Formulário de Adição de Link */}
      <form onSubmit={handleAddMagnet} className="flex flex-col sm:flex-row gap-3 items-center bg-white dark:bg-zinc-900/50 p-4 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-sm">
        <div className="flex-1 w-full relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
            </svg>
          </div>
          <input
            type="text"
            value={newMagnet}
            onChange={(e) => setNewMagnet(e.target.value)}
            placeholder="Cole o Magnet Link ou URI do Torrent aqui..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/50 dark:focus:ring-orange-500/50 transition-all placeholder:text-zinc-500"
            disabled={isAdding}
          />
        </div>
        <Button 
          type="submit" 
          disabled={!newMagnet.trim() || isAdding}
          className="w-full sm:w-auto h-10 px-6 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl transition-colors shadow-lg shadow-orange-500/20"
        >
          {isAdding ? (
            <svg className="animate-spin h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          ) : (
            <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          )}
          {isAdding ? "Adicionando..." : "Adicionar Download"}
        </Button>
      </form>

      {/* Tabela de Downloads */}
      {initialTorrents.length === 0 ? (
        <div className="flex flex-col items-center justify-center border border-dashed border-slate-200 dark:border-zinc-800 rounded-2xl py-16 px-4 text-center bg-white dark:bg-zinc-900/50">
          <div className="p-4 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 mb-4">
            <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold mb-1">Nenhum download encontrado</h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            Sua fila do TorBox está vazia no momento. Adicione torrents ou links magnéticos no site do TorBox para visualizá-los aqui.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden border border-slate-200 dark:border-zinc-800 rounded-2xl bg-white dark:bg-zinc-900/50 shadow-sm animate-in fade-in duration-300">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 px-6 py-3 font-semibold text-muted-foreground text-xs uppercase tracking-wider">
                  <th className="px-6 py-4 font-semibold text-slate-500 dark:text-zinc-400">Arquivo</th>
                  <th className="px-6 py-4 font-semibold text-slate-500 dark:text-zinc-400">Progresso</th>
                  <th className="px-6 py-4 font-semibold text-slate-500 dark:text-zinc-400">Tamanho</th>
                  <th className="px-6 py-4 font-semibold text-slate-500 dark:text-zinc-400">Velocidade</th>
                  <th className="px-6 py-4 font-semibold text-slate-500 dark:text-zinc-400">Status</th>
                  <th className="px-6 py-4 font-semibold text-slate-500 dark:text-zinc-400 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-zinc-800">
                {initialTorrents.map((torrent) => {
                  const percent = getProgressPercent(torrent)
                  const isLoading = actionLoading[torrent.id] !== undefined && actionLoading[torrent.id] !== null
                  const currentLoadingType = actionLoading[torrent.id]
                  const isCopied = copiedId === torrent.id
                  const isCompleted = getIsCompleted(torrent)
                  
                  const preferredVideoName = getPreferredVideoFileName(torrent)
                  
                  // Detalhes customizados para os tooltips
                  const downloadTooltip = preferredVideoName 
                    ? `Baixar vídeo: ${preferredVideoName}` 
                    : "Baixar ZIP do torrent completo"
                  
                  const copyTooltip = preferredVideoName 
                    ? `Copiar link do vídeo: ${preferredVideoName}` 
                    : "Copiar link do ZIP completo"
                  
                  return (
                    <tr 
                      key={torrent.id} 
                      className="group transition-colors duration-200 hover:bg-slate-50/50 dark:hover:bg-zinc-900/30"
                    >
                      {/* Nome do arquivo */}
                      <td className="px-6 py-4 font-medium max-w-xs md:max-w-md">
                        <div className="flex items-start gap-3">
                          <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 shrink-0">
                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5-3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                            </svg>
                          </div>
                          <div className="flex flex-col gap-0.5 truncate">
                            <span className="font-semibold text-slate-900 dark:text-zinc-100 truncate block" title={torrent.name}>
                              {torrent.name}
                            </span>
                            {preferredVideoName && (
                              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                </svg>
                                Vídeo detectado para stream/download direto
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Progresso */}
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1.5 min-w-[120px]">
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span>{percent}%</span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                            <div 
                              className={`h-full rounded-full transition-all duration-500 ${
                                percent === 100 
                                  ? "bg-emerald-500" 
                                  : torrent.status === "paused"
                                    ? "bg-slate-400"
                                    : "bg-primary"
                              }`}
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Tamanho */}
                      <td className="px-6 py-4 font-medium text-slate-600 dark:text-zinc-400 whitespace-nowrap">
                        {formatBytes(torrent.size)}
                      </td>

                      {/* Velocidade */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        {torrent.status === "downloading" ? (
                          <div className="flex flex-col">
                            <span className="font-semibold text-blue-600 dark:text-blue-400">
                              {formatSpeed(torrent.download_speed)}
                            </span>
                            {torrent.eta && torrent.eta > 0 && (
                              <span className="text-[10px] text-muted-foreground">
                                ETA: {Math.round(torrent.eta)}s
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 dark:text-zinc-500">-</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        {renderStatusBadge(torrent)}
                      </td>

                      {/* Ações */}
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-2">
                          {/* Botão Baixar */}
                          <Button
                            variant="outline"
                            size="icon"
                            disabled={isLoading || !isCompleted}
                            onClick={() => handleDownload(torrent.id, torrent.name, torrent)}
                            title={isCompleted ? downloadTooltip : "Aguardando conclusão do download no TorBox"}
                            className={`h-8 w-8 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 transition-all hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-800 disabled:opacity-50`}
                          >
                            {currentLoadingType === "download" ? (
                              <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                            ) : (
                              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                              </svg>
                            )}
                          </Button>

                          {/* Botão Copiar Link */}
                          <Button
                            variant="outline"
                            size="icon"
                            disabled={isLoading || !isCompleted}
                            onClick={() => handleCopyLink(torrent.id, torrent.name, torrent)}
                            title={isCompleted ? (isCopied ? "Link Copiado!" : copyTooltip) : "Aguardando conclusão no TorBox"}
                            className={`h-8 w-8 rounded-lg border transition-all ${
                              isCopied 
                                ? "border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400" 
                                : "border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:text-slate-900 dark:hover:text-zinc-100 hover:border-slate-300 dark:hover:border-zinc-700"
                            } disabled:opacity-50`}
                          >
                            {currentLoadingType === "copy" ? (
                              <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                            ) : isCopied ? (
                              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                              </svg>
                            ) : (
                              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                              </svg>
                            )}
                          </Button>

                          {/* Botão Deletar */}
                          <Button
                            variant="outline"
                            size="icon"
                            disabled={isLoading}
                            onClick={() => handleDeleteTorrent(torrent.id, torrent.name)}
                            title="Deletar torrent da conta TorBox"
                            className="h-8 w-8 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 transition-all hover:text-destructive hover:border-destructive/30 dark:hover:border-destructive/50"
                          >
                            {currentLoadingType === "delete" ? (
                              <svg className="animate-spin h-4 w-4 text-destructive" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                            ) : (
                              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
