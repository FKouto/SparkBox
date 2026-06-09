export interface TorBoxUserData {
  id: number
  auth_id: string
  created_at: string
  updated_at: string
  plan: number
  total_downloaded: number
  customer: string
  is_subscribed: boolean
  premium_expires_at: string | null
  cooldown_until: string | null
  email: string
  user_referral: string
  base_email: string
  total_bytes_downloaded: number
  total_bytes_uploaded: number
  torrents_downloaded: number
  web_downloads_downloaded: number
  usenet_downloads_downloaded: number
  additional_concurrent_slots: number
  long_term_seeding: boolean
  long_term_storage: boolean
  is_vendor: boolean
  vendor_id: string | null
  purchases_referred: number
  // Campos legados para compatibilidade
  customer_id?: string
  is_premium?: boolean
  premium_until?: string | null
}

export interface TorBoxTorrent {
  id: number
  name: string
  status: string // "completed", "downloading", "paused", "cached", "stalled (no seeds)", etc.
  size: number // em bytes
  progress: number // valor de 0 a 1 representando a porcentagem
  download_speed: number // bytes/s
  upload_speed: number // bytes/s
  created_at?: string
  updated_at?: string
  hash?: string
  magnet?: string
  eta?: number // tempo estimado em segundos
  peers?: number
  seeds?: number
  files?: TorBoxFile[]
  download_finished?: boolean
  cached?: boolean
}

export interface TorBoxFile {
  id: number
  name: string
  size?: number
}

export interface TorBoxResponse<T> {
  success: boolean
  error: string | null
  detail: string
  data: T
}
