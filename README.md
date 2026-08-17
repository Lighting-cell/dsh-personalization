# dsh-personalization

DSH Web UI plugin: the 个性化 (Personalization) settings module — custom image
and video backgrounds with galleries, aurora mode, and the liquid-glass effect
with adjustable parameters.

## Features

- A **个性化** page in Settings (a real `settings.section` entry) with two groups:
  - **自定义背景 (Custom background)**: modes 默认 / 极光动态 / 自定义图片 / 自定义视频, image and video upload with galleries (up to 30 images / 10 videos), and a shared opacity slider. Upload buttons appear only while the matching mode is selected.
  - **液态玻璃 (Liquid glass)**: a toggle plus blur / saturation / opacity / dispersion sliders that restyle the whole app as frosted glass — including app buttons and message bubbles, made to sit on the frosted surface via theme-token overrides.
- State is browser-local: metadata in `localStorage` (`dsh.customBackground`), media blobs in IndexedDB (`dsh-custom-bg`) — the same keys the historical `index.html` customization used, so existing data carries over.
- No host-side behavior; disabling or uninstalling the plugin removes the module and reverts the applied background.

## Install

From GitHub (replace `<owner>` with the repository owner):

```sh
dsh plugin --profile web add github:<owner>/dsh-personalization