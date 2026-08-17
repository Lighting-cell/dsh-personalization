/**
 * Background engine of the dsh-personalization plugin: the custom
 * background/video config, IndexedDB blob storage, body-level application
 * (data attributes, CSS variables, the fixed video layer), and every mutation
 * action. Persistence uses the SAME localStorage key and IndexedDB database as
 * the historical index.html customization layer, so existing user data carries
 * over when the plugin replaces it.
 */
export interface MediaRecord {
    id: string;
    name: string;
    addedAt: number;
}
export interface GlassConfig {
    enabled: boolean;
    blur: number;
    sat: number;
    opacity: number;
    dispersion: number;
}
export type BackgroundMode = 'default' | 'aurora' | 'image' | 'video';
export interface BackgroundConfig {
    mode: BackgroundMode;
    imageId: string | null;
    images: MediaRecord[];
    videoId: string | null;
    videos: MediaRecord[];
    opacity: number;
    glass: GlassConfig;
}
export declare function loadConfig(): BackgroundConfig;
/**
 * The persisted mode BEFORE normalization: loadConfig demotes an empty
 * image/video mode back to "default", but the UI must keep the selected mode
 * and its upload button visible until the first upload lands.
 */
export declare function rawMode(): BackgroundMode;
export declare function saveConfig(c: BackgroundConfig): boolean;
export declare function applyConfig(c: BackgroundConfig): void;
/** Revert every body-level effect (plugin unload). */
export declare function resetApplied(): void;
export declare function setMode(mode: BackgroundMode): void;
export declare function selectImage(id: string): void;
export declare function removeImage(id: string): void;
export declare function selectVideo(id: string): void;
export declare function removeVideo(id: string): void;
export declare function setOpacity(value: number): void;
export declare function setGlass(on: boolean): void;
export declare function setGlassParam(key: keyof Omit<GlassConfig, 'enabled'>, value: number): void;
export declare function resetGlass(): void;
export declare function processImageFile(file: File, done: () => void): void;
export declare function processVideoFile(file: File, done: () => void): void;
export declare function loadImageThumb(id: string): Promise<string | null>;
export declare function loadVideoThumb(id: string): Promise<string | null>;
/** Drop every cached thumbnail URL (plugin unload). */
export declare function resetThumbCache(): void;
