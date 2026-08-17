/**
 * Global stylesheet of the dsh-personalization plugin: the custom
 * background/video/aurora layers, the liquid-glass treatment (surfaces,
 * buttons, message bubbles), and the settings-section page chrome. Injected
 * into <head> at plugin apply and removed on unload.
 */
export const STYLES = String.raw`      /* ===== DeepSeek Harness 个性化 (Personalization) settings module =====
         User customization: a settings nav entry whose page hosts the custom
         background and liquid-glass groups. Remove this <style> block AND the
         matching <script id="dsh-custom-bg-runtime"> at the end of the page to
         restore the default background and settings surface. */

      /* --- translucent app surfaces while a custom background is active --- */
      body[data-dsh-bg="aurora"] {
        --dsw-alias-bg-base: rgba(255, 255, 255, 0.55) !important;
        --dsw-specific-sidebar-fill: rgba(244, 246, 250, 0.72) !important;
      }
      body[data-ds-dark-theme][data-dsh-bg="aurora"] {
        --dsw-alias-bg-base: rgba(6, 10, 20, 0.55) !important;
        --dsw-specific-sidebar-fill: rgba(13, 17, 30, 0.72) !important;
      }
      /* image mode: the surface translucency follows the opacity knob INVERSE —
         at 100% opacity the image shows at full brightness (surfaces fully
         transparent, no theme wash), at 0% the theme surface returns */
      body[data-dsh-bg="image"] {
        --dsw-alias-bg-base: rgba(255, 255, 255, calc(1 - var(--dsh-bg-opacity, 1))) !important;
        --dsw-specific-sidebar-fill: rgba(244, 246, 250, calc(1 - var(--dsh-bg-opacity, 1))) !important;
      }
      body[data-ds-dark-theme][data-dsh-bg="image"] {
        --dsw-alias-bg-base: rgba(6, 10, 20, calc(1 - var(--dsh-bg-opacity, 1))) !important;
        --dsw-specific-sidebar-fill: rgba(13, 17, 30, calc(1 - var(--dsh-bg-opacity, 1))) !important;
      }
      /* video mode: same inverse-opacity surface translucency as image mode */
      body[data-dsh-bg="video"] {
        --dsw-alias-bg-base: rgba(255, 255, 255, calc(1 - var(--dsh-bg-opacity, 1))) !important;
        --dsw-specific-sidebar-fill: rgba(244, 246, 250, calc(1 - var(--dsh-bg-opacity, 1))) !important;
      }
      body[data-ds-dark-theme][data-dsh-bg="video"] {
        --dsw-alias-bg-base: rgba(6, 10, 20, calc(1 - var(--dsh-bg-opacity, 1))) !important;
        --dsw-specific-sidebar-fill: rgba(13, 17, 30, calc(1 - var(--dsh-bg-opacity, 1))) !important;
      }

      /* --- aurora mode --- */
      body[data-dsh-bg="aurora"] {
        background: linear-gradient(135deg, #eef4ff 0%, #f6f0ff 45%, #e8f4ff 100%) !important;
        background-attachment: fixed !important;
      }
      body[data-ds-dark-theme][data-dsh-bg="aurora"] {
        background: linear-gradient(135deg, #0b1226 0%, #120d24 45%, #08182b 100%) !important;
        background-attachment: fixed !important;
      }
      body[data-dsh-bg="aurora"]::before {
        content: "";
        position: fixed;
        inset: -25%;
        z-index: -1;
        pointer-events: none;
        background:
          radial-gradient(closest-side, rgba(80, 140, 255, 0.45), transparent 70%),
          radial-gradient(closest-side, rgba(168, 85, 247, 0.4), transparent 70%),
          radial-gradient(closest-side, rgba(34, 211, 238, 0.35), transparent 70%);
        background-size: 45% 45%, 55% 55%, 50% 50%;
        background-position: 15% 20%, 85% 15%, 50% 90%;
        background-repeat: no-repeat;
        filter: blur(28px) saturate(1.15);
        animation: dsh-aurora 26s ease-in-out infinite alternate;
      }
      body[data-ds-dark-theme][data-dsh-bg="aurora"]::before {
        background:
          radial-gradient(closest-side, rgba(37, 99, 235, 0.5), transparent 70%),
          radial-gradient(closest-side, rgba(147, 51, 234, 0.45), transparent 70%),
          radial-gradient(closest-side, rgba(14, 165, 233, 0.4), transparent 70%);
      }
      @keyframes dsh-aurora {
        0%   { transform: translate3d(0, 0, 0) rotate(0deg) scale(1); }
        50%  { transform: translate3d(-3%, 2%, 0) rotate(2deg) scale(1.06); }
        100% { transform: translate3d(3%, -2%, 0) rotate(-2deg) scale(1.02); }
      }
      @media (prefers-reduced-motion: reduce) {
        body[data-dsh-bg="aurora"]::before { animation: none !important; }
      }

      /* --- custom image mode (image layer in ::before) --- */
      body[data-dsh-bg="image"]::before {
        content: "";
        position: fixed;
        inset: 0;
        z-index: -1;
        pointer-events: none;
        background-image: var(--dsh-bg-img, none);
        background-repeat: no-repeat;
        background-position: center;
        background-size: cover;
        opacity: var(--dsh-bg-opacity, 1);
      }
      /* --- custom video mode (a real <video> layer behind the app) --- */
      body[data-dsh-bg="video"] {
        background: #000 !important;
      }
      .dsh-bg-video {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        z-index: -1;
        pointer-events: none;
        background: transparent;
      }

      /* --- injected settings nav entry (matches the shell's nav cell) --- */
      .dsh-bg-nav {
        box-sizing: border-box;
        display: flex;
        align-items: center;
        gap: 8px;
        height: 40px;
        padding: 9px 16px 9px 12px;
        border: none;
        border-radius: 12px;
        background: transparent;
        cursor: pointer;
        font: inherit;
        font-size: 14px;
        line-height: 22px;
        font-weight: 400;
        color: var(--dsw-alias-label-primary);
        text-align: left;
      }
      .dsh-bg-nav:hover {
        background: var(--dsw-specific-sidebar-nav-item-hover);
      }
      .dsh-bg-nav[data-active="true"] {
        background: var(--dsw-specific-sidebar-nav-item-active);
      }
      .dsh-bg-nav-icon {
        flex: none;
      }
      .dsh-bg-nav-label {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
      /* while the injected section is active, the shell's own highlighted nav
         cell (React keeps its aria-current state) is visually suppressed */
      [data-dsh-bg-own-active="true"] > button[aria-current="true"]:not([data-dsh-bg-nav]) {
        background: transparent;
      }
      /* --- injected section page: one group per topic --- */
      .dsh-bg-page {
        flex-direction: column;
        width: 100%;
        display: flex;
      }
      .dsh-bg-group {
        border-bottom: 1px solid var(--dsw-alias-border-l2);
        flex-direction: column;
        gap: 8px;
        padding: 16px 0;
        display: flex;
      }
      .dsh-bg-page > .dsh-bg-group:last-child {
        border-bottom: none;
      }
      .dsh-bg-title {
        color: var(--dsw-alias-label-primary);
        font-size: 14px;
        font-weight: 400;
        line-height: 22px;
      }
      .dsh-bg-options {
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        display: flex;
      }
      .dsh-bg-opt {
        box-sizing: border-box;
        border: 1px solid var(--dsw-alias-border-l2);
        font: inherit;
        color: var(--dsw-alias-label-primary);
        cursor: pointer;
        background: transparent;
        border-radius: 10px;
        padding: 6px 14px;
        font-size: 13px;
        line-height: 20px;
      }
      .dsh-bg-opt:hover:not(.dsh-bg-selected) {
        background: var(--dsw-alias-interactive-bg-hover);
      }
      .dsh-bg-opt.dsh-bg-selected {
        background: var(--dsw-alias-bg-module-platform);
        border-color: var(--dsw-static-neutral-bluish-400);
      }
      .dsh-bg-gallery {
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        display: flex;
      }
      .dsh-bg-gallery-label {
        color: var(--dsw-alias-label-tertiary);
        font-size: 12px;
        line-height: 18px;
      }
      .dsh-bg-item {
        position: relative;
        box-sizing: border-box;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: 10px;
        cursor: pointer;
        overflow: hidden;
        background: transparent;
        padding: 0;
        line-height: 0;
      }
      .dsh-bg-item img {
        display: block;
        height: 64px;
        width: auto;
        max-width: 140px;
        object-fit: cover;
      }
      .dsh-bg-item.dsh-bg-item-selected {
        border-color: var(--dsw-static-neutral-bluish-400);
        box-shadow: 0 0 0 2px var(--dsw-static-neutral-bluish-400);
      }
      .dsh-bg-del {
        position: absolute;
        top: 3px;
        right: 3px;
        box-sizing: border-box;
        width: 18px;
        height: 18px;
        line-height: 16px;
        text-align: center;
        border: none;
        border-radius: 50%;
        cursor: pointer;
        background: rgba(0, 0, 0, 0.55);
        color: #fff;
        font-size: 12px;
        padding: 0;
        font-family: inherit;
      }
      .dsh-bg-del:hover {
        background: rgba(0, 0, 0, 0.8);
      }
      .dsh-bg-opacity-row {
        align-items: center;
        gap: 10px;
        display: none;
      }
      .dsh-bg-opacity-row[data-visible="true"] {
        display: flex;
      }
      .dsh-bg-opacity-label {
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
        line-height: 18px;
        flex: none;
      }
      .dsh-bg-opacity-range {
        flex: 1;
        min-width: 120px;
        accent-color: var(--dsw-alias-brand-primary);
        cursor: pointer;
      }
      .dsh-bg-opacity-value {
        color: var(--dsw-alias-label-primary);
        font-size: 12px;
        line-height: 18px;
        flex: none;
        min-width: 40px;
        text-align: right;
      }
      /* --- liquid glass (Apple-style) with adjustable parameters --- */
      /* parameter defaults (0..100 sliders), overridden at runtime from config */
      body[data-dsh-glass="true"] {
        --dsh-glass-blur: 56;       /* -> ~24px backdrop blur */
        --dsh-glass-sat: 70;        /* -> +70% saturation */
        --dsh-glass-opacity: 100;   /* surface alpha multiplier (%) */
        --dsh-glass-edge: 80;       /* edge highlight strength */
        --dsh-glass-depth: 40;      /* edge depth / thickness */
        --dsh-glass-shadow: 60;     /* floating shadow */
        --dsh-glass-refraction: 0;  /* edge distortion (0..100) */
        --dsh-glass-dispersion: 0;  /* chromatic fringing (0..100) */
        --dsh-glass-lighting: 60;   /* sheen angle/strength */
      }
      /* translucent surface tokens while glass is on (alpha scaled by opacity) */
      body[data-dsh-glass="true"] {
        --dsw-alias-bg-base: rgba(250, 250, 252, calc(0.32 * var(--dsh-glass-opacity, 100) / 100)) !important;
        --dsw-alias-bg-layer-1: rgba(250, 250, 252, calc(0.42 * var(--dsh-glass-opacity, 100) / 100)) !important;
        --dsw-alias-bg-layer-2: rgba(250, 250, 252, calc(0.5 * var(--dsh-glass-opacity, 100) / 100)) !important;
        --dsw-alias-bg-layer-3: rgba(250, 250, 252, calc(0.55 * var(--dsh-glass-opacity, 100) / 100)) !important;
        --dsw-specific-sidebar-fill: rgba(250, 250, 252, calc(0.26 * var(--dsh-glass-opacity, 100) / 100)) !important;
        --dsw-alias-tooltip-bg: rgba(250, 250, 252, calc(0.55 * var(--dsh-glass-opacity, 100) / 100)) !important;
        --dsw-specific-menu: rgba(250, 250, 252, calc(0.5 * var(--dsh-glass-opacity, 100) / 100)) !important;
        --dsw-specific-input-major: rgba(250, 250, 252, calc(0.4 * var(--dsh-glass-opacity, 100) / 100)) !important;
      }
      body[data-ds-dark-theme][data-dsh-glass="true"] {
        --dsw-alias-bg-base: rgba(12, 16, 28, calc(0.32 * var(--dsh-glass-opacity, 100) / 100)) !important;
        --dsw-alias-bg-layer-1: rgba(16, 21, 36, calc(0.45 * var(--dsh-glass-opacity, 100) / 100)) !important;
        --dsw-alias-bg-layer-2: rgba(20, 26, 44, calc(0.5 * var(--dsh-glass-opacity, 100) / 100)) !important;
        --dsw-alias-bg-layer-3: rgba(24, 31, 52, calc(0.55 * var(--dsh-glass-opacity, 100) / 100)) !important;
        --dsw-specific-sidebar-fill: rgba(12, 16, 28, calc(0.26 * var(--dsh-glass-opacity, 100) / 100)) !important;
        --dsw-alias-tooltip-bg: rgba(20, 26, 44, calc(0.55 * var(--dsh-glass-opacity, 100) / 100)) !important;
        --dsw-specific-menu: rgba(20, 26, 44, calc(0.5 * var(--dsh-glass-opacity, 100) / 100)) !important;
        --dsw-specific-input-major: rgba(16, 21, 36, calc(0.45 * var(--dsh-glass-opacity, 100) / 100)) !important;
      }
      /* glass: translucent fills + hairline borders for app buttons and message
         bubbles so they sit ON the frosted surface instead of reading as opaque
         chips; the token overrides reach the runtime plugin components whose
         hashed class names the shell cannot target */
      body[data-dsh-glass="true"] {
        --dsw-alias-bg-module-platform: rgba(250, 250, 252, calc(0.42 * var(--dsh-glass-opacity, 100) / 100)) !important;
        --dsw-specific-bubble: rgba(250, 250, 252, calc(0.5 * var(--dsh-glass-opacity, 100) / 100)) !important;
        --dsw-specific-bubble-highlight: rgba(250, 250, 252, calc(0.6 * var(--dsh-glass-opacity, 100) / 100)) !important;
        --dsw-alias-border-l2: rgba(255, 255, 255, calc(0.4 * var(--dsh-glass-edge, 80) / 100)) !important;
      }
      body[data-ds-dark-theme][data-dsh-glass="true"] {
        --dsw-alias-bg-module-platform: rgba(20, 26, 44, calc(0.5 * var(--dsh-glass-opacity, 100) / 100)) !important;
        --dsw-specific-bubble: rgba(24, 31, 52, calc(0.55 * var(--dsh-glass-opacity, 100) / 100)) !important;
        --dsw-specific-bubble-highlight: rgba(30, 38, 62, calc(0.62 * var(--dsh-glass-opacity, 100) / 100)) !important;
        --dsw-alias-border-l2: rgba(255, 255, 255, calc(0.16 * var(--dsh-glass-edge, 80) / 100)) !important;
      }
      /* buttons: frosted chip with a soft inner highlight (border-free, so the
         rule never shifts a button's layout) */
      body[data-dsh-glass="true"] button {
        backdrop-filter: blur(calc(2px + var(--dsh-glass-blur, 56) * 0.12px)) saturate(calc(100% + var(--dsh-glass-sat, 70) * 0.6%));
        -webkit-backdrop-filter: blur(calc(2px + var(--dsh-glass-blur, 56) * 0.12px)) saturate(calc(100% + var(--dsh-glass-sat, 70) * 0.6%));
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, calc(0.1 * var(--dsh-glass-edge, 80) / 100));
      }
      /* message bubbles (user chat bubble and tooltip bubble share the
         "bubble" module-class fragment): frosted fill + glass edges */
      body[data-dsh-glass="true"] [class*="bubble"] {
        backdrop-filter: blur(calc(4px + var(--dsh-glass-blur, 56) * 0.3px)) saturate(calc(100% + var(--dsh-glass-sat, 70) * 1%));
        -webkit-backdrop-filter: blur(calc(4px + var(--dsh-glass-blur, 56) * 0.3px)) saturate(calc(100% + var(--dsh-glass-sat, 70) * 1%));
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, calc(0.14 * var(--dsh-glass-edge, 80) / 100)),
          inset -1px 0 0 rgba(255, 40, 80, calc(0.06 * var(--dsh-glass-dispersion, 0) / 100)),
          inset 1px 0 0 rgba(0, 140, 255, calc(0.06 * var(--dsh-glass-dispersion, 0) / 100));
      }
      /* frosted blur over the whole app backdrop (behind every surface) */
      body[data-dsh-glass="true"] #root > div {
        backdrop-filter: blur(calc(4px + var(--dsh-glass-blur, 56) * 0.36px)) saturate(calc(100% + var(--dsh-glass-sat, 70) * 1%));
        -webkit-backdrop-filter: blur(calc(4px + var(--dsh-glass-blur, 56) * 0.36px)) saturate(calc(100% + var(--dsh-glass-sat, 70) * 1%));
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, calc(0.16 * var(--dsh-glass-edge, 80) / 100)),
          inset -1px 0 0 rgba(255, 40, 80, calc(0.1 * var(--dsh-glass-dispersion, 0) / 100)),
          inset 1px 0 0 rgba(0, 140, 255, calc(0.1 * var(--dsh-glass-dispersion, 0) / 100));
      }
      /* the main columns (sidebar | center | details) get the same glass edges */
      body[data-dsh-glass="true"] #root > div > * {
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, calc(0.12 * var(--dsh-glass-edge, 80) / 100)),
          inset -1px 0 0 rgba(255, 40, 80, calc(0.08 * var(--dsh-glass-dispersion, 0) / 100)),
          inset 1px 0 0 rgba(0, 140, 255, calc(0.08 * var(--dsh-glass-dispersion, 0) / 100));
      }
      /* floating surfaces blur their own backdrop */
      body[data-dsh-glass="true"] [aria-modal="true"] {
        backdrop-filter: blur(calc(6px + var(--dsh-glass-blur, 56) * 0.5px)) saturate(calc(100% + var(--dsh-glass-sat, 70) * 1%));
        -webkit-backdrop-filter: blur(calc(6px + var(--dsh-glass-blur, 56) * 0.5px)) saturate(calc(100% + var(--dsh-glass-sat, 70) * 1%));
        border: 1px solid rgba(255, 255, 255, calc(0.14 * var(--dsh-glass-edge, 80) / 100));
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, calc(0.22 * var(--dsh-glass-edge, 80) / 100)),
          inset 0 -1px 0 rgba(255, 255, 255, calc(0.06 * var(--dsh-glass-depth, 40) / 100)),
          inset 0 0 20px rgba(255, 255, 255, calc(0.02 * var(--dsh-glass-depth, 40) / 100)),
          inset 0 0 calc(1px + var(--dsh-glass-refraction, 0) * 0.04px) rgba(255, 255, 255, calc(0.08 * var(--dsh-glass-refraction, 0) / 100)),
          inset -1px 0 0 rgba(255, 40, 80, calc(0.12 * var(--dsh-glass-dispersion, 0) / 100)),
          inset 1px 0 0 rgba(0, 140, 255, calc(0.12 * var(--dsh-glass-dispersion, 0) / 100)),
          0 24px 60px rgba(0, 0, 0, calc(0.25 * var(--dsh-glass-shadow, 60) / 100));
      }
      body[data-dsh-glass="true"] [role="menu"],
      body[data-dsh-glass="true"] [role="dialog"],
      body[data-dsh-glass="true"] [role="tooltip"] {
        backdrop-filter: blur(calc(5px + var(--dsh-glass-blur, 56) * 0.38px)) saturate(calc(100% + var(--dsh-glass-sat, 70) * 1%));
        -webkit-backdrop-filter: blur(calc(5px + var(--dsh-glass-blur, 56) * 0.38px)) saturate(calc(100% + var(--dsh-glass-sat, 70) * 1%));
        border: 1px solid rgba(255, 255, 255, calc(0.12 * var(--dsh-glass-edge, 80) / 100));
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, calc(0.18 * var(--dsh-glass-edge, 80) / 100)),
          inset 0 0 calc(1px + var(--dsh-glass-refraction, 0) * 0.04px) rgba(255, 255, 255, calc(0.08 * var(--dsh-glass-refraction, 0) / 100)),
          inset -1px 0 0 rgba(255, 40, 80, calc(0.1 * var(--dsh-glass-dispersion, 0) / 100)),
          inset 1px 0 0 rgba(0, 140, 255, calc(0.1 * var(--dsh-glass-dispersion, 0) / 100));
      }
      /* glass edges on the actual component surfaces (this build's classes) */
      body[data-dsh-glass="true"] ._list_19372_8,
      body[data-dsh-glass="true"] ._submenu_19372_9,
      body[data-dsh-glass="true"] ._card_1b2ny_13,
      body[data-dsh-glass="true"] ._dialog_15u5s_22,
      body[data-dsh-glass="true"] ._content_15u5s_37,
      body[data-dsh-glass="true"] ._bubble_owhem_8,
      body[data-dsh-glass="true"] ._toast_fvpz7_7,
      body[data-dsh-glass="true"] ._banner_ugy7y_1,
      body[data-dsh-glass="true"] ._banner_biesw_21,
      body[data-dsh-glass="true"] ._block_10eou_7,
      body[data-dsh-glass="true"] ._block_biesw_7,
      body[data-dsh-glass="true"] ._block_srovd_7,
      body[data-dsh-glass="true"] ._block_s66q0_7,
      body[data-dsh-glass="true"] ._block_178r4_4,
      body[data-dsh-glass="true"] ._block_d4nqi_7,
      body[data-dsh-glass="true"] ._body_1ye18_20,
      body[data-dsh-glass="true"] ._image_1nba0_229,
      body[data-dsh-glass="true"] ._image_18d3q_20,
      body[data-dsh-glass="true"] ._boot_9gj4p_6,
      body[data-dsh-glass="true"] ._pill_e3ygd_1,
      body[data-dsh-glass="true"] ._wrap_1ao1y_1,
      body[data-dsh-glass="true"] ._thumbnail_1hk8w_35 {
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, calc(0.12 * var(--dsh-glass-edge, 80) / 100)),
          inset -1px 0 0 rgba(255, 40, 80, calc(0.1 * var(--dsh-glass-dispersion, 0) / 100)),
          inset 1px 0 0 rgba(0, 140, 255, calc(0.1 * var(--dsh-glass-dispersion, 0) / 100)),
          0 8px 24px rgba(0, 0, 0, calc(0.08 * var(--dsh-glass-shadow, 60) / 100));
      }
      /* liquid sheen: angle and intensity follow the lighting parameter */
      body[data-dsh-glass="true"]::after {
        content: "";
        position: fixed;
        inset: 0;
        z-index: 2147483000;
        pointer-events: none;
        background: linear-gradient(calc(-30deg + var(--dsh-glass-lighting, 60) * 0.9deg), transparent 42%, rgba(255, 255, 255, calc(0.055 * var(--dsh-glass-lighting, 60) / 100)) 50%, transparent 58%);
        background-size: 250% 100%;
        animation: dsh-glass-sheen 14s ease-in-out infinite;
      }
      @keyframes dsh-glass-sheen {
        0%   { background-position: 120% 0; }
        100% { background-position: -120% 0; }
      }
      @media (prefers-reduced-motion: reduce) {
        body[data-dsh-glass="true"]::after { animation: none; }
      }
      /* --- glass parameter sliders --- */
      .dsh-bg-glass-panel {
        flex-direction: column;
        gap: 6px;
        display: none;
      }
      .dsh-bg-glass-panel[data-open="true"] {
        display: flex;
      }
      .dsh-bg-glass-tools {
        align-items: center;
        gap: 8px;
        display: flex;
      }
      .dsh-bg-glass-row {
        align-items: center;
        gap: 10px;
        display: flex;
      }
      .dsh-bg-glass-label {
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
        line-height: 18px;
        flex: none;
        width: 88px;
      }
      .dsh-bg-glass-range {
        flex: 1;
        min-width: 120px;
        accent-color: var(--dsw-alias-brand-primary);
        cursor: pointer;
      }
      .dsh-bg-glass-value {
        color: var(--dsw-alias-label-primary);
        font-size: 12px;
        line-height: 18px;
        flex: none;
        min-width: 34px;
        text-align: right;
      }
`

const TAG_ID = 'dsh-personalization/global'

export function injectStyles(): void {
  if (typeof document === 'undefined') return
  if (document.querySelector('style[data-plugin-css="' + TAG_ID + '"]')) return
  const tag = document.createElement('style')
  tag.dataset.plugin = 'dsh-personalization'
  tag.dataset.pluginCss = TAG_ID
  tag.textContent = STYLES
  document.head.appendChild(tag)
}

export function removeStyles(): void {
  const tag = document.querySelector('style[data-plugin-css="' + TAG_ID + '"]')
  if (tag && tag.parentNode) tag.parentNode.removeChild(tag)
}
