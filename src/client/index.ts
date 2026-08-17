/**
 * dsh-personalization, browser half: registers the 个性化 (Personalization)
 * settings section, injects the feature's global stylesheet, and applies the
 * persisted background/video/glass state at boot (and on cross-tab changes).
 * All persistence is browser-local (localStorage metadata + IndexedDB blobs),
 * so the plugin needs no host settings namespace.
 */
import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client'
// Type-only: pulls the locale plugin's Context merge (ctx.locale).
import type {} from '@deepseek-ai/dsh-client-locale/client'
// Type-only: pulls the settings-surface SlotMap merge ('settings.section').
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import { applyConfig, loadConfig, resetApplied, resetThumbCache } from './background.ts'
import { en, zh, type PersonalizationKey } from './locales.ts'
import { PersonalizationSection } from './section.tsx'
import { injectStyles, removeStyles } from './styles.ts'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    /** Personalization section copy. */
    'personalization': PersonalizationKey
  }
}

/** Dictionary namespace owned by this plugin. */
const NS = 'personalization'

/** Settings-section ledger id and nav order (after Agent 预设 at 20). */
const SECTION_ID = 'personalization'
const SECTION_ORDER = 30

/** Services required by this plugin. */
export const inject = ['slots', 'locale']

/**
 * Plugin body: styles + boot apply + the settings section registration.
 * @param ctx - client root context.
 */
export function apply(ctx: ClientContext): void {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-personalization: dictionaries')

  ctx.effect(() => {
    injectStyles()
    applyConfig(loadConfig())
    const onStorage = (e: StorageEvent): void => {
      if (e.key === 'dsh.customBackground') applyConfig(loadConfig())
    }
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('storage', onStorage)
      resetApplied()
      resetThumbCache()
      removeStyles()
    }
  }, 'dsh-personalization: styles + boot apply')

  const t = ctx.locale.bind(NS) as (key: PersonalizationKey) => string
  ctx.slots.inject('settings.section', () => ctx.slots.register({
    name: 'settings.section',
    id: SECTION_ID,
    order: SECTION_ORDER,
    label: () => t('nav'),
    inject: () => ({ t }),
  }, PersonalizationSection))
}
