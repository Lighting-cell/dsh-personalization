/**
 * The 个性化 (Personalization) settings section: custom image/video
 * backgrounds with galleries and the liquid-glass effect with adjustable
 * parameters. State lives in localStorage/IndexedDB through background.ts;
 * the component re-reads the config after every mutation and resolves gallery
 * thumbnails asynchronously.
 */
import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, MouseEvent, ReactNode } from 'react'
import {
  loadConfig,
  loadImageThumb,
  loadVideoThumb,
  processImageFile,
  processVideoFile,
  rawMode,
  removeImage,
  removeVideo,
  resetGlass,
  selectImage,
  selectVideo,
  setGlass,
  setGlassParam,
  setMode,
  setOpacity,
  type BackgroundConfig,
  type BackgroundMode,
  type GlassConfig,
  type MediaRecord,
} from './background.ts'
import type { PersonalizationKey } from './locales.ts'

/** Injected dependencies of {@link PersonalizationSection} (slot `inject`). */
export interface PersonalizationSectionInjected {
  /** Section copy. */
  t: (key: PersonalizationKey) => string
}

/**
 * Props delivered by the slot outlet: the inject face spread flat (the
 * renderer erases the share boundary at the render call).
 */
export type PersonalizationSectionProps = Partial<PersonalizationSectionInjected>

const MODES: readonly { mode: BackgroundMode; label: PersonalizationKey }[] = [
  { mode: 'default', label: 'default' },
  { mode: 'aurora', label: 'aurora' },
  { mode: 'image', label: 'image' },
  { mode: 'video', label: 'video' },
]

const GLASS_PARAMS: readonly { key: keyof Omit<GlassConfig, 'enabled'>; label: PersonalizationKey }[] = [
  { key: 'blur', label: 'glassBlur' },
  { key: 'sat', label: 'glassSat' },
  { key: 'opacity', label: 'glassOpacity' },
  { key: 'dispersion', label: 'glassDispersion' },
]

/**
 * Render the Personalization section content column.
 * @param props - composed slot props.
 * @returns the section element tree.
 */
export function PersonalizationSection({ t }: PersonalizationSectionProps) {
  // The inject face may not be wired yet on the first render pass.
  if (t === undefined) return null
  const [config, setConfig] = useState<BackgroundConfig>(() => loadConfig())
  const [thumbs, setThumbs] = useState<Record<string, string>>({})
  const [vthumbs, setVthumbs] = useState<Record<string, string>>({})
  const imageInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)

  const uiMode = rawMode()
  const refresh = (): void => setConfig(loadConfig())

  // Resolve gallery thumbnails whenever the media inventory changes.
  useEffect(() => {
    let alive = true
    const nextThumbs: Record<string, string> = {}
    const nextVthumbs: Record<string, string> = {}
    Promise.all([
      ...config.images.map(async (rec) => {
        const url = await loadImageThumb(rec.id)
        if (url !== null && alive) nextThumbs[rec.id] = url
      }),
      ...config.videos.map(async (rec) => {
        const url = await loadVideoThumb(rec.id)
        if (url !== null && alive) nextVthumbs[rec.id] = url
      }),
    ]).then(() => {
      if (alive) {
        setThumbs(nextThumbs)
        setVthumbs(nextVthumbs)
      }
    })
    return () => { alive = false }
  }, [config])

  const glassOn = config.glass.enabled
  const hasActiveMedia = (config.mode === 'image' && config.imageId !== null)
    || (config.mode === 'video' && config.videoId !== null)

  function onImageChange(e: ChangeEvent<HTMLInputElement>): void {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    processImageFile(file, refresh)
  }

  function onVideoChange(e: ChangeEvent<HTMLInputElement>): void {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    processVideoFile(file, refresh)
  }

  function onPageClick(e: MouseEvent<HTMLDivElement>): void {
    const target = e.target as HTMLElement
    const delImage = target.closest('[data-dsh-bg-del]')
    if (delImage) {
      removeImage(delImage.getAttribute('data-dsh-bg-del')!)
      refresh()
      return
    }
    const delVideo = target.closest('[data-dsh-bg-vdel]')
    if (delVideo) {
      removeVideo(delVideo.getAttribute('data-dsh-bg-vdel')!)
      refresh()
      return
    }
    const imageItem = target.closest('[data-dsh-bg-select]')
    if (imageItem) {
      selectImage(imageItem.getAttribute('data-dsh-bg-select')!)
      refresh()
      return
    }
    const videoItem = target.closest('[data-dsh-bg-vselect]')
    if (videoItem) {
      selectVideo(videoItem.getAttribute('data-dsh-bg-vselect')!)
      refresh()
    }
  }

  function renderGalleryItem(
    rec: MediaRecord,
    isSelected: boolean,
    selectAttr: string,
    delAttr: string,
    thumb: string | undefined,
    title: string,
  ): ReactNode {
    return (
      <div
        className={'dsh-bg-item' + (isSelected ? ' dsh-bg-item-selected' : '')}
        data-dsh-bg-select={selectAttr === 'data-dsh-bg-select' ? rec.id : undefined}
        data-dsh-bg-vselect={selectAttr === 'data-dsh-bg-vselect' ? rec.id : undefined}
        title={rec.name}
      >
        {thumb !== undefined ? <img src={thumb} alt={rec.name} /> : <img alt={rec.name} />}
        <button
          type="button"
          className="dsh-bg-del"
          data-dsh-bg-del={delAttr === 'data-dsh-bg-del' ? rec.id : undefined}
          data-dsh-bg-vdel={delAttr === 'data-dsh-bg-vdel' ? rec.id : undefined}
          title={title}
        >
          ×
        </button>
      </div>
    )
  }

  return (
    <div className="dsh-bg-page" data-dsh-bg-page="true" onClick={onPageClick}>
      {/* --- group: custom background --- */}
      <div className="dsh-bg-group">
        <div className="dsh-bg-title">{t('title')}</div>
        <div className="dsh-bg-options">
          {MODES.map(({ mode, label }) => (
            <button
              key={mode}
              type="button"
              className={'dsh-bg-opt' + (uiMode === mode ? ' dsh-bg-selected' : '')}
              onClick={() => { setMode(mode); refresh() }}
            >
              {t(label)}
            </button>
          ))}
          {uiMode === 'image' && (
            <button type="button" className="dsh-bg-opt" onClick={() => imageInputRef.current?.click()}>
              {t('upload')}
            </button>
          )}
          {uiMode === 'video' && (
            <button type="button" className="dsh-bg-opt" onClick={() => videoInputRef.current?.click()}>
              {t('uploadVideo')}
            </button>
          )}
          <input ref={imageInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onImageChange} />
          <input ref={videoInputRef} type="file" accept="video/mp4,video/webm,video/ogg" style={{ display: 'none' }} onChange={onVideoChange} />
        </div>

        {config.images.length > 0 && (
          <>
            <div className="dsh-bg-gallery-label">{t('imgGalleryLabel')}</div>
            <div className="dsh-bg-gallery">
              {config.images.map((rec) => renderGalleryItem(
                rec,
                config.mode === 'image' && config.imageId === rec.id,
                'data-dsh-bg-select',
                'data-dsh-bg-del',
                thumbs[rec.id],
                t('removeTitle'),
              ))}
            </div>
          </>
        )}
        {config.videos.length > 0 && (
          <>
            <div className="dsh-bg-gallery-label">{t('videoGalleryLabel')}</div>
            <div className="dsh-bg-gallery">
              {config.videos.map((rec) => renderGalleryItem(
                rec,
                config.mode === 'video' && config.videoId === rec.id,
                'data-dsh-bg-vselect',
                'data-dsh-bg-vdel',
                vthumbs[rec.id],
                t('removeVideoTitle'),
              ))}
            </div>
          </>
        )}

        <div className="dsh-bg-opacity-row" data-visible={hasActiveMedia ? 'true' : 'false'}>
          <span className="dsh-bg-opacity-label">{t('opacity')}</span>
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            className="dsh-bg-opacity-range"
            value={Math.round(config.opacity * 100)}
            onChange={(e) => { setOpacity(Number(e.target.value) / 100); refresh() }}
          />
          <span className="dsh-bg-opacity-value">{Math.round(config.opacity * 100)}%</span>
        </div>
      </div>

      {/* --- group: liquid glass --- */}
      <div className="dsh-bg-group">
        <div className="dsh-bg-title">{t('glass')}</div>
        <div className="dsh-bg-options">
          <button
            type="button"
            className={'dsh-bg-opt' + (glassOn ? ' dsh-bg-selected' : '')}
            onClick={() => { setGlass(!glassOn); refresh() }}
          >
            {t(glassOn ? 'glassOff' : 'glassOn')}
          </button>
        </div>
        <div className="dsh-bg-glass-panel" data-open={glassOn ? 'true' : 'false'}>
          <div className="dsh-bg-glass-tools">
            <button type="button" className="dsh-bg-opt" onClick={() => { resetGlass(); refresh() }}>
              {t('glassReset')}
            </button>
          </div>
          {GLASS_PARAMS.map(({ key, label }) => (
            <div key={key} className="dsh-bg-glass-row">
              <span className="dsh-bg-glass-label">{t(label)}</span>
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                className="dsh-bg-glass-range"
                value={config.glass[key]}
                onChange={(e) => { setGlassParam(key, Number(e.target.value)); refresh() }}
              />
              <span className="dsh-bg-glass-value">{config.glass[key]}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
