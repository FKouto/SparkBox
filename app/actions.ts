"use server"

import { cookies } from "next/headers"

interface TorBoxUserResponse {
  success: boolean
  error?: string
  detail?: string
  data?: {
    email: string
    customer_id: string
    is_premium: boolean
    premium_until: string | null
    auth_id: string
  }
}

// Função auxiliar para extrair mensagens de erro da API do TorBox de forma robusta e amigável.
// Evita que objetos ou arrays do campo 'detail' ou 'error' sejam exibidos como [object Object] no frontend.
function formatErrorMessage(errData: any, defaultMsg: string): string {
  if (!errData) return defaultMsg
  
  if (errData.detail !== undefined && errData.detail !== null) {
    if (typeof errData.detail === "string") {
      return errData.detail
    }
    if (Array.isArray(errData.detail)) {
      return errData.detail.map((d: any) => d.msg || d.message || JSON.stringify(d)).join(", ")
    }
    return JSON.stringify(errData.detail)
  }
  
  if (errData.error !== undefined && errData.error !== null) {
    if (typeof errData.error === "string") {
      return errData.error
    }
    if (Array.isArray(errData.error)) {
      return errData.error.map((d: any) => d.msg || d.message || JSON.stringify(d)).join(", ")
    }
    return JSON.stringify(errData.error)
  }
  
  return defaultMsg
}

export async function loginWithTorBoxKey(apiKey: string) {
  if (!apiKey || apiKey.trim() === "") {
    return { success: false, error: "A chave de API não pode estar vazia." }
  }

  try {
    const res = await fetch("https://api.torbox.app/v1/api/user/me", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey.trim()}`,
      },
      // Evita cachear a requisição de validação
      cache: "no-store",
    })

    if (!res.ok) {
      if (res.status === 403 || res.status === 401) {
        return { success: false, error: "Chave de API inválida ou expirada." }
      }
      
      try {
        const errData = await res.json()
        return { 
          success: false, 
          error: formatErrorMessage(errData, `Erro na validação do token (HTTP ${res.status}).`) 
        }
      } catch {
        return { success: false, error: `Erro na validação do token (HTTP ${res.status}).` }
      }
    }

    const data: TorBoxUserResponse = await res.json()
    
    if (!data.success) {
      return { 
        success: false, 
        error: formatErrorMessage(data, "O TorBox reportou falha na autenticação.") 
      }
    }

    // Se chegou aqui, a chave é válida! Vamos salvar o cookie no servidor.
    const cookieStore = await cookies()
    cookieStore.set("torbox_api_key", apiKey.trim(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 dias de expiração
    })

    return { success: true }
  } catch (error) {
    console.error("Erro ao conectar à API do TorBox:", error)
    return { 
      success: false, 
      error: "Falha na conexão com a API do TorBox. Verifique sua conexão com a internet." 
    }
  }
}

export async function logout() {
  try {
    const cookieStore = await cookies()
    cookieStore.delete("torbox_api_key")
    return { success: true }
  } catch (error) {
    console.error("Erro ao remover cookie de sessão:", error)
    return { success: false, error: "Erro ao encerrar a sessão." }
  }
}

export async function getTorrentDownloadLink(torrentId: number, fileId?: number | string | null) {
  const cookieStore = await cookies()
  const apiKey = cookieStore.get("torbox_api_key")?.value

  if (!apiKey) {
    return { success: false, error: "Usuário não autenticado." }
  }

  try {
    const url = fileId !== undefined && fileId !== null
      ? `https://api.torbox.app/v1/api/torrents/requestdl?token=${encodeURIComponent(apiKey)}&torrent_id=${torrentId}&file_id=${fileId}`
      : `https://api.torbox.app/v1/api/torrents/requestdl?token=${encodeURIComponent(apiKey)}&torrent_id=${torrentId}&zip_link=true`

    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      cache: "no-store",
    })

    if (!res.ok) {
      try {
        const errData = await res.json()
        return { 
          success: false, 
          error: formatErrorMessage(errData, `Erro ao solicitar link de download (HTTP ${res.status}).`)
        }
      } catch {
        return { success: false, error: `Erro ao solicitar link de download (HTTP ${res.status}).` }
      }
    }

    const data = await res.json()
    if (!data.success) {
      return { 
        success: false, 
        error: formatErrorMessage(data, "Erro ao obter link de download.")
      }
    }

    return { success: true, downloadUrl: data.data }
  } catch (error) {
    console.error("Erro ao obter link de download do TorBox:", error)
    return { success: false, error: "Falha na conexão ao obter o link." }
  }
}

export async function deleteTorrent(torrentId: number) {
  const cookieStore = await cookies()
  const apiKey = cookieStore.get("torbox_api_key")?.value

  if (!apiKey) {
    return { success: false, error: "Usuário não autenticado." }
  }

  try {
    const res = await fetch("https://api.torbox.app/v1/api/torrents/controltorrent", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        torrent_id: torrentId,
        operation: "delete",
      }),
      cache: "no-store",
    })

    if (!res.ok) {
      try {
        const errData = await res.json()
        return { 
          success: false, 
          error: formatErrorMessage(errData, `Erro ao deletar torrent (HTTP ${res.status}).`)
        }
      } catch {
        return { success: false, error: `Erro ao deletar torrent (HTTP ${res.status}).` }
      }
    }

    const data = await res.json()
    if (!data.success) {
      return { 
        success: false, 
        error: formatErrorMessage(data, "O TorBox falhou ao deletar o torrent.")
      }
    }

    return { success: true }
  } catch (error) {
    console.error("Erro ao deletar torrent no TorBox:", error)
    return { success: false, error: "Falha na conexão ao deletar o torrent." }
  }
}

export async function addTorrentMagnet(magnetLink: string) {
  const cookieStore = await cookies()
  const apiKey = cookieStore.get("torbox_api_key")?.value

  if (!apiKey) {
    return { success: false, error: "Usuário não autenticado." }
  }

  try {
    const formData = new FormData()
    formData.append("magnet", magnetLink.trim())

    const res = await fetch("https://api.torbox.app/v1/api/torrents/createtorrent", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: formData,
      cache: "no-store",
    })

    if (!res.ok) {
      try {
        const errData = await res.json()
        return { 
          success: false, 
          error: formatErrorMessage(errData, `Erro ao adicionar torrent (HTTP ${res.status}).`)
        }
      } catch {
        return { success: false, error: `Erro ao adicionar torrent (HTTP ${res.status}).` }
      }
    }

    const data = await res.json()
    if (!data.success) {
      return { 
        success: false, 
        error: formatErrorMessage(data, "O TorBox falhou ao adicionar o torrent.")
      }
    }

    return { success: true }
  } catch (error) {
    console.error("Erro ao adicionar torrent no TorBox:", error)
    return { success: false, error: "Falha na conexão ao adicionar o torrent." }
  }
}
