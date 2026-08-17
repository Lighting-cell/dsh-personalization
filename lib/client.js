window.__ModuleLoader__.load({ id: "dsh-personalization", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.ts
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);

// src/client/background.ts
var KEY = "dsh.customBackground";
var DB_NAME = "dsh-custom-bg";
var DB_STORE = "images";
var MAX_IMAGES = 30;
var MAX_EDGE = 2560;
var THUMB_EDGE = 320;
var MAX_VIDEOS = 10;
var MAX_VIDEO_BYTES = 200 * 1024 * 1024;
var GLASS_DEFAULTS = { blur: 56, sat: 70, opacity: 100, dispersion: 0 };
function normalizeGlass(g) {
  const out = { enabled: false, ...GLASS_DEFAULTS };
  if (g === true) {
    out.enabled = true;
  } else if (g !== null && typeof g === "object") {
    const obj = g;
    out.enabled = obj.enabled === true;
    for (const key of Object.keys(GLASS_DEFAULTS)) {
      const value = obj[key];
      if (typeof value === "number" && Number.isFinite(value)) {
        out[key] = Math.max(0, Math.min(100, Math.round(value)));
      }
    }
  }
  return out;
}
var dbHandle = null;
function openDb() {
  if (dbHandle) return dbHandle;
  dbHandle = new Promise((resolve, reject) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(DB_STORE)) {
          req.result.createObjectStore(DB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error("indexeddb open failed"));
    } catch (e) {
      reject(e);
    }
  });
  return dbHandle;
}
function idbTx(mode, fn) {
  return openDb().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, mode);
    const store = tx.objectStore(DB_STORE);
    let out;
    try {
      out = fn(store);
    } catch (e) {
      reject(e);
      return;
    }
    tx.oncomplete = () => {
      resolve(out?.result !== void 0 ? out.result : void 0);
    };
    tx.onerror = () => reject(tx.error ?? new Error("indexeddb tx"));
    tx.onabort = () => reject(tx.error ?? new Error("indexeddb tx abort"));
  }));
}
function idbPut(key, blob) {
  return idbTx("readwrite", (s) => s.put(blob, key));
}
function idbGet(key) {
  return idbTx("readonly", (s) => s.get(key));
}
function idbDel(key) {
  return idbTx("readwrite", (s) => s.delete(key));
}
function dataUrlToBlob(dataUrl) {
  const comma = dataUrl.indexOf(",");
  const meta = dataUrl.slice(0, comma);
  const b64 = dataUrl.slice(comma + 1);
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  const m = /^data:([^;,]+)/.exec(meta);
  return new Blob([arr], { type: m ? m[1] : "image/jpeg" });
}
function emptyConfig() {
  return {
    mode: "default",
    imageId: null,
    images: [],
    videoId: null,
    videos: [],
    opacity: 1,
    glass: normalizeGlass(false)
  };
}
function isBackgroundMode(value) {
  return value === "default" || value === "aurora" || value === "image" || value === "video";
}
function loadConfig() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyConfig();
    const p = JSON.parse(raw);
    let mode = isBackgroundMode(p.mode) ? p.mode : "default";
    const images = [];
    if (Array.isArray(p.images)) {
      for (const r of p.images) {
        if (r !== null && typeof r === "object" && typeof r.id === "string") {
          const rec = r;
          images.push({
            id: rec.id,
            name: typeof rec.name === "string" && rec.name ? rec.name : "image",
            addedAt: typeof rec.addedAt === "number" ? rec.addedAt : 0,
            dataUrl: typeof rec.dataUrl === "string" && rec.dataUrl ? rec.dataUrl : null
          });
        }
      }
    } else if (typeof p.image === "string" && p.image) {
      images.push({ id: "img-legacy", name: "background", addedAt: 0, dataUrl: p.image });
    }
    let imageId = null;
    if (mode === "image") {
      if (images.length === 0) {
        mode = "default";
      } else {
        imageId = typeof p.imageId === "string" ? p.imageId : images[images.length - 1].id;
        if (!images.some((r) => r.id === imageId)) imageId = images[images.length - 1].id;
      }
    }
    const videos = [];
    if (Array.isArray(p.videos)) {
      for (const r of p.videos) {
        if (r !== null && typeof r === "object" && typeof r.id === "string") {
          const rec = r;
          videos.push({
            id: rec.id,
            name: typeof rec.name === "string" && rec.name ? rec.name : "video",
            addedAt: typeof rec.addedAt === "number" ? rec.addedAt : 0
          });
        }
      }
    }
    let videoId = null;
    if (mode === "video") {
      if (videos.length === 0) {
        mode = "default";
      } else {
        videoId = typeof p.videoId === "string" ? p.videoId : videos[videos.length - 1].id;
        if (!videos.some((r) => r.id === videoId)) videoId = videos[videos.length - 1].id;
      }
    }
    const result = {
      mode,
      imageId,
      images: images.map(({ id, name, addedAt }) => ({ id, name, addedAt })),
      videoId,
      videos,
      opacity: typeof p.opacity === "number" ? Math.min(1, Math.max(0, p.opacity)) : 1,
      glass: normalizeGlass(p.glass)
    };
    const needsMigration = images.some((r) => r.dataUrl !== null);
    if (needsMigration) {
      void migrateImageBlobs(result, images);
    }
    return result;
  } catch {
    return emptyConfig();
  }
}
function rawMode() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return "default";
    const p = JSON.parse(raw);
    return isBackgroundMode(p.mode) ? p.mode : "default";
  } catch {
    return "default";
  }
}
function saveConfig(c) {
  try {
    const slim = {
      mode: c.mode,
      imageId: c.imageId,
      images: [],
      videoId: c.videoId,
      videos: [],
      opacity: typeof c.opacity === "number" ? Math.min(1, Math.max(0, c.opacity)) : 1,
      glass: normalizeGlass(c.glass)
    };
    for (const rec of c.images) {
      slim.images.push({ id: rec.id, name: rec.name, addedAt: rec.addedAt });
    }
    for (const rec of c.videos) {
      slim.videos.push({ id: rec.id, name: rec.name, addedAt: rec.addedAt });
    }
    localStorage.setItem(KEY, JSON.stringify(slim));
    return true;
  } catch {
    return false;
  }
}
function migrateImageBlobs(c, images) {
  const pending = [];
  for (const rec of images) {
    if (rec.dataUrl !== null) {
      try {
        const blob = dataUrlToBlob(rec.dataUrl);
        pending.push(idbPut(`img:${rec.id}`, blob));
      } catch {
      }
    }
  }
  if (pending.length > 0) {
    Promise.all(pending).then(() => saveConfig(c)).catch(() => {
    });
  }
}
var currentUrl = null;
var currentVideoUrl = null;
var videoEl = null;
function revokeCurrent() {
  if (currentUrl !== null) {
    try {
      URL.revokeObjectURL(currentUrl);
    } catch {
    }
    currentUrl = null;
  }
}
function revokeCurrentVideo() {
  if (currentVideoUrl !== null) {
    try {
      URL.revokeObjectURL(currentVideoUrl);
    } catch {
    }
    currentVideoUrl = null;
  }
}
function ensureVideoEl() {
  if (videoEl) return videoEl;
  videoEl = document.createElement("video");
  videoEl.className = "dsh-bg-video";
  videoEl.muted = true;
  videoEl.loop = true;
  videoEl.playsInline = true;
  videoEl.autoplay = true;
  videoEl.setAttribute("aria-hidden", "true");
  videoEl.style.display = "none";
  document.body.appendChild(videoEl);
  return videoEl;
}
function hideVideo() {
  if (!videoEl) return;
  videoEl.pause();
  videoEl.removeAttribute("src");
  videoEl.load();
  videoEl.style.display = "none";
}
function applyConfig(c) {
  const body = document.body;
  body.style.background = "";
  body.style.removeProperty("--dsh-bg-img");
  body.style.removeProperty("--dsh-bg-opacity");
  if (c.glass.enabled) {
    body.setAttribute("data-dsh-glass", "true");
    for (const key of ["blur", "sat", "opacity", "dispersion"]) {
      body.style.setProperty(`--dsh-glass-${key}`, String(c.glass[key]));
    }
  } else {
    body.removeAttribute("data-dsh-glass");
    for (const key of ["blur", "sat", "opacity", "dispersion"]) {
      body.style.removeProperty(`--dsh-glass-${key}`);
    }
  }
  revokeCurrent();
  revokeCurrentVideo();
  body.removeAttribute("data-dsh-bg");
  if (c.mode === "aurora") {
    hideVideo();
    body.setAttribute("data-dsh-bg", "aurora");
    return;
  }
  const opacity = typeof c.opacity === "number" ? Math.min(1, Math.max(0, c.opacity)) : 1;
  function showImage(imgRef) {
    body.setAttribute("data-dsh-bg", "image");
    body.style.setProperty("--dsh-bg-img", `url("${imgRef}")`);
    body.style.setProperty("--dsh-bg-opacity", String(opacity));
  }
  if (c.mode === "image" && c.imageId !== null) {
    hideVideo();
    idbGet(`img:${c.imageId}`).then((blob) => {
      if (blob && blob.size > 0) {
        const url = URL.createObjectURL(blob);
        currentUrl = url;
        showImage(url);
        return;
      }
      for (const rec of c.images) {
        if (rec.id === c.imageId) {
          const legacy = rec.dataUrl;
          if (legacy) {
            showImage(legacy.replace(/"/g, "%22"));
          }
          return;
        }
      }
    }).catch(() => {
    });
    return;
  }
  if (c.mode === "video" && c.videoId !== null) {
    idbGet(`video:${c.videoId}`).then((blob) => {
      if (!blob || blob.size === 0) return;
      const url = URL.createObjectURL(blob);
      currentVideoUrl = url;
      const v = ensureVideoEl();
      v.src = url;
      v.style.opacity = String(opacity);
      body.setAttribute("data-dsh-bg", "video");
      v.style.display = "";
      const playPromise = v.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
        });
      }
    }).catch(() => {
    });
    return;
  }
  hideVideo();
}
function resetApplied() {
  hideVideo();
  revokeCurrent();
  revokeCurrentVideo();
  const body = document.body;
  body.removeAttribute("data-dsh-bg");
  body.removeAttribute("data-dsh-glass");
  body.style.background = "";
  body.style.removeProperty("--dsh-bg-img");
  body.style.removeProperty("--dsh-bg-opacity");
  for (const key of ["blur", "sat", "opacity", "dispersion"]) {
    body.style.removeProperty(`--dsh-glass-${key}`);
  }
}
function commit(c) {
  if (!saveConfig(c)) {
    alert("\u6D4F\u89C8\u5668\u672C\u5730\u5B58\u50A8\u4E0D\u53EF\u7528\uFF0C\u65E0\u6CD5\u4FDD\u5B58\u8BBE\u7F6E\u3002");
    return false;
  }
  applyConfig(c);
  return true;
}
function setMode(mode) {
  const c = loadConfig();
  c.mode = isBackgroundMode(mode) ? mode : "default";
  if (c.mode === "image" && c.imageId === null && c.images.length > 0) {
    c.imageId = c.images[c.images.length - 1].id;
  }
  if (c.mode === "video" && c.videoId === null && c.videos.length > 0) {
    c.videoId = c.videos[c.videos.length - 1].id;
  }
  commit(c);
}
function selectImage(id) {
  const c = loadConfig();
  if (!c.images.some((r) => r.id === id)) return;
  c.mode = "image";
  c.imageId = id;
  commit(c);
}
function removeImage(id) {
  const c = loadConfig();
  const idx = c.images.findIndex((r) => r.id === id);
  if (idx < 0) return;
  c.images.splice(idx, 1);
  if (c.imageId === id) {
    c.imageId = c.images.length > 0 ? c.images[c.images.length - 1].id : null;
    c.mode = c.imageId !== null ? "image" : "default";
  }
  void idbDel(`img:${id}`);
  void idbDel(`thumb:${id}`);
  revokeThumb(id);
  commit(c);
}
function selectVideo(id) {
  const c = loadConfig();
  if (!c.videos.some((r) => r.id === id)) return;
  c.mode = "video";
  c.videoId = id;
  commit(c);
}
function removeVideo(id) {
  const c = loadConfig();
  const idx = c.videos.findIndex((r) => r.id === id);
  if (idx < 0) return;
  c.videos.splice(idx, 1);
  if (c.videoId === id) {
    c.videoId = c.videos.length > 0 ? c.videos[c.videos.length - 1].id : null;
    c.mode = c.videoId !== null ? "video" : "default";
  }
  void idbDel(`video:${id}`);
  void idbDel(`vthumb:${id}`);
  revokeVThumb(id);
  commit(c);
}
function setOpacity(value) {
  const c = loadConfig();
  if (Number.isNaN(value)) return;
  c.opacity = Math.min(1, Math.max(0, value));
  commit(c);
}
function setGlass(on) {
  const c = loadConfig();
  c.glass.enabled = on;
  commit(c);
}
function setGlassParam(key, value) {
  if (!(key in GLASS_DEFAULTS)) return;
  const c = loadConfig();
  if (Number.isNaN(value)) return;
  c.glass[key] = Math.max(0, Math.min(100, Math.round(value)));
  commit(c);
}
function resetGlass() {
  const c = loadConfig();
  const enabled = c.glass.enabled;
  c.glass = normalizeGlass({ enabled });
  commit(c);
}
function processImageFile(file, done) {
  if (!file || file.type.indexOf("image/") !== 0) {
    alert("\u8BF7\u9009\u62E9\u6709\u6548\u7684\u56FE\u7247\u6587\u4EF6\u3002");
    return;
  }
  const c = loadConfig();
  if (c.images.length >= MAX_IMAGES) {
    alert("\u6700\u591A\u4FDD\u5B58 30 \u5F20\u80CC\u666F\u56FE\uFF0C\u8BF7\u5148\u5220\u9664\u90E8\u5206\u56FE\u7247\u3002");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      const scale = Math.min(1, MAX_EDGE / Math.max(w, h));
      const cw = Math.max(1, Math.round(w * scale));
      const ch = Math.max(1, Math.round(h * scale));
      const canvas = document.createElement("canvas");
      canvas.width = cw;
      canvas.height = ch;
      canvas.getContext("2d").drawImage(img, 0, 0, cw, ch);
      const tScale = Math.min(1, THUMB_EDGE / Math.max(cw, ch));
      const tw = Math.max(1, Math.round(cw * tScale));
      const th = Math.max(1, Math.round(ch * tScale));
      const tCanvas = document.createElement("canvas");
      tCanvas.width = tw;
      tCanvas.height = th;
      tCanvas.getContext("2d").drawImage(canvas, 0, 0, tw, th);
      const id = `img-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      const rec = { id, name: file.name || "image", addedAt: Date.now() };
      const isPng = file.type === "image/png" && cw * ch <= 4e6;
      const mime = isPng ? "image/png" : "image/jpeg";
      const quality = isPng ? void 0 : 0.85;
      function commitBlob(fullBlob) {
        if (!fullBlob || fullBlob.size === 0) {
          alert("\u8BF7\u9009\u62E9\u6709\u6548\u7684\u56FE\u7247\u6587\u4EF6\u3002");
          return;
        }
        if (fullBlob.size > 10 * 1024 * 1024) {
          alert("\u56FE\u7247\u5904\u7406\u540E\u7684\u4F53\u79EF\u8FC7\u5927\uFF0C\u65E0\u6CD5\u4FDD\u5B58\uFF0C\u8BF7\u6362\u4E00\u5F20\u5C0F\u4E00\u70B9\u7684\u56FE\u7247\u3002");
          return;
        }
        tCanvas.toBlob((thumbBlob) => {
          const th2 = thumbBlob && thumbBlob.size > 0 ? thumbBlob : fullBlob;
          Promise.all([
            idbPut(`img:${id}`, fullBlob),
            idbPut(`thumb:${id}`, th2)
          ]).then(() => {
            const cc = loadConfig();
            cc.images.push(rec);
            cc.mode = "image";
            cc.imageId = id;
            if (!commit(cc)) return;
            done();
          }).catch(() => {
            alert("\u6D4F\u89C8\u5668\u672C\u5730\u6570\u636E\u5E93\u4E0D\u53EF\u7528\uFF0C\u65E0\u6CD5\u4FDD\u5B58\u80CC\u666F\u56FE\u7247\u3002");
          });
        }, "image/jpeg", 0.72);
      }
      canvas.toBlob((fullBlob) => {
        if (mime === "image/png" && fullBlob && fullBlob.size > 4 * 1024 * 1024) {
          canvas.toBlob(commitBlob, "image/jpeg", 0.82);
          return;
        }
        commitBlob(fullBlob);
      }, mime, quality);
    };
    img.onerror = () => alert("\u8BF7\u9009\u62E9\u6709\u6548\u7684\u56FE\u7247\u6587\u4EF6\u3002");
    img.src = reader.result;
  };
  reader.onerror = () => alert("\u8BF7\u9009\u62E9\u6709\u6548\u7684\u56FE\u7247\u6587\u4EF6\u3002");
  reader.readAsDataURL(file);
}
function isVideoFile(file) {
  return file.type === "video/mp4" || file.type === "video/webm" || file.type === "video/ogg" || /\.(mp4|webm|ogv)$/i.test(file.name || "");
}
function captureVideoThumb(file, done) {
  const url = URL.createObjectURL(file);
  const v = document.createElement("video");
  v.muted = true;
  v.playsInline = true;
  v.preload = "auto";
  let settled = false;
  function finish(blob) {
    if (settled) return;
    settled = true;
    try {
      URL.revokeObjectURL(url);
    } catch {
    }
    done(blob);
  }
  v.onloadeddata = () => {
    try {
      if (v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0) {
        const scale = Math.min(1, THUMB_EDGE / Math.max(v.videoWidth, v.videoHeight));
        const w = Math.max(1, Math.round(v.videoWidth * scale));
        const h = Math.max(1, Math.round(v.videoHeight * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(v, 0, 0, w, h);
        canvas.toBlob(finish, "image/jpeg", 0.72);
        return;
      }
      finish(null);
    } catch {
      finish(null);
    }
  };
  v.onerror = () => finish(null);
  window.setTimeout(() => finish(null), 1e4);
  v.src = url;
}
function processVideoFile(file, done) {
  if (!isVideoFile(file)) {
    alert("\u8BF7\u9009\u62E9\u6709\u6548\u7684\u89C6\u9891\u6587\u4EF6\uFF08MP4/WebM\uFF09\u3002");
    return;
  }
  const c = loadConfig();
  if (c.videos.length >= MAX_VIDEOS) {
    alert("\u6700\u591A\u4FDD\u5B58 10 \u4E2A\u89C6\u9891\uFF0C\u8BF7\u5148\u5220\u9664\u90E8\u5206\u89C6\u9891\u3002");
    return;
  }
  if (file.size > MAX_VIDEO_BYTES) {
    alert("\u89C6\u9891\u6587\u4EF6\u8FC7\u5927\uFF0C\u65E0\u6CD5\u4FDD\u5B58\uFF0C\u8BF7\u9009\u62E9 200MB \u4EE5\u5185\u7684\u89C6\u9891\u3002");
    return;
  }
  const id = `vid-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const rec = { id, name: file.name || "video", addedAt: Date.now() };
  captureVideoThumb(file, (thumbBlob) => {
    const writes = [idbPut(`video:${id}`, file)];
    if (thumbBlob) writes.push(idbPut(`vthumb:${id}`, thumbBlob));
    Promise.all(writes).then(() => {
      const cc = loadConfig();
      cc.videos.push(rec);
      cc.mode = "video";
      cc.videoId = id;
      if (!commit(cc)) return;
      done();
    }).catch(() => {
      alert("\u6D4F\u89C8\u5668\u672C\u5730\u6570\u636E\u5E93\u4E0D\u53EF\u7528\uFF0C\u65E0\u6CD5\u4FDD\u5B58\u80CC\u666F\u56FE\u7247\u3002");
    });
  });
}
var thumbUrls = /* @__PURE__ */ new Map();
var vthumbUrls = /* @__PURE__ */ new Map();
function revokeThumb(id) {
  const u = thumbUrls.get(id);
  if (u !== void 0) {
    try {
      URL.revokeObjectURL(u);
    } catch {
    }
    thumbUrls.delete(id);
  }
}
function revokeVThumb(id) {
  const u = vthumbUrls.get(id);
  if (u !== void 0) {
    try {
      URL.revokeObjectURL(u);
    } catch {
    }
    vthumbUrls.delete(id);
  }
}
function loadImageThumb(id) {
  const cached = thumbUrls.get(id);
  if (cached !== void 0) return Promise.resolve(cached);
  return idbGet(`thumb:${id}`).then((blob) => blob && blob.size > 0 ? blob : idbGet(`img:${id}`)).then((blob) => {
    if (!blob || blob.size === 0) return null;
    const url = URL.createObjectURL(blob);
    thumbUrls.set(id, url);
    return url;
  }).catch(() => null);
}
function loadVideoThumb(id) {
  const cached = vthumbUrls.get(id);
  if (cached !== void 0) return Promise.resolve(cached);
  return idbGet(`vthumb:${id}`).then((blob) => blob && blob.size > 0 ? blob : idbGet(`video:${id}`)).then((blob) => {
    if (!blob || blob.size === 0) return null;
    const url = URL.createObjectURL(blob);
    vthumbUrls.set(id, url);
    return url;
  }).catch(() => null);
}
function resetThumbCache() {
  for (const id of [...thumbUrls.keys()]) revokeThumb(id);
  for (const id of [...vthumbUrls.keys()]) revokeVThumb(id);
}

// src/client/locales.ts
var zh = {
  nav: "\u4E2A\u6027\u5316",
  title: "\u81EA\u5B9A\u4E49\u80CC\u666F",
  default: "\u9ED8\u8BA4",
  aurora: "\u6781\u5149\u52A8\u6001",
  image: "\u81EA\u5B9A\u4E49\u56FE\u7247",
  upload: "\u4E0A\u4F20\u56FE\u7247\u2026",
  video: "\u81EA\u5B9A\u4E49\u89C6\u9891",
  uploadVideo: "\u4E0A\u4F20\u89C6\u9891\u2026",
  imgGalleryLabel: "\u56FE\u7247",
  videoGalleryLabel: "\u89C6\u9891",
  opacity: "\u5A92\u4F53\u4E0D\u900F\u660E\u5EA6",
  glass: "\u6DB2\u6001\u73BB\u7483",
  glassOn: "\u5F00\u542F\u6DB2\u6001\u73BB\u7483",
  glassOff: "\u5173\u95ED\u6DB2\u6001\u73BB\u7483",
  glassReset: "\u6062\u590D\u9ED8\u8BA4",
  glassBlur: "\u6A21\u7CCA",
  glassSat: "\u9971\u548C\u5EA6",
  glassOpacity: "\u4E0D\u900F\u660E\u5EA6",
  glassDispersion: "\u8272\u6563",
  notImage: "\u8BF7\u9009\u62E9\u6709\u6548\u7684\u56FE\u7247\u6587\u4EF6\u3002",
  notVideo: "\u8BF7\u9009\u62E9\u6709\u6548\u7684\u89C6\u9891\u6587\u4EF6\uFF08MP4/WebM\uFF09\u3002",
  tooLarge: "\u56FE\u7247\u5904\u7406\u540E\u7684\u4F53\u79EF\u8FC7\u5927\uFF0C\u65E0\u6CD5\u4FDD\u5B58\uFF0C\u8BF7\u6362\u4E00\u5F20\u5C0F\u4E00\u70B9\u7684\u56FE\u7247\u3002",
  videoTooLarge: "\u89C6\u9891\u6587\u4EF6\u8FC7\u5927\uFF0C\u65E0\u6CD5\u4FDD\u5B58\uFF0C\u8BF7\u9009\u62E9 200MB \u4EE5\u5185\u7684\u89C6\u9891\u3002",
  storageFull: "\u6D4F\u89C8\u5668\u672C\u5730\u6570\u636E\u5E93\u4E0D\u53EF\u7528\uFF0C\u65E0\u6CD5\u4FDD\u5B58\u80CC\u666F\u56FE\u7247\u3002",
  galleryFull: "\u6700\u591A\u4FDD\u5B58 30 \u5F20\u80CC\u666F\u56FE\uFF0C\u8BF7\u5148\u5220\u9664\u90E8\u5206\u56FE\u7247\u3002",
  videoGalleryFull: "\u6700\u591A\u4FDD\u5B58 10 \u4E2A\u89C6\u9891\uFF0C\u8BF7\u5148\u5220\u9664\u90E8\u5206\u89C6\u9891\u3002",
  removeTitle: "\u5220\u9664\u8BE5\u56FE\u7247",
  removeVideoTitle: "\u5220\u9664\u8BE5\u89C6\u9891"
};
var en = {
  nav: "Personalization",
  title: "Custom background",
  default: "Default",
  aurora: "Aurora",
  image: "Custom image",
  upload: "Upload image\u2026",
  video: "Custom video",
  uploadVideo: "Upload video\u2026",
  imgGalleryLabel: "Images",
  videoGalleryLabel: "Videos",
  opacity: "Media opacity",
  glass: "Liquid glass",
  glassOn: "Enable liquid glass",
  glassOff: "Disable liquid glass",
  glassReset: "Reset",
  glassBlur: "Blur",
  glassSat: "Saturation",
  glassOpacity: "Opacity",
  glassDispersion: "Dispersion",
  notImage: "Please choose a valid image file.",
  notVideo: "Please choose a valid video file (MP4/WebM).",
  tooLarge: "The processed image is too large to save; try a smaller image.",
  videoTooLarge: "The video is too large to save; choose one under 200MB.",
  storageFull: "The browser's local database is unavailable; the background image could not be saved.",
  galleryFull: "Up to 30 background images can be stored; remove some first.",
  videoGalleryFull: "Up to 10 videos can be stored; remove some first.",
  removeTitle: "Remove this image",
  removeVideoTitle: "Remove this video"
};

// src/client/section.tsx
var import_react = require("react");
var import_jsx_runtime = require("react/jsx-runtime");
var MODES = [
  { mode: "default", label: "default" },
  { mode: "aurora", label: "aurora" },
  { mode: "image", label: "image" },
  { mode: "video", label: "video" }
];
var GLASS_PARAMS = [
  { key: "blur", label: "glassBlur" },
  { key: "sat", label: "glassSat" },
  { key: "opacity", label: "glassOpacity" },
  { key: "dispersion", label: "glassDispersion" }
];
function PersonalizationSection({ t }) {
  if (t === void 0) return null;
  const [config, setConfig] = (0, import_react.useState)(() => loadConfig());
  const [thumbs, setThumbs] = (0, import_react.useState)({});
  const [vthumbs, setVthumbs] = (0, import_react.useState)({});
  const imageInputRef = (0, import_react.useRef)(null);
  const videoInputRef = (0, import_react.useRef)(null);
  const uiMode = rawMode();
  const refresh = () => setConfig(loadConfig());
  (0, import_react.useEffect)(() => {
    let alive = true;
    const nextThumbs = {};
    const nextVthumbs = {};
    Promise.all([
      ...config.images.map(async (rec) => {
        const url = await loadImageThumb(rec.id);
        if (url !== null && alive) nextThumbs[rec.id] = url;
      }),
      ...config.videos.map(async (rec) => {
        const url = await loadVideoThumb(rec.id);
        if (url !== null && alive) nextVthumbs[rec.id] = url;
      })
    ]).then(() => {
      if (alive) {
        setThumbs(nextThumbs);
        setVthumbs(nextVthumbs);
      }
    });
    return () => {
      alive = false;
    };
  }, [config]);
  const glassOn = config.glass.enabled;
  const hasActiveMedia = config.mode === "image" && config.imageId !== null || config.mode === "video" && config.videoId !== null;
  function onImageChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    processImageFile(file, refresh);
  }
  function onVideoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    processVideoFile(file, refresh);
  }
  function onPageClick(e) {
    const target = e.target;
    const delImage = target.closest("[data-dsh-bg-del]");
    if (delImage) {
      removeImage(delImage.getAttribute("data-dsh-bg-del"));
      refresh();
      return;
    }
    const delVideo = target.closest("[data-dsh-bg-vdel]");
    if (delVideo) {
      removeVideo(delVideo.getAttribute("data-dsh-bg-vdel"));
      refresh();
      return;
    }
    const imageItem = target.closest("[data-dsh-bg-select]");
    if (imageItem) {
      selectImage(imageItem.getAttribute("data-dsh-bg-select"));
      refresh();
      return;
    }
    const videoItem = target.closest("[data-dsh-bg-vselect]");
    if (videoItem) {
      selectVideo(videoItem.getAttribute("data-dsh-bg-vselect"));
      refresh();
    }
  }
  function renderGalleryItem(rec, isSelected, selectAttr, delAttr, thumb, title) {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
      "div",
      {
        className: "dsh-bg-item" + (isSelected ? " dsh-bg-item-selected" : ""),
        "data-dsh-bg-select": selectAttr === "data-dsh-bg-select" ? rec.id : void 0,
        "data-dsh-bg-vselect": selectAttr === "data-dsh-bg-vselect" ? rec.id : void 0,
        title: rec.name,
        children: [
          thumb !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", { src: thumb, alt: rec.name }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", { alt: rec.name }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "button",
            {
              type: "button",
              className: "dsh-bg-del",
              "data-dsh-bg-del": delAttr === "data-dsh-bg-del" ? rec.id : void 0,
              "data-dsh-bg-vdel": delAttr === "data-dsh-bg-vdel" ? rec.id : void 0,
              title,
              children: "\xD7"
            }
          )
        ]
      }
    );
  }
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-bg-page", "data-dsh-bg-page": "true", onClick: onPageClick, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-bg-group", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-bg-title", children: t("title") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-bg-options", children: [
        MODES.map(({ mode, label }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "button",
          {
            type: "button",
            className: "dsh-bg-opt" + (uiMode === mode ? " dsh-bg-selected" : ""),
            onClick: () => {
              setMode(mode);
              refresh();
            },
            children: t(label)
          },
          mode
        )),
        uiMode === "image" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "dsh-bg-opt", onClick: () => imageInputRef.current?.click(), children: t("upload") }),
        uiMode === "video" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "dsh-bg-opt", onClick: () => videoInputRef.current?.click(), children: t("uploadVideo") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { ref: imageInputRef, type: "file", accept: "image/*", style: { display: "none" }, onChange: onImageChange }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { ref: videoInputRef, type: "file", accept: "video/mp4,video/webm,video/ogg", style: { display: "none" }, onChange: onVideoChange })
      ] }),
      config.images.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-bg-gallery-label", children: t("imgGalleryLabel") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-bg-gallery", children: config.images.map((rec) => renderGalleryItem(
          rec,
          config.mode === "image" && config.imageId === rec.id,
          "data-dsh-bg-select",
          "data-dsh-bg-del",
          thumbs[rec.id],
          t("removeTitle")
        )) })
      ] }),
      config.videos.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-bg-gallery-label", children: t("videoGalleryLabel") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-bg-gallery", children: config.videos.map((rec) => renderGalleryItem(
          rec,
          config.mode === "video" && config.videoId === rec.id,
          "data-dsh-bg-vselect",
          "data-dsh-bg-vdel",
          vthumbs[rec.id],
          t("removeVideoTitle")
        )) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-bg-opacity-row", "data-visible": hasActiveMedia ? "true" : "false", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-bg-opacity-label", children: t("opacity") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "input",
          {
            type: "range",
            min: "0",
            max: "100",
            step: "1",
            className: "dsh-bg-opacity-range",
            value: Math.round(config.opacity * 100),
            onChange: (e) => {
              setOpacity(Number(e.target.value) / 100);
              refresh();
            }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsh-bg-opacity-value", children: [
          Math.round(config.opacity * 100),
          "%"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-bg-group", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-bg-title", children: t("glass") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-bg-options", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "button",
        {
          type: "button",
          className: "dsh-bg-opt" + (glassOn ? " dsh-bg-selected" : ""),
          onClick: () => {
            setGlass(!glassOn);
            refresh();
          },
          children: t(glassOn ? "glassOff" : "glassOn")
        }
      ) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-bg-glass-panel", "data-open": glassOn ? "true" : "false", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-bg-glass-tools", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "dsh-bg-opt", onClick: () => {
          resetGlass();
          refresh();
        }, children: t("glassReset") }) }),
        GLASS_PARAMS.map(({ key, label }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-bg-glass-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-bg-glass-label", children: t(label) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "input",
            {
              type: "range",
              min: "0",
              max: "100",
              step: "1",
              className: "dsh-bg-glass-range",
              value: config.glass[key],
              onChange: (e) => {
                setGlassParam(key, Number(e.target.value));
                refresh();
              }
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsh-bg-glass-value", children: [
            config.glass[key],
            "%"
          ] })
        ] }, key))
      ] })
    ] })
  ] });
}

// src/client/styles.ts
var STYLES = String.raw`      /* ===== DeepSeek Harness 个性化 (Personalization) settings module =====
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
`;
var TAG_ID = "dsh-personalization/global";
function injectStyles() {
  if (typeof document === "undefined") return;
  if (document.querySelector('style[data-plugin-css="' + TAG_ID + '"]')) return;
  const tag = document.createElement("style");
  tag.dataset.plugin = "dsh-personalization";
  tag.dataset.pluginCss = TAG_ID;
  tag.textContent = STYLES;
  document.head.appendChild(tag);
}
function removeStyles() {
  const tag = document.querySelector('style[data-plugin-css="' + TAG_ID + '"]');
  if (tag && tag.parentNode) tag.parentNode.removeChild(tag);
}

// src/client/index.ts
var NS = "personalization";
var SECTION_ID = "personalization";
var SECTION_ORDER = 30;
var inject = ["slots", "locale"];
function apply(ctx) {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), "dsh-personalization: dictionaries");
  ctx.effect(() => {
    injectStyles();
    applyConfig(loadConfig());
    const onStorage = (e) => {
      if (e.key === "dsh.customBackground") applyConfig(loadConfig());
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      resetApplied();
      resetThumbCache();
      removeStyles();
    };
  }, "dsh-personalization: styles + boot apply");
  const t = ctx.locale.bind(NS);
  ctx.slots.inject("settings.section", () => ctx.slots.register({
    name: "settings.section",
    id: SECTION_ID,
    order: SECTION_ORDER,
    label: () => t("nav"),
    inject: () => ({ t })
  }, PersonalizationSection));
}
return module.exports; } });
//# sourceMappingURL=client.js.map
