"use client"

import { deleteTorrent, getTorrentDownloadLink } from "@/app/actions"
import {
    getPlayerScheme,
    openViaUriScheme,
} from "@/components/dashboard/settings-form"
import { Button } from "@/components/ui/button"
import { TorBoxTorrent } from "@/lib/types/torbox"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Separator } from "@/components/ui/separator"
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage } from "@/components/ui/breadcrumb"
import { LogoutIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { TorBoxUserData } from "@/lib/types/torbox"

interface MediaCatalogProps {
  initialTorrents: TorBoxTorrent[]
  userData?: TorBoxUserData | null
}

interface MediaMetadata {
  id: number
  title: string
  posterPath: string | null
  backdropPath: string | null
  overview: string
  voteAverage: number | null
  releaseDate: string | null
  isTvShow: boolean
  found: boolean
}

interface EpisodeDetail {
  name: string
  stillPath: string | null
  overview: string
}

interface CastMember {
  id: number
  name: string
  character: string
  profilePath: string | null
}

interface GroupedMedia {
  id: string
  title: string
  posterPath: string | null
  backdropPath: string | null
  overview: string
  voteAverage: number | null
  releaseDate: string | null
  isTvShow: boolean
  found: boolean
  torrents: {
    torrent: TorBoxTorrent
    parsed: {
      title: string
      year: string
      isTvShow: boolean
      season: string
      episode: string
    }
  }[]
}

const videoExtensions = [
  ".mp4",
  ".mkv",
  ".avi",
  ".mov",
  ".webm",
  ".m4v",
  ".flv",
  ".ts",
]

// Função inteligente de parsing do nome do torrent
function cleanTorrentName(name: string) {
  if (!name)
    return { title: "", year: "", isTvShow: false, season: "", episode: "" }

  let clean = name

  // 1. Substituir pontos, underscores e traços por espaços
  clean = clean.replace(/[\._\-]/g, " ")

  // 2. Extrair temporada/episódio (ex: S01E02, S1E2, S01, E02, 1x02)
  const seasonEpisodeMatch = clean.match(
    /(.*?)\b(S\d{1,2}E\d{1,2}|S\d{1,2}|E\d{1,2}|\d{1,2}x\d{1,2})\b/i
  )
  let isTvShow = false
  let season = ""
  let episode = ""

  if (seasonEpisodeMatch) {
    clean = seasonEpisodeMatch[1]
    isTvShow = true
    const details = seasonEpisodeMatch[2].toUpperCase()
    if (details.includes("E")) {
      const parts = details.split("E")
      season = parts[0].replace("S", "").trim()
      episode = parts[1].trim()
    } else if (details.includes("S")) {
      season = details.replace("S", "").trim()
    } else if (details.includes("x")) {
      const parts = details.split("x")
      season = parts[0].trim()
      episode = parts[1].trim()
    }
  }

  // 3. Cortar se tiver ano (ex: 2024, 2023, 1999)
  const yearMatch = clean.match(/(.*?)\b((19|20)\d{2})\b/)
  let year = ""
  if (yearMatch) {
    clean = yearMatch[1]
    year = yearMatch[2]
  }

  // 4. Limpar termos comuns técnicos de torrent
  const technicalTerms = [
    /\b(1080p|720p|4k|2160p|480p|360p)\b/i,
    /\b(bluray|web\-dl|webrip|web|hdtv|bdrip|dvdrip|dvd|camrip|cam)\b/i,
    /\b(h264|x264|hevc|h265|x265|avc|xvid|divx)\b/i,
    /\b(dual audio|dual|dublado|legendado|multi|multi audio|aac|dts|dd5|ac3|mp3)\b/i,
    /\b(repack|proper|unrated|extended|director\'s cut|subbed|sub)\b/i,
    /\b(nf|amzn|netflix|dsnp|hmax|webrip|webdl)\b/i,
  ]

  technicalTerms.forEach((term) => {
    clean = clean.replace(term, "")
  })

  // 5. Remover espaços múltiplos e pontas
  clean = clean.replace(/\s+/g, " ").trim()

  return {
    title: clean,
    year,
    isTvShow,
    season,
    episode,
  }
}

// Formata o nome de um arquivo individual para exibição no painel de detalhes
// Exemplo: "Serie.Name.S01E02.Episode.Title.1080p.mkv" → "T01 E02 — Episode Title"
function formatFileName(name: string): string {
  if (!name) return "Arquivo desconhecido"

  // 1. Remover extensão (.mkv, .mp4 etc.)
  let clean = name.replace(/\.[^.]+$/, "")

  // 2. Substituir pontos, underscores e traços por espaços
  clean = clean.replace(/[\._]/g, " ")

  // 3. Tentar extrair padrão S01E02 ou 1x02
  const seMatch = clean.match(
    /^(.*?)\s*(S(\d{1,2})E(\d{1,2})|(\d{1,2})x(\d{1,2}))\s*(.*)$/i
  )

  const techTerms = [
    /\b(1080p|720p|4k|2160p|480p|360p)\b/i,
    /\b(bluray|web[\s]?dl|webrip|web|hdtv|bdrip|dvdrip|dvd|camrip)\b/i,
    /\b(h264|x264|hevc|h265|x265|avc|xvid|divx)\b/i,
    /\b(dual[\s]?audio|dual|dublado|legendado|multi|aac|dts|dd5|ac3|mp3|eac3)\b/i,
    /\b(repack|proper|unrated|extended|subbed|subs?|remux)\b/i,
    /\b(nf|amzn|netflix|dsnp|hmax|hbo|prime)\b/i,
    /\b(10bit|8bit|hdr10?|sdr|dv|dolby|atmos)\b/i,
  ]

  if (seMatch) {
    let season = ""
    let episode = ""
    if (seMatch[3] && seMatch[4]) {
      // S01E02
      season = seMatch[3].padStart(2, "0")
      episode = seMatch[4].padStart(2, "0")
    } else if (seMatch[5] && seMatch[6]) {
      // 1x02
      season = seMatch[5].padStart(2, "0")
      episode = seMatch[6].padStart(2, "0")
    }

    // Título do episódio = parte após S01E02, limpa de termos técnicos
    let episodeTitle = (seMatch[7] || "").trim()
    techTerms.forEach((t) => {
      episodeTitle = episodeTitle.replace(t, "")
    })
    episodeTitle = episodeTitle.replace(/\s+/g, " ").trim()

    const label = `T${season} E${episode}`
    return episodeTitle ? `${label} — ${episodeTitle}` : label
  }

  // Sem padrão S/E: limpar termos técnicos e retornar nome limpo
  techTerms.forEach((t) => {
    clean = clean.replace(t, "")
  })
  return clean.replace(/\s+/g, " ").trim() || name
}

export function MediaCatalog({ initialTorrents, userData }: MediaCatalogProps) {
  const router = useRouter()
  const [tmdbKey, setTmdbKey] = useState<string | null>(null)
  const [isKeyLoaded, setIsKeyLoaded] = useState(false)
  const [groupedMediaList, setGroupedMediaList] = useState<GroupedMedia[]>([])
  const [isLoadingMetadata, setIsLoadingMetadata] = useState(false)
  const [activeFilter, setActiveFilter] = useState<
    "all" | "movies" | "series" | "others"
  >("all")

  // Estado para a mídia selecionada para o painel de detalhes
  const [selectedMedia, setSelectedMedia] = useState<GroupedMedia | null>(null)
  
  // Estado para a mídia em destaque (Hero)
  const [heroMedia, setHeroMedia] = useState<GroupedMedia | null>(null)

  // Estados de controle para ações de downloads
  // Chave: torrentId para ações do torrent inteiro, ou "torrentId_fileId" para ações de arquivo individual
  const [actionLoading, setActionLoading] = useState<{
    [key: string]: "download" | "copy" | "delete" | null
  }>({})
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // Player externo preferido
  const [preferredPlayer, setPreferredPlayer] = useState<string | null>(null)

  // Detalhes dos episódios do TMDB (chave = "S01E02")
  const [episodeDetails, setEpisodeDetails] = useState<
    Record<string, EpisodeDetail>
  >({})
  const [isLoadingEpisodes, setIsLoadingEpisodes] = useState(false)
  const [seriesCast, setSeriesCast] = useState<CastMember[]>([])

  // Controle de navegação de temporadas e episódios
  const [selectedSeason, setSelectedSeason] = useState<string | null>(null)
  const [selectedEpisodeKey, setSelectedEpisodeKey] = useState<string | null>(
    null
  )

  // Carregar a chave do TMDB e o player preferido
  useEffect(() => {
    const savedKey = localStorage.getItem("tmdb_api_key")
    setTmdbKey(savedKey)
    setIsKeyLoaded(true)
    const savedPlayer = localStorage.getItem("preferred_player") || null
    setPreferredPlayer(savedPlayer)
  }, [])

  // Buscar títulos e imagens dos episódios no TMDB quando o painel de detalhes é aberto
  useEffect(() => {
    if (
      !selectedMedia ||
      !tmdbKey ||
      !selectedMedia.isTvShow ||
      !selectedMedia.found
    ) {
      setEpisodeDetails({})
      setSeriesCast([])
      setSelectedSeason(null)
      setSelectedEpisodeKey(null)
      return
    }

    // Extrair o tmdbId do id do grupo (formato: "tmdb_tv_12345")
    const tmdbIdMatch = selectedMedia.id.match(/^tmdb_tv_(\d+)$/)
    if (!tmdbIdMatch) {
      setEpisodeDetails({})
      setSeriesCast([])
      return
    }
    const tmdbSeriesId = tmdbIdMatch[1]

    // Coletar todos os pares temporada/episódio únicos dos arquivos de vídeo
    const seSet = new Set<string>()
    selectedMedia.torrents.forEach(({ torrent }) => {
      const files = (torrent.files || []).filter((f) => {
        const n = (f.name || "").toLowerCase()
        return videoExtensions.some((ext) => n.endsWith(ext))
      })
      files.forEach((f) => {
        const parsed = formatFileName(f.name || "")
        const seMatch = (f.name || "").match(/S(\d{1,2})E(\d{1,2})/i)
        if (seMatch) {
          seSet.add(
            `S${seMatch[1].padStart(2, "0")}E${seMatch[2].padStart(2, "0")}`
          )
        }
      })
      if (files.length === 0 || files.length === 1) {
        const file = files.length === 1 ? files[0] : null
        const seRaw =
          torrent.name.match(/S(\d{1,2})E(\d{1,2})/i) ||
          (file?.name || "").match(/S(\d{1,2})E(\d{1,2})/i)
        if (seRaw) {
          seSet.add(
            `S${seRaw[1].padStart(2, "0")}E${seRaw[2].padStart(2, "0")}`
          )
        }
      }
    })

    if (seSet.size === 0) return

    const fetchEpisodeData = async () => {
      setIsLoadingEpisodes(true)
      const results: Record<string, EpisodeDetail> = {}

      await Promise.all(
        Array.from(seSet).map(async (seKey) => {
          const seasonNum = parseInt(seKey.substring(1, 3), 10)
          const episodeNum = parseInt(seKey.substring(4, 6), 10)
          try {
            const res = await fetch(
              `https://api.themoviedb.org/3/tv/${tmdbSeriesId}/season/${seasonNum}/episode/${episodeNum}?api_key=${tmdbKey}&language=pt-BR`
            )
            if (res.ok) {
              const data = await res.json()
              if (data.name) {
                results[seKey] = {
                  name: data.name,
                  stillPath: data.still_path
                    ? `https://image.tmdb.org/t/p/w300${data.still_path}`
                    : null,
                  overview: data.overview || "",
                }
              }
            }
          } catch {
            // Silencioso: fallback para nome do arquivo
          }
        })
      )

      try {
        const castRes = await fetch(
          `https://api.themoviedb.org/3/tv/${tmdbSeriesId}/credits?api_key=${tmdbKey}&language=pt-BR`
        )
        if (castRes.ok) {
          const castData = await castRes.json()
          const cast = (castData.cast || []).slice(0, 15).map((c: any) => ({
            id: c.id,
            name: c.name,
            character: c.character,
            profilePath: c.profile_path
              ? `https://image.tmdb.org/t/p/w185${c.profile_path}`
              : null,
          }))
          setSeriesCast(cast)
        }
      } catch {
        // Silencioso
      }

      setEpisodeDetails(results)
      setIsLoadingEpisodes(false)
    }

    fetchEpisodeData()
  }, [selectedMedia?.id, tmdbKey])

  // Buscar metadados no TMDB e agrupar itens
  useEffect(() => {
    if (initialTorrents.length === 0) {
      setGroupedMediaList([])
      return
    }

    const processCatalog = async () => {
      setIsLoadingMetadata(true)
      const rawMetadataMap: { [key: number]: MediaMetadata } = {}

      // Só busca no TMDB se a chave estiver configurada
      if (tmdbKey) {
        await Promise.all(
          initialTorrents.map(async (torrent) => {
            const parsed = cleanTorrentName(torrent.name)
            if (!parsed.title) return

            try {
              let url = `https://api.themoviedb.org/3/search/multi?api_key=${tmdbKey}&query=${encodeURIComponent(parsed.title)}&language=pt-BR`
              if (parsed.year) {
                url += `&year=${parsed.year}`
              }

              const res = await fetch(url)
              if (res.ok) {
                const searchResult = await res.json()
                const results = searchResult.results || []

                let bestMatch = null
                if (parsed.isTvShow) {
                  bestMatch = results.find((r: any) => r.media_type === "tv")
                } else {
                  bestMatch = results.find((r: any) => r.media_type === "movie")
                }

                if (!bestMatch && results.length > 0) {
                  bestMatch = results[0]
                }

                if (bestMatch) {
                  rawMetadataMap[torrent.id] = {
                    id: bestMatch.id,
                    title: bestMatch.title || bestMatch.name || parsed.title,
                    posterPath: bestMatch.poster_path
                      ? `https://image.tmdb.org/t/p/w500${bestMatch.poster_path}`
                      : null,
                    backdropPath: bestMatch.backdrop_path
                      ? `https://image.tmdb.org/t/p/w1280${bestMatch.backdrop_path}`
                      : null,
                    overview:
                      bestMatch.overview ||
                      "Sem sinopse disponível em português.",
                    voteAverage: bestMatch.vote_average || null,
                    releaseDate:
                      bestMatch.release_date ||
                      bestMatch.first_air_date ||
                      null,
                    isTvShow: bestMatch.media_type === "tv" || parsed.isTvShow,
                    found: true,
                  }
                }
              }
            } catch (err) {
              console.error(
                "Erro ao carregar dados do TMDB para torrent:",
                torrent.id,
                err
              )
            }
          })
        )
      }

      // Agrupar itens por chave única
      const groupsMap: { [key: string]: GroupedMedia } = {}

      initialTorrents.forEach((torrent) => {
        const parsed = cleanTorrentName(torrent.name)
        const meta = rawMetadataMap[torrent.id]

        let groupId = ""
        let title = ""
        let posterPath: string | null = null
        let backdropPath: string | null = null
        let overview = "Sem sinopse disponível."
        let voteAverage: number | null = null
        let releaseDate: string | null = parsed.year || null
        let isTvShow = parsed.isTvShow
        let found = false

        if (meta && meta.found) {
          groupId = `tmdb_${meta.isTvShow ? "tv" : "movie"}_${meta.id}`
          title = meta.title
          posterPath = meta.posterPath
          backdropPath = meta.backdropPath
          overview = meta.overview
          voteAverage = meta.voteAverage
          releaseDate = meta.releaseDate
          isTvShow = meta.isTvShow
          found = true
        } else {
          // Fallback se não configurado ou não encontrado no TMDB
          groupId = `raw_${parsed.isTvShow ? "tv" : "movie"}_${parsed.title.toLowerCase().trim()}`
          title = parsed.title || torrent.name
          isTvShow = parsed.isTvShow
        }

        if (!groupsMap[groupId]) {
          groupsMap[groupId] = {
            id: groupId,
            title,
            posterPath,
            backdropPath,
            overview,
            voteAverage,
            releaseDate,
            isTvShow,
            found,
            torrents: [],
          }
        }

        groupsMap[groupId].torrents.push({ torrent, parsed })
      })

      // Ordenar os torrents dentro de cada grupo
      const groupedList = Object.values(groupsMap).map((group) => {
        // Se for série, ordena os torrents por temporada e depois por episódio
        if (group.isTvShow) {
          group.torrents.sort((a, b) => {
            const seasonA = parseInt(a.parsed.season) || 0
            const seasonB = parseInt(b.parsed.season) || 0
            if (seasonA !== seasonB) {
              return seasonA - seasonB
            }
            const episodeA = parseInt(a.parsed.episode) || 0
            const episodeB = parseInt(b.parsed.episode) || 0
            return episodeA - episodeB
          })
        } else {
          // Se for filme/outros, ordena por tamanho (maior para o menor)
          group.torrents.sort(
            (a, b) => (b.torrent.size || 0) - (a.torrent.size || 0)
          )
        }
        return group
      })

      // Ordenar grupos pela data de adição do torrent mais recente (mais novo primeiro)
      groupedList.sort((a, b) => {
        const latestA = a.torrents.reduce((max, t) => {
          const d = t.torrent.created_at
            ? new Date(t.torrent.created_at).getTime()
            : 0
          return d > max ? d : max
        }, 0)
        const latestB = b.torrents.reduce((max, t) => {
          const d = t.torrent.created_at
            ? new Date(t.torrent.created_at).getTime()
            : 0
          return d > max ? d : max
        }, 0)
        return latestB - latestA
      })

      setGroupedMediaList(groupedList)

      // Sincroniza o selectedMedia se ele estiver aberto para atualizar a lista
      if (selectedMedia) {
        const updatedSelected = groupedList.find(
          (g) => g.id === selectedMedia.id
        )
        if (updatedSelected) {
          setSelectedMedia(updatedSelected)
        } else {
          setSelectedMedia(null)
        }
      }

      setIsLoadingMetadata(false)
    }

    processCatalog()
  }, [initialTorrents, tmdbKey])

  // Agrupar arquivos em temporadas e episódios
  const parsedEpisodes = useMemo(() => {
    if (!selectedMedia || !selectedMedia.isTvShow) return null
    const seasons: Record<string, Record<string, any[]>> = {}

    selectedMedia.torrents.forEach(({ torrent }) => {
      const videoFiles = (torrent.files || []).filter((f) =>
        videoExtensions.some((ext) =>
          (f.name || "").toLowerCase().endsWith(ext)
        )
      )

      if (videoFiles.length > 1) {
        // Pacote: tem múltiplos arquivos
        videoFiles.forEach((file) => {
          const seMatch = (file.name || "").match(/S(\d{1,2})E(\d{1,2})/i)
          if (seMatch) {
            const s = parseInt(seMatch[1], 10).toString()
            const e = parseInt(seMatch[2], 10).toString()
            const seKey = `S${s.padStart(2, "0")}E${e.padStart(2, "0")}`
            if (!seasons[s]) seasons[s] = {}
            if (!seasons[s][e]) seasons[s][e] = []
            seasons[s][e].push({ file, torrent, seKey, isPack: true })
          }
        })
      } else {
        // Arquivo único no torrent, ou torrent root
        const file = videoFiles.length === 1 ? videoFiles[0] : null
        const seRaw =
          torrent.name.match(/S(\d{1,2})E(\d{1,2})/i) ||
          (file?.name || "").match(/S(\d{1,2})E(\d{1,2})/i)
        if (seRaw) {
          const s = parseInt(seRaw[1], 10).toString()
          const e = parseInt(seRaw[2], 10).toString()
          const seKey = `S${s.padStart(2, "0")}E${e.padStart(2, "0")}`
          if (!seasons[s]) seasons[s] = {}
          if (!seasons[s][e]) seasons[s][e] = []
          seasons[s][e].push({ file, torrent, seKey, isPack: false })
        }
      }
    })

    return seasons
  }, [selectedMedia])

  // Selecionar primeiro episódio e temporada por padrão
  useEffect(() => {
    if (parsedEpisodes) {
      const availableSeasons = Object.keys(parsedEpisodes)
        .map(Number)
        .sort((a, b) => a - b)
        .map(String)
      if (availableSeasons.length > 0 && !selectedSeason) {
        const firstS = availableSeasons[0]
        setSelectedSeason(firstS)
        const availableEps = Object.keys(parsedEpisodes[firstS])
          .map(Number)
          .sort((a, b) => a - b)
          .map(String)
        if (availableEps.length > 0 && !selectedEpisodeKey) {
          const firstEp = parsedEpisodes[firstS][availableEps[0]][0].seKey
          setSelectedEpisodeKey(firstEp)
        }
      }
    }
  }, [parsedEpisodes, selectedSeason, selectedEpisodeKey])

  // Lógica de ações de torrent
  const getPreferredVideoFileId = (torrent: TorBoxTorrent): number | null => {
    if (!torrent.files || torrent.files.length === 0) return null
    const videoFile = torrent.files.find((file) => {
      const name = (file.name || "").toLowerCase()
      return videoExtensions.some((ext) => name.endsWith(ext))
    })
    return videoFile ? videoFile.id : null
  }

  const getIsCompleted = (torrent: TorBoxTorrent) => {
    if (
      torrent.download_finished === true ||
      torrent.cached === true ||
      torrent.progress === 1
    ) {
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

  // Abrir no player externo
  const handleOpenInPlayer = async (
    torrentId: number,
    fileId: number | null,
    key: string
  ) => {
    if (!preferredPlayer) return
    setActionLoading((prev) => ({ ...prev, [key]: "download" }))
    try {
      const res = await getTorrentDownloadLink(torrentId, fileId)
      if (res.success && res.downloadUrl) {
        const playerUrl = getPlayerScheme(preferredPlayer, res.downloadUrl)
        if (playerUrl) {
          openViaUriScheme(playerUrl)
        }
      } else {
        alert(res.error || "Não foi possível obter o link para o player.")
      }
    } catch (err) {
      console.error(err)
      alert("Erro ao obter link para o player.")
    } finally {
      setActionLoading((prev) => ({ ...prev, [key]: null }))
    }
  }

  // Download de torrent completo (sem fileId) ou arquivo específico (com fileId)
  const handleDownload = async (
    torrentId: number,
    fileId: number | null,
    key: string
  ) => {
    setActionLoading((prev) => ({ ...prev, [key]: "download" }))
    try {
      const res = await getTorrentDownloadLink(torrentId, fileId)
      if (res.success && res.downloadUrl) {
        window.open(res.downloadUrl, "_blank")
      } else {
        alert(res.error || "Não foi possível obter o link de download.")
      }
    } catch (err) {
      console.error(err)
      alert("Erro de conexão ao solicitar download.")
    } finally {
      setActionLoading((prev) => ({ ...prev, [key]: null }))
    }
  }

  const handleCopyLink = async (
    torrentId: number,
    fileId: number | null,
    key: string
  ) => {
    setActionLoading((prev) => ({ ...prev, [key]: "copy" }))
    try {
      const res = await getTorrentDownloadLink(torrentId, fileId)
      if (res.success && res.downloadUrl) {
        await navigator.clipboard.writeText(res.downloadUrl)
        setCopiedId(key)
        setTimeout(() => setCopiedId(null), 2500)
      } else {
        alert(res.error || "Não foi possível gerar o link de download.")
      }
    } catch (err) {
      console.error(err)
      alert("Erro ao copiar link de download.")
    } finally {
      setActionLoading((prev) => ({ ...prev, [key]: null }))
    }
  }

  const handleDeleteTorrent = async (torrentId: number, name: string) => {
    const confirmed = window.confirm(`Deseja deletar "${name}" do TorBox?`)
    if (!confirmed) return
    setActionLoading((prev) => ({ ...prev, [torrentId]: "delete" }))
    try {
      const res = await deleteTorrent(torrentId)
      if (res.success) {
        // Se a mídia selecionada for deletada, fecha o painel
        if (selectedMedia && selectedMedia.torrents.length <= 1) {
          setSelectedMedia(null)
        }
        router.refresh()
      } else {
        alert(res.error || "Erro ao deletar o torrent.")
      }
    } catch (err) {
      console.error(err)
      alert("Erro ao deletar torrent.")
    } finally {
      setActionLoading((prev) => ({ ...prev, [torrentId]: null }))
    }
  }

  const formatBytes = (bytes: number) => {
    if (!bytes || bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i]
  }

  // Filtragem dos itens com base no filtro ativo
  const filteredMedia = useMemo(() => {
    return groupedMediaList.filter((media) => {
      if (activeFilter === "movies") return media.found && !media.isTvShow
      if (activeFilter === "series") return media.found && media.isTvShow
      if (activeFilter === "others") return !media.found
      return true
    })
  }, [groupedMediaList, activeFilter])

  // Sincroniza o heroMedia
  useEffect(() => {
    if (filteredMedia.length > 0) {
      if (!heroMedia || !filteredMedia.find(m => m.id === heroMedia.id)) {
        setHeroMedia(filteredMedia[0])
      }
    } else {
      setHeroMedia(null)
    }
  }, [filteredMedia, heroMedia])

  // Se a chave ainda não carregou do localStorage, exibe carregamento rápido
  if (!isKeyLoaded) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary"></div>
      </div>
    )
  }

  // Se o usuário não configurou a API Key do TMDB localmente
  if (!tmdbKey) {
    return (
      <div className="relative flex flex-col items-center justify-center h-full min-h-[80vh] w-full bg-black overflow-hidden px-6 animate-in fade-in duration-1000">
        
        {/* Efeitos de Luz de Fundo */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] md:w-[600px] md:h-[600px] bg-amber-500/20 blur-[120px] rounded-full pointer-events-none" />
        
        <div className="relative z-10 flex flex-col items-center text-center max-w-2xl">
          <div className="mb-8 rounded-full bg-gradient-to-br from-amber-500/20 to-amber-600/5 p-5 ring-1 ring-amber-500/20 shadow-[0_0_60px_-10px_rgba(245,158,11,0.3)]">
            <svg
              className="h-12 w-12 text-amber-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z"
              />
            </svg>
          </div>
          
          <h2 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight mb-4 drop-shadow-lg">
            A Magia do <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-amber-600">Cinema</span> Começa Aqui
          </h2>
          
          <p className="text-base md:text-lg text-white/60 leading-relaxed mb-10 max-w-lg">
            Para transformar seus downloads em um catálogo espetacular, o Spark Box precisa de uma conexão com o <strong className="text-white/90">The Movie Database (TMDB)</strong>. Configure sua chave agora para ativar capas, elencos e sinopses dinâmicas.
          </p>
          
          <Button
            onClick={() => router.push("/dashboard/personalizacao")}
            className="rounded-full px-8 py-6 text-sm md:text-base font-bold text-black bg-white hover:bg-white/90 hover:scale-105 transition-all shadow-[0_0_40px_-10px_rgba(255,255,255,0.3)]"
          >
            Configurar Integração TMDB
          </Button>
          
          <p className="mt-8 text-[10px] uppercase tracking-widest font-semibold text-white/30">
            A chave é armazenada com segurança apenas no seu navegador local
          </p>
        </div>
      </div>
    )
  }

  // Fundo principal dinâmico
  const currentBackdrop = selectedMedia 
    ? (selectedMedia.isTvShow && selectedEpisodeKey && episodeDetails[selectedEpisodeKey]?.stillPath) 
        ? episodeDetails[selectedEpisodeKey].stillPath 
        : selectedMedia.backdropPath
    : heroMedia?.backdropPath

  const currentPoster = selectedMedia
    ? (selectedMedia.isTvShow && selectedEpisodeKey && episodeDetails[selectedEpisodeKey]?.stillPath)
        ? episodeDetails[selectedEpisodeKey].stillPath
        : selectedMedia.posterPath
    : heroMedia?.posterPath

  return (
    <div className="absolute inset-0 w-full h-full text-white overflow-hidden bg-black font-sans">
      
      {/* Imagem de Fundo (Backdrop) */}
      {currentBackdrop && (
        <div className="absolute inset-0 z-0">
          <img 
            key={currentBackdrop}
            src={currentBackdrop} 
            alt="Backdrop" 
            className="w-full h-full object-cover opacity-70 animate-in fade-in duration-1000"
          />
          {/* Gradientes para dar contraste (Estilo Infuse) */}
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
        </div>
      )}

      {/* HEADER FIXO / MENU SUPERIOR */}
      <header className="absolute top-0 w-full flex h-16 shrink-0 items-center justify-between gap-2 sm:gap-4 px-4 sm:px-6 z-50 text-white bg-gradient-to-b from-black/80 to-transparent">
        
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1 text-white/70 hover:text-white" />
            <Separator orientation="vertical" className="mr-2 data-vertical:h-4 data-vertical:self-auto bg-white/20 hidden sm:block" />
            <Breadcrumb className="hidden sm:block">
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbPage className="font-semibold text-white">Catálogo</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            {!selectedMedia ? (
              <div className="flex w-fit flex-nowrap gap-1 sm:gap-1.5 rounded-full bg-white/10 p-1 backdrop-blur-md border border-white/10">
                <button
                  onClick={() => setActiveFilter("all")}
                  className={`rounded-full px-3 py-1.5 sm:px-4 text-[10px] sm:text-xs font-semibold transition-all ${
                    activeFilter === "all" ? "bg-white text-black" : "text-white/70 hover:text-white hover:bg-white/10"
                  }`}
                >
                  Tudo
                </button>
                <button
                  onClick={() => setActiveFilter("movies")}
                  className={`rounded-full px-3 py-1.5 sm:px-4 text-[10px] sm:text-xs font-semibold transition-all ${
                    activeFilter === "movies" ? "bg-white text-black" : "text-white/70 hover:text-white hover:bg-white/10"
                  }`}
                >
                  Filmes
                </button>
                <button
                  onClick={() => setActiveFilter("series")}
                  className={`rounded-full px-3 py-1.5 sm:px-4 text-[10px] sm:text-xs font-semibold transition-all ${
                    activeFilter === "series" ? "bg-white text-black" : "text-white/70 hover:text-white hover:bg-white/10"
                  }`}
                >
                  Séries
                </button>
              </div>
            ) : (
              <button
                onClick={() => setSelectedMedia(null)}
                className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/10 transition-all w-fit"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
                <span className="font-semibold text-xs">Voltar</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4">
          {userData?.email && (
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-[10px] text-white/50 font-bold uppercase tracking-wider">Conta Conectada</span>
              <span className="text-xs font-semibold text-white/90">{userData.email}</span>
            </div>
          )}
          <Button onClick={() => {
            document.location.href = "/login";
            // Obs: idealmente chamaria o handleLogout aqui, ou redirecionaria
          }} variant="ghost" size="sm" className="gap-2 text-xs h-8 text-white hover:bg-white/10 hover:text-white">
            <HugeiconsIcon icon={LogoutIcon} strokeWidth={2} className="size-3.5" />
            Sair
          </Button>
        </div>
      </header>

      {/* Camada de Conteúdo */}
      <div className="relative z-10 flex flex-col h-full w-full pt-20 px-8 md:px-16 pb-8 overflow-y-auto">


        {/* ÁREA HERO (Esquerda) */}
        <div className={`flex flex-col gap-5 max-w-2xl animate-in slide-in-from-bottom-4 duration-500 ${selectedMedia ? 'mt-auto mb-10' : 'mt-4 mb-16'}`}>
          
          {/* Badges do TMDB e Tipo */}
          <div className="flex items-center gap-3">
            {(selectedMedia || heroMedia)?.voteAverage && (
              <span className="bg-amber-400 text-black font-black text-xs px-2 py-0.5 rounded-md flex items-center gap-1 shadow-lg">
                <svg className="h-3 w-3 fill-current" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
                {(selectedMedia || heroMedia)!.voteAverage!.toFixed(1)}
              </span>
            )}
            <span className="text-white/60 font-bold text-xs uppercase tracking-widest bg-white/10 px-2 py-0.5 rounded-md border border-white/10 backdrop-blur-sm">
              {(selectedMedia || heroMedia)?.isTvShow ? "TV Series" : "Movie"}
            </span>
          </div>

          {/* Título Grandioso */}
          <h1 className="text-5xl md:text-7xl font-black tracking-tight text-white drop-shadow-2xl uppercase leading-[0.9]">
            {(selectedMedia || heroMedia)?.title}
          </h1>

          {/* Metadados (No modo detalhe, mostra qual ep estamos) */}
          {selectedMedia?.isTvShow && selectedEpisodeKey && (
            <h2 className="text-xl md:text-2xl font-semibold text-white/90 drop-shadow-md">
              {selectedEpisodeKey.replace('S', 'T').replace('E', ' • E')} - {episodeDetails[selectedEpisodeKey]?.name || "Episódio"}
            </h2>
          )}

          <div className="flex flex-wrap items-center gap-3 text-sm font-semibold text-white/70 drop-shadow-md">
            {(selectedMedia || heroMedia)?.releaseDate && (
              <span>{new Date((selectedMedia || heroMedia)!.releaseDate!).getFullYear()}</span>
            )}
            <span>•</span>
            <span className="border border-white/30 px-1.5 rounded text-[10px] tracking-wider">1080p</span>
            <span>•</span>
            <span className="border border-white/30 px-1.5 rounded text-[10px] tracking-wider">DTS-HD MA 5.1</span>
          </div>

          <p className="text-sm md:text-base text-white/80 leading-relaxed line-clamp-3 md:line-clamp-4 drop-shadow-lg max-w-xl">
            {selectedMedia 
              ? (selectedMedia.isTvShow && selectedEpisodeKey && episodeDetails[selectedEpisodeKey]?.overview)
                  ? episodeDetails[selectedEpisodeKey].overview
                  : selectedMedia.overview
              : heroMedia?.overview}
          </p>

          {/* Botões de Ação */}
          <div className="flex items-center gap-4 mt-2">
            {!selectedMedia ? (
              <Button 
                onClick={() => setSelectedMedia(heroMedia)}
                className="rounded-full bg-white text-black hover:bg-white/90 font-bold px-8 h-12 text-lg shadow-xl hover:scale-105 transition-transform"
              >
                <svg className="h-6 w-6 mr-2 fill-current" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                Assistir
              </Button>
            ) : (
              // Botões da Tela de Detalhes
              <>
                {/* Se for filme, baixa direto. Se for série, baixa o episódio do torrent certo */}
                {(() => {
                  let fileIdToPlay: number | null = null;
                  let torrentIdToPlay: number | null = null;
                  
                  if (!selectedMedia.isTvShow) {
                    const firstT = selectedMedia.torrents[0];
                    if (firstT) {
                      torrentIdToPlay = firstT.torrent.id;
                      fileIdToPlay = getPreferredVideoFileId(firstT.torrent);
                    }
                  } else if (selectedSeason && selectedEpisodeKey && parsedEpisodes?.[selectedSeason]) {
                    // Encontra o arquivo do episódio atual
                    const eMatch = selectedEpisodeKey.match(/E(\d+)/);
                    if (eMatch) {
                      const epNum = parseInt(eMatch[1], 10).toString();
                      const epObjList = parsedEpisodes[selectedSeason][epNum];
                      if (epObjList && epObjList.length > 0) {
                        const epFile = epObjList[0];
                        torrentIdToPlay = epFile.torrent.id;
                        fileIdToPlay = epFile.isPack ? epFile.file.id : getPreferredVideoFileId(epFile.torrent);
                      }
                    }
                  }

                  const loadingKey = torrentIdToPlay + (fileIdToPlay ? `_${fileIdToPlay}` : '');
                  const isLoadingAction = actionLoading[loadingKey] !== null && actionLoading[loadingKey] !== undefined;

                  return (
                    <>
                      <Button 
                        disabled={!torrentIdToPlay || isLoadingAction}
                        onClick={() => torrentIdToPlay && handleOpenInPlayer(torrentIdToPlay, fileIdToPlay, loadingKey)}
                        className="rounded-full bg-white text-black hover:bg-white/90 font-bold px-8 h-12 text-base shadow-xl hover:scale-105 transition-transform"
                      >
                        <svg className="h-5 w-5 mr-2 fill-current" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                        Play no Player
                      </Button>
                      
                      <Button
                        variant="outline"
                        disabled={!torrentIdToPlay || isLoadingAction}
                        onClick={() => torrentIdToPlay && handleDownload(torrentIdToPlay, fileIdToPlay, loadingKey)}
                        className="rounded-full bg-white/10 hover:bg-white/20 text-white border-white/20 font-bold px-6 h-12 text-base backdrop-blur-md shadow-xl hover:scale-105 transition-transform"
                      >
                        Baixar
                      </Button>
                    </>
                  );
                })()}
              </>
            )}
          </div>
        </div>

        {/* CARROSSEL INFERIOR */}
        <div className="mt-auto">
          
          {/* Se Home View: Exibir todos os items do catálogo em grid */}
          {!selectedMedia && filteredMedia.length > 0 && (
            <div className="flex flex-col gap-3">
              <h3 className="text-lg font-bold text-white drop-shadow-md">Adicionados Recentemente</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8 gap-4 pb-6 pt-2">
                {filteredMedia.map((media) => {
                  const isSelected = heroMedia?.id === media.id;
                  return (
                    <div
                      key={media.id}
                      onClick={() => setSelectedMedia(media)}
                      onMouseEnter={() => setHeroMedia(media)}
                      className={`cursor-pointer transition-all duration-300 ${isSelected ? 'scale-105 z-10' : 'opacity-60 hover:opacity-100 hover:scale-100 scale-95'}`}
                    >
                      <div className={`aspect-[2/3] w-full rounded-xl overflow-hidden bg-zinc-800 shadow-xl ${isSelected ? 'ring-4 ring-white shadow-white/20' : 'ring-1 ring-white/10'}`}>
                        {media.posterPath ? (
                          <img src={media.posterPath as string} alt={media.title} className="w-full h-full object-cover" loading="lazy" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-center p-2 text-xs font-bold bg-zinc-900 text-zinc-500">{media.title}</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Se Details View & TV Show: Exibir episódios */}
          {selectedMedia && selectedMedia.isTvShow && parsedEpisodes && selectedSeason && (
            <div className="flex flex-col gap-6">
              
              {/* Abas de Temporada */}
              <div className="flex overflow-x-auto gap-2 pb-2 [&::-webkit-scrollbar]:hidden">
                {Object.keys(parsedEpisodes).map((season) => (
                  <button
                    key={season}
                    onClick={() => {
                      setSelectedSeason(season)
                      const eps = Object.keys(parsedEpisodes[season]).sort((a,b)=>parseInt(a)-parseInt(b))
                      if (eps.length > 0) {
                        setSelectedEpisodeKey(parsedEpisodes[season][eps[0]][0].seKey)
                      }
                    }}
                    className={`px-4 py-1.5 rounded-full text-sm font-bold transition-colors ${
                      selectedSeason === season 
                        ? 'bg-white text-black' 
                        : 'bg-white/10 hover:bg-white/20 text-white border border-white/10'
                    }`}
                  >
                    Season {season}
                  </button>
                ))}
              </div>

              {/* Lista Horizontal de Episódios */}
              <div className="flex overflow-x-auto gap-4 pb-6 snap-x pt-2 px-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
                {Object.keys(parsedEpisodes[selectedSeason]).map((epStr) => {
                  const epObjList = parsedEpisodes[selectedSeason][epStr];
                  if (!epObjList || epObjList.length === 0) return null;
                  
                  const seKey = epObjList[0].seKey;
                  const isSelected = selectedEpisodeKey === seKey;
                  const details = episodeDetails[seKey];
                  const hasImage = !!details?.stillPath;
                  
                  return (
                    <div
                      key={seKey}
                      onClick={() => setSelectedEpisodeKey(seKey)}
                      className={`snap-start shrink-0 flex flex-col gap-2 cursor-pointer transition-all duration-300 w-56 md:w-72 ${isSelected ? 'opacity-100 scale-105 mx-2' : 'opacity-50 hover:opacity-100'}`}
                    >
                      <div className={`aspect-video w-full rounded-xl overflow-hidden bg-zinc-800 shadow-xl relative ${isSelected ? 'ring-2 ring-white shadow-white/10' : 'ring-1 ring-white/10'}`}>
                        {hasImage ? (
                          <img src={details.stillPath as string} alt={details.name} className="w-full h-full object-cover" loading="lazy" />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center bg-zinc-900 text-zinc-500">
                            <svg className="h-8 w-8 mb-2 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                          </div>
                        )}
                        <div className="absolute bottom-2 right-2 bg-black/80 backdrop-blur-sm px-2 py-0.5 rounded text-[10px] font-bold text-white">
                          Ep {epStr}
                        </div>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-white truncate">{details?.name || `Episódio ${epStr}`}</span>
                        {epObjList.length > 1 && (
                          <span className="text-[10px] text-orange-400 font-bold">{epObjList.length} versões disponíveis</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Cast and Crew */}
          {selectedMedia && seriesCast.length > 0 && (
            <div className="flex flex-col gap-3 mt-4">
              <h3 className="text-lg font-bold text-white drop-shadow-md">Cast and Crew</h3>
              <div className="flex overflow-x-auto gap-4 pb-6 snap-x pt-2 px-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
                {seriesCast.map((cast) => (
                  <div key={cast.id} className="snap-start shrink-0 flex flex-col items-center gap-2 w-20 md:w-24">
                    <div className="w-16 h-16 md:w-20 md:h-20 rounded-full overflow-hidden bg-zinc-800 border border-white/10 shadow-lg">
                      {cast.profilePath ? (
                        <img src={cast.profilePath as string} alt={cast.name} className="w-full h-full object-cover" loading="lazy" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-zinc-900 text-zinc-500 font-bold text-xl">
                          {cast.name.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col items-center text-center">
                      <span className="text-xs font-bold text-white line-clamp-1">{cast.name}</span>
                      <span className="text-[10px] text-white/50 line-clamp-1">{cast.character}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  )
}
