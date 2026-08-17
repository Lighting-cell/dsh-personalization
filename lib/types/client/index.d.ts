/**
 * dsh-personalization, browser half: registers the 个性化 (Personalization)
 * settings section, injects the feature's global stylesheet, and applies the
 * persisted background/video/glass state at boot (and on cross-tab changes).
 * All persistence is browser-local (localStorage metadata + IndexedDB blobs),
 * so the plugin needs no host settings namespace.
 */
import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client';
import { type PersonalizationKey } from './locales.ts';
declare module '@deepseek-ai/dsh-client-ui-slots' {
    interface LocaleNamespaceMap {
        /** Personalization section copy. */
        'personalization': PersonalizationKey;
    }
}
/** Services required by this plugin. */
export declare const inject: string[];
/**
 * Plugin body: styles + boot apply + the settings section registration.
 * @param ctx - client root context.
 */
export declare function apply(ctx: ClientContext): void;
