/**
 * Background engine of the dsh-personalization plugin: the custom
 * background/video config, IndexedDB blob storage, body-level application
 * (data attributes, CSS variables, the fixed video layer), and every mutation
 * action. Persistence uses the SAME localStorage key and IndexedDB database as
 * the historical index.html customization layer, so existing user data carries
 * over when the plugin replaces it.
 */

export interface MediaRecord {
  id: string
  name: string
  addedAt: number
}

export interface GlassConfig {
  enabled: boolean
  blur: number
  sat: number
  opacity: number
  dispersion: number
}

export type BackgroundMode = 'default' | 'aurora' | 'image' | 'video'

export interface BackgroundConfig {
  mode: BackgroundMode
  imageId: string | null
  images: MediaRecord[]
  videoId: string | null
  videos: MediaRecord[]
  opacity: number
  glass: GlassConfig
}

const KEY = 'dsh.customBackground'
const DB_NAME = 'dsh-custom-bg'
const DB_STORE = 'images'
const MAX_IMAGES = 30
const MAX_EDGE = 2560
const THUMB_EDGE = 320
const MAX_VIDEOS = 10
const MAX_VIDEO_BYTES = 200 * 1024 * 1024

const GLASS_DEFAULTS = { blur: 56, sat: 70, opacity: 100, dispersion: 0 }

function normalizeGlass(g: unknown): GlassConfig {
  const out: GlassConfig = { enabled: false, ...GLASS_DEFAULTS }
  if (g === true) {
    out.enabled = true
  } else if (g !== null && typeof g === 'object') {
    const obj = g as Record<string, unknown>
    out.enabled = obj.enabled === true
    for (const key of Object.keys(GLASS_DEFAULTS) as (keyof typeof GLASS_DEFAULTS)[]) {
      const value = obj[key]
      if (typeof value === 'number' && Number.isFinite(value)) {
        out[key] = Math.max(0, Math.min(100, Math.round(value)))
      }
    }
  }
  return out
}

/* ---------- IndexedDB helpers ---------- */

let dbHandle: Promise<IDBDatabase> | null = null

function openDb(): Promise<IDBDatabase> {
  if (dbHandle) return dbHandle
  dbHandle = new Promise((resolve, reject) => {
    try {
      const req = indexedDB.open(DB_NAME, 1)
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(DB_STORE)) {
          req.result.createObjectStore(DB_STORE)
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error ?? new Error('indexeddb open failed'))
    } catch (e) {
      reject(e)
    }
  })
  return dbHandle
}

function idbTx<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T> | undefined): Promise<T | undefined> {
  return openDb().then((db) => new Promise<T | undefined>((resolve, reject) => {
    const tx = db.transaction(DB_STORE, mode)
    const store = tx.objectStore(DB_STORE)
    let out: IDBRequest<T> | undefined
    try {
      out = fn(store)
    } catch (e) {
      reject(e)
      return
    }
    tx.oncomplete = () => {
      resolve(out?.result !== undefined ? out.result : undefined)
    }
    tx.onerror = () => reject(tx.error ?? new Error('indexeddb tx'))
    tx.onabort = () => reject(tx.error ?? new Error('indexeddb tx abort'))
  }))
}

function idbPut(key: string, blob: Blob): Promise<unknown> {
  return idbTx('readwrite', (s) => s.put(blob, key))
}

function idbGet(key: string): Promise<Blob | undefined> {
  return idbTx('readonly', (s) => s.get(key))
}

function idbDel(key: string): Promise<unknown> {
  return idbTx('readwrite', (s) => s.delete(key))
}

function dataUrlToBlob(dataUrl: string): Blob {
  const comma = dataUrl.indexOf(',')
  const meta = dataUrl.slice(0, comma)
  const b64 = dataUrl.slice(comma + 1)
  const bin = atob(b64)
  const arr = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i)
  const m = /^data:([^;,]+)/.exec(meta)
  return new Blob([arr], { type: m ? m[1] : 'image/jpeg' })
}

/* ---------- config (localStorage, small metadata) ---------- */

function emptyConfig(): BackgroundConfig {
  return {
    mode: 'default',
    imageId: null,
    images: [],
    videoId: null,
    videos: [],
    opacity: 1,
    glass: normalizeGlass(false),
  }
}

interface LoadedImageRecord extends MediaRecord {
  dataUrl: string | null
}

interface RawConfig {
  mode?: unknown
  image?: unknown
  imageId?: unknown
  images?: unknown
  videoId?: unknown
  videos?: unknown
  opacity?: unknown
  glass?: unknown
}

function isBackgroundMode(value: unknown): value is BackgroundMode {
  return value === 'default' || value === 'aurora' || value === 'image' || value === 'video'
}

export function loadConfig(): BackgroundConfig {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return emptyConfig()
    const p = JSON.parse(raw) as RawConfig
    let mode: BackgroundMode = isBackgroundMode(p.mode) ? p.mode : 'default'

    const images: LoadedImageRecord[] = []
    if (Array.isArray(p.images)) {
      for (const r of p.images) {
        if (r !== null && typeof r === 'object' && typeof (r as { id?: unknown }).id === 'string') {
          const rec = r as Record<string, unknown>
          images.push({
            id: rec.id as string,
            name: typeof rec.name === 'string' && rec.name ? rec.name : 'image',
            addedAt: typeof rec.addedAt === 'number' ? rec.addedAt : 0,
            dataUrl: typeof rec.dataUrl === 'string' && rec.dataUrl ? rec.dataUrl : null,
          })
        }
      }
    } else if (typeof p.image === 'string' && p.image) {
      images.push({ id: 'img-legacy', name: 'background', addedAt: 0, dataUrl: p.image })
    }

    let imageId: string | null = null
    if (mode === 'image') {
      if (images.length === 0) {
        mode = 'default'
      } else {
        imageId = typeof p.imageId === 'string' ? p.imageId : images[images.length - 1]!.id
        if (!images.some((r) => r.id === imageId)) imageId = images[images.length - 1]!.id
      }
    }

    const videos: MediaRecord[] = []
    if (Array.isArray(p.videos)) {
      for (const r of p.videos) {
        if (r !== null && typeof r === 'object' && typeof (r as { id?: unknown }).id === 'string') {
          const rec = r as Record<string, unknown>
          videos.push({
            id: rec.id as string,
            name: typeof rec.name === 'string' && rec.name ? rec.name : 'video',
            addedAt: typeof rec.addedAt === 'number' ? rec.addedAt : 0,
          })
        }
      }
    }

    let videoId: string | null = null
    if (mode === 'video') {
      if (videos.length === 0) {
        mode = 'default'
      } else {
        videoId = typeof p.videoId === 'string' ? p.videoId : videos[videos.length - 1]!.id
        if (!videos.some((r) => r.id === videoId)) videoId = videos[videos.length - 1]!.id
      }
    }

    const result: BackgroundConfig = {
      mode,
      imageId,
      images: images.map(({ id, name, addedAt }) => ({ id, name, addedAt })),
      videoId,
      videos,
      opacity: typeof p.opacity === 'number' ? Math.min(1, Math.max(0, p.opacity)) : 1,
      glass: normalizeGlass(p.glass),
    }

    // One-time migration: any image record still carrying a legacy dataURL
    // moves into IndexedDB (stripped after saving).
    const needsMigration = images.some((r) => r.dataUrl !== null)
    if (needsMigration) {
      void migrateImageBlobs(result, images)
    }
    return result
  } catch {
    return emptyConfig()
  }
}

/**
 * The persisted mode BEFORE normalization: loadConfig demotes an empty
 * image/video mode back to "default", but the UI must keep the selected mode
 * and its upload button visible until the first upload lands.
 */
export function rawMode(): BackgroundMode {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return 'default'
    const p = JSON.parse(raw) as RawConfig
    return isBackgroundMode(p.mode) ? p.mode : 'default'
  } catch {
    return 'default'
  }
}

export function saveConfig(c: BackgroundConfig): boolean {
  try {
    const slim: {
      mode: BackgroundMode
      imageId: string | null
      images: { id: string; name: string; addedAt: number }[]
      videoId: string | null
      videos: { id: string; name: string; addedAt: number }[]
      opacity: number
      glass: GlassConfig
    } = {
      mode: c.mode,
      imageId: c.imageId,
      images: [],
      videoId: c.videoId,
      videos: [],
      opacity: typeof c.opacity === 'number' ? Math.min(1, Math.max(0, c.opacity)) : 1,
      glass: normalizeGlass(c.glass),
    }
    for (const rec of c.images) {
      slim.images.push({ id: rec.id, name: rec.name, addedAt: rec.addedAt })
    }
    for (const rec of c.videos) {
      slim.videos.push({ id: rec.id, name: rec.name, addedAt: rec.addedAt })
    }
    localStorage.setItem(KEY, JSON.stringify(slim))
    return true
  } catch {
    return false
  }
}

function migrateImageBlobs(c: BackgroundConfig, images: LoadedImageRecord[]): void {
  const pending: Promise<unknown>[] = []
  for (const rec of images) {
    if (rec.dataUrl !== null) {
      try {
        const blob = dataUrlToBlob(rec.dataUrl)
        pending.push(idbPut(`img:${rec.id}`, blob))
      } catch {
        // skip unreadable legacy data
      }
    }
  }
  if (pending.length > 0) {
    Promise.all(pending)
      .then(() => saveConfig(c))
      .catch(() => { /* keep metadata; blobs can be re-migrated later */ })
  }
}

/* ---------- apply (async: bytes come from IndexedDB) ---------- */

let currentUrl: string | null = null
let currentVideoUrl: string | null = null
let videoEl: HTMLVideoElement | null = null

function revokeCurrent(): void {
  if (currentUrl !== null) {
    try { URL.revokeObjectURL(currentUrl) } catch { /* noop */ }
    currentUrl = null
  }
}

function revokeCurrentVideo(): void {
  if (currentVideoUrl !== null) {
    try { URL.revokeObjectURL(currentVideoUrl) } catch { /* noop */ }
    currentVideoUrl = null
  }
}

function ensureVideoEl(): HTMLVideoElement {
  if (videoEl) return videoEl
  videoEl = document.createElement('video')
  videoEl.className = 'dsh-bg-video'
  videoEl.muted = true
  videoEl.loop = true
  videoEl.playsInline = true
  videoEl.autoplay = true
  videoEl.setAttribute('aria-hidden', 'true')
  videoEl.style.display = 'none'
  document.body.appendChild(videoEl)
  return videoEl
}

function hideVideo(): void {
  if (!videoEl) return
  videoEl.pause()
  videoEl.removeAttribute('src')
  videoEl.load()
  videoEl.style.display = 'none'
}

export function applyConfig(c: BackgroundConfig): void {
  const body = document.body
  body.style.background = ''
  body.style.removeProperty('--dsh-bg-img')
  body.style.removeProperty('--dsh-bg-opacity')

  if (c.glass.enabled) {
    body.setAttribute('data-dsh-glass', 'true')
    for (const key of ['blur', 'sat', 'opacity', 'dispersion'] as const) {
      body.style.setProperty(`--dsh-glass-${key}`, String(c.glass[key]))
    }
  } else {
    body.removeAttribute('data-dsh-glass')
    for (const key of ['blur', 'sat', 'opacity', 'dispersion'] as const) {
      body.style.removeProperty(`--dsh-glass-${key}`)
    }
  }

  revokeCurrent()
  revokeCurrentVideo()
  body.removeAttribute('data-dsh-bg')

  if (c.mode === 'aurora') {
    hideVideo()
    body.setAttribute('data-dsh-bg', 'aurora')
    return
  }

  const opacity = typeof c.opacity === 'number' ? Math.min(1, Math.max(0, c.opacity)) : 1

  function showImage(imgRef: string): void {
    body.setAttribute('data-dsh-bg', 'image')
    body.style.setProperty('--dsh-bg-img', `url("${imgRef}")`)
    body.style.setProperty('--dsh-bg-opacity', String(opacity))
  }

  if (c.mode === 'image' && c.imageId !== null) {
    hideVideo()
    idbGet(`img:${c.imageId}`).then((blob) => {
      if (blob && blob.size > 0) {
        const url = URL.createObjectURL(blob)
        currentUrl = url
        showImage(url)
        return
      }
      // Fallback: legacy dataURL still in metadata (migration pending/failed).
      for (const rec of c.images) {
        if (rec.id === c.imageId) {
          const legacy = (rec as MediaRecord & { dataUrl?: string | null }).dataUrl
          if (legacy) {
            showImage(legacy.replace(/"/g, '%22'))
          }
          return
        }
      }
    }).catch(() => { /* storage unavailable: keep default */ })
    return
  }

  if (c.mode === 'video' && c.videoId !== null) {
    idbGet(`video:${c.videoId}`).then((blob) => {
      if (!blob || blob.size === 0) return
      const url = URL.createObjectURL(blob)
      currentVideoUrl = url
      const v = ensureVideoEl()
      v.src = url
      v.style.opacity = String(opacity)
      body.setAttribute('data-dsh-bg', 'video')
      v.style.display = ''
      const playPromise = v.play()
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => { /* autoplay blocked: keep paused frame */ })
      }
    }).catch(() => { /* storage unavailable: keep default */ })
    return
  }

  hideVideo()
}

/** Revert every body-level effect (plugin unload). */
export function resetApplied(): void {
  hideVideo()
  revokeCurrent()
  revokeCurrentVideo()
  const body = document.body
  body.removeAttribute('data-dsh-bg')
  body.removeAttribute('data-dsh-glass')
  body.style.background = ''
  body.style.removeProperty('--dsh-bg-img')
  body.style.removeProperty('--dsh-bg-opacity')
  for (const key of ['blur', 'sat', 'opacity', 'dispersion'] as const) {
    body.style.removeProperty(`--dsh-glass-${key}`)
  }
}

/* ---------- actions ---------- */

function commit(c: BackgroundConfig): boolean {
  if (!saveConfig(c)) {
    alert('浏览器本地存储不可用，无法保存设置。')
    return false
  }
  applyConfig(c)
  return true
}

export function setMode(mode: BackgroundMode): void {
  const c = loadConfig()
  c.mode = isBackgroundMode(mode) ? mode : 'default'
  if (c.mode === 'image' && c.imageId === null && c.images.length > 0) {
    c.imageId = c.images[c.images.length - 1]!.id
  }
  if (c.mode === 'video' && c.videoId === null && c.videos.length > 0) {
    c.videoId = c.videos[c.videos.length - 1]!.id
  }
  commit(c)
}

export function selectImage(id: string): void {
  const c = loadConfig()
  if (!c.images.some((r) => r.id === id)) return
  c.mode = 'image'
  c.imageId = id
  commit(c)
}

export function removeImage(id: string): void {
  const c = loadConfig()
  const idx = c.images.findIndex((r) => r.id === id)
  if (idx < 0) return
  c.images.splice(idx, 1)
  if (c.imageId === id) {
    c.imageId = c.images.length > 0 ? c.images[c.images.length - 1]!.id : null
    c.mode = c.imageId !== null ? 'image' : 'default'
  }
  void idbDel(`img:${id}`)
  void idbDel(`thumb:${id}`)
  revokeThumb(id)
  commit(c)
}

export function selectVideo(id: string): void {
  const c = loadConfig()
  if (!c.videos.some((r) => r.id === id)) return
  c.mode = 'video'
  c.videoId = id
  commit(c)
}

export function removeVideo(id: string): void {
  const c = loadConfig()
  const idx = c.videos.findIndex((r) => r.id === id)
  if (idx < 0) return
  c.videos.splice(idx, 1)
  if (c.videoId === id) {
    c.videoId = c.videos.length > 0 ? c.videos[c.videos.length - 1]!.id : null
    c.mode = c.videoId !== null ? 'video' : 'default'
  }
  void idbDel(`video:${id}`)
  void idbDel(`vthumb:${id}`)
  revokeVThumb(id)
  commit(c)
}

export function setOpacity(value: number): void {
  const c = loadConfig()
  if (Number.isNaN(value)) return
  c.opacity = Math.min(1, Math.max(0, value))
  commit(c)
}

export function setGlass(on: boolean): void {
  const c = loadConfig()
  c.glass.enabled = on
  commit(c)
}

export function setGlassParam(key: keyof Omit<GlassConfig, 'enabled'>, value: number): void {
  if (!(key in GLASS_DEFAULTS)) return
  const c = loadConfig()
  if (Number.isNaN(value)) return
  c.glass[key] = Math.max(0, Math.min(100, Math.round(value)))
  commit(c)
}

export function resetGlass(): void {
  const c = loadConfig()
  const enabled = c.glass.enabled
  c.glass = normalizeGlass({ enabled })
  commit(c)
}

/* ---------- image processing ---------- */

export function processImageFile(file: File, done: () => void): void {
  if (!file || file.type.indexOf('image/') !== 0) {
    alert('请选择有效的图片文件。')
    return
  }
  const c = loadConfig()
  if (c.images.length >= MAX_IMAGES) {
    alert('最多保存 30 张背景图，请先删除部分图片。')
    return
  }
  const reader = new FileReader()
  reader.onload = () => {
    const img = new Image()
    img.onload = () => {
      const w = img.naturalWidth || img.width
      const h = img.naturalHeight || img.height
      const scale = Math.min(1, MAX_EDGE / Math.max(w, h))
      const cw = Math.max(1, Math.round(w * scale))
      const ch = Math.max(1, Math.round(h * scale))
      const canvas = document.createElement('canvas')
      canvas.width = cw
      canvas.height = ch
      canvas.getContext('2d')!.drawImage(img, 0, 0, cw, ch)

      const tScale = Math.min(1, THUMB_EDGE / Math.max(cw, ch))
      const tw = Math.max(1, Math.round(cw * tScale))
      const th = Math.max(1, Math.round(ch * tScale))
      const tCanvas = document.createElement('canvas')
      tCanvas.width = tw
      tCanvas.height = th
      tCanvas.getContext('2d')!.drawImage(canvas, 0, 0, tw, th)

      const id = `img-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
      const rec: MediaRecord = { id, name: file.name || 'image', addedAt: Date.now() }
      const isPng = file.type === 'image/png' && cw * ch <= 4e6
      const mime = isPng ? 'image/png' : 'image/jpeg'
      const quality = isPng ? undefined : 0.85

      function commitBlob(fullBlob: Blob | null): void {
        if (!fullBlob || fullBlob.size === 0) {
          alert('请选择有效的图片文件。')
          return
        }
        if (fullBlob.size > 10 * 1024 * 1024) {
          alert('图片处理后的体积过大，无法保存，请换一张小一点的图片。')
          return
        }
        tCanvas.toBlob((thumbBlob) => {
          const th = thumbBlob && thumbBlob.size > 0 ? thumbBlob : fullBlob
          Promise.all([
            idbPut(`img:${id}`, fullBlob),
            idbPut(`thumb:${id}`, th),
          ]).then(() => {
            const cc = loadConfig()
            cc.images.push(rec)
            cc.mode = 'image'
            cc.imageId = id
            if (!commit(cc)) return
            done()
          }).catch(() => {
            alert('浏览器本地数据库不可用，无法保存背景图片。')
          })
        }, 'image/jpeg', 0.72)
      }

      canvas.toBlob((fullBlob) => {
        if (mime === 'image/png' && fullBlob && fullBlob.size > 4 * 1024 * 1024) {
          canvas.toBlob(commitBlob, 'image/jpeg', 0.82)
          return
        }
        commitBlob(fullBlob)
      }, mime, quality)
    }
    img.onerror = () => alert('请选择有效的图片文件。')
    img.src = reader.result as string
  }
  reader.onerror = () => alert('请选择有效的图片文件。')
  reader.readAsDataURL(file)
}

/* ---------- video processing ---------- */

function isVideoFile(file: File): boolean {
  return file.type === 'video/mp4'
    || file.type === 'video/webm'
    || file.type === 'video/ogg'
    || /\.(mp4|webm|ogv)$/i.test(file.name || '')
}

function captureVideoThumb(file: File, done: (blob: Blob | null) => void): void {
  const url = URL.createObjectURL(file)
  const v = document.createElement('video')
  v.muted = true
  v.playsInline = true
  v.preload = 'auto'
  let settled = false
  function finish(blob: Blob | null): void {
    if (settled) return
    settled = true
    try { URL.revokeObjectURL(url) } catch { /* noop */ }
    done(blob)
  }
  v.onloadeddata = () => {
    try {
      if (v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0) {
        const scale = Math.min(1, THUMB_EDGE / Math.max(v.videoWidth, v.videoHeight))
        const w = Math.max(1, Math.round(v.videoWidth * scale))
        const h = Math.max(1, Math.round(v.videoHeight * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        canvas.getContext('2d')!.drawImage(v, 0, 0, w, h)
        canvas.toBlob(finish, 'image/jpeg', 0.72)
        return
      }
      finish(null)
    } catch {
      finish(null)
    }
  }
  v.onerror = () => finish(null)
  window.setTimeout(() => finish(null), 10000)
  v.src = url
}

export function processVideoFile(file: File, done: () => void): void {
  if (!isVideoFile(file)) {
    alert('请选择有效的视频文件（MP4/WebM）。')
    return
  }
  const c = loadConfig()
  if (c.videos.length >= MAX_VIDEOS) {
    alert('最多保存 10 个视频，请先删除部分视频。')
    return
  }
  if (file.size > MAX_VIDEO_BYTES) {
    alert('视频文件过大，无法保存，请选择 200MB 以内的视频。')
    return
  }
  const id = `vid-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  const rec: MediaRecord = { id, name: file.name || 'video', addedAt: Date.now() }
  captureVideoThumb(file, (thumbBlob) => {
    const writes: Promise<unknown>[] = [idbPut(`video:${id}`, file)]
    if (thumbBlob) writes.push(idbPut(`vthumb:${id}`, thumbBlob))
    Promise.all(writes).then(() => {
      const cc = loadConfig()
      cc.videos.push(rec)
      cc.mode = 'video'
      cc.videoId = id
      if (!commit(cc)) return
      done()
    }).catch(() => {
      alert('浏览器本地数据库不可用，无法保存背景图片。')
    })
  })
}

/* ---------- gallery thumbnails (resolved to object URLs for React) ---------- */

const thumbUrls = new Map<string, string>()
const vthumbUrls = new Map<string, string>()

function revokeThumb(id: string): void {
  const u = thumbUrls.get(id)
  if (u !== undefined) {
    try { URL.revokeObjectURL(u) } catch { /* noop */ }
    thumbUrls.delete(id)
  }
}

function revokeVThumb(id: string): void {
  const u = vthumbUrls.get(id)
  if (u !== undefined) {
    try { URL.revokeObjectURL(u) } catch { /* noop */ }
    vthumbUrls.delete(id)
  }
}

export function loadImageThumb(id: string): Promise<string | null> {
  const cached = thumbUrls.get(id)
  if (cached !== undefined) return Promise.resolve(cached)
  return idbGet(`thumb:${id}`)
    .then((blob) => (blob && blob.size > 0 ? blob : idbGet(`img:${id}`)))
    .then((blob) => {
      if (!blob || blob.size === 0) return null
      const url = URL.createObjectURL(blob)
      thumbUrls.set(id, url)
      return url
    })
    .catch(() => null)
}

export function loadVideoThumb(id: string): Promise<string | null> {
  const cached = vthumbUrls.get(id)
  if (cached !== undefined) return Promise.resolve(cached)
  return idbGet(`vthumb:${id}`)
    .then((blob) => (blob && blob.size > 0 ? blob : idbGet(`video:${id}`)))
    .then((blob) => {
      if (!blob || blob.size === 0) return null
      const url = URL.createObjectURL(blob)
      vthumbUrls.set(id, url)
      return url
    })
    .catch(() => null)
}

/** Drop every cached thumbnail URL (plugin unload). */
export function resetThumbCache(): void {
  for (const id of [...thumbUrls.keys()]) revokeThumb(id)
  for (const id of [...vthumbUrls.keys()]) revokeVThumb(id)
}
