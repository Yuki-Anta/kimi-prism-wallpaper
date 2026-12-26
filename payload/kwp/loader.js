/* Kimi Wallpaper (kwp) — minimal-invasive pure frontend wallpaper & tint layer for Kimi Code Desktop.
 * Zero backend, zero host bundle edits. Only manipulates a negative z-index fixed layer on <body>,
 * CSS custom properties, and its own #kwp-* DOM nodes. Safe to disable at any time.
 */
(() => {
  if (window.__kwpLoaded) return;
  window.__kwpLoaded = true;

  const LS_KEY = 'kwp.settings.v1';
  let scriptSrc = '';
  let assetVer = String(Date.now());
  try {
    scriptSrc = (document.currentScript && document.currentScript.src) || '';
    assetVer = new URL(scriptSrc).searchParams.get('v') || assetVer;
  } catch (_) {}
  const BASE_URL = scriptSrc ? new URL('.', scriptSrc).href : '/kwp/';
  const vurl = (rel) => BASE_URL + rel + (rel.includes('?') ? '&' : '?') + 'v=' + encodeURIComponent(assetVer);

  const BUILTIN = [
    {
      id: 'moonlit-kimi',
      name: '月与棱镜 · 月光',
      kind: 'video',
      file: 'wallpapers/moonlit-kimi.mp4',
      mime: 'video/mp4',
      thumb: 'wallpapers/thumb-moonlit-kimi.jpg',
      poster: 'wallpapers/moonlit-kimi.jpg',
      safeRatio: 0.86,
      safeCenterX: 0.235,
      align: 'center'
    }
  ];

  const PALETTES = {
    starlit: {
      label: '星夜蓝紫',
      dark: { bg: [13, 17, 34], side: [11, 15, 29], bubble: [58, 72, 130], comp: [19, 25, 48] },
      light: { bg: [250, 251, 255], side: [242, 245, 255], bubble: [212, 223, 255], comp: [255, 255, 255] }
    },
    ocean: {
      label: '深海冰蓝',
      dark: { bg: [9, 22, 38], side: [8, 19, 33], bubble: [28, 84, 120], comp: [13, 30, 50] },
      light: { bg: [244, 250, 255], side: [234, 245, 255], bubble: [198, 232, 255], comp: [255, 255, 255] }
    },
    rainy: {
      label: '雨夜灰蓝',
      dark: { bg: [20, 23, 34], side: [17, 20, 30], bubble: [74, 78, 114], comp: [28, 31, 46] },
      light: { bg: [246, 247, 252], side: [238, 240, 248], bubble: [218, 222, 244], comp: [255, 255, 255] }
    },
    none: { label: '仅换壁纸' }
  };

  const ACCENTS = ['#8aa4ff', '#5cc8ff', '#b794f6', '#f0a6ca'];
  const ALIGN_POS = { center: '50% 50%', left: '26% 50%', right: '72% 50%' };

  const DEFAULTS = {
    enabled: true,
    wallpaperId: 'moonlit-kimi',
    palette: 'starlit',
    accent: '#8aa4ff',
    veil: 28,
    blur: 0,
    panelOpacity: 56,
    particles: true,
    pauseHidden: true,
    align: 'center',
    fitMode: 'adaptive',
    fabPos: null,
    fabManual: false,
    panelPos: null
  };

  let customList = [];
  try {
    const raw = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      if (Array.isArray(raw.customList)) customList = raw.customList.filter(x => x && x.id && x.name);
    }
  } catch (_) {}

  let settings = { ...DEFAULTS };
  try {
    const raw = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      const clean = { ...raw };
      delete clean.customList;
      settings = { ...DEFAULTS, ...clean };
      if (clean.cfgVer !== 7 || settings.fitMode === 'contain') {
        settings.fitMode = 'adaptive';
        settings.cfgVer = 7;
      }
    }
  } catch (_) {}

  const saveSettings = () => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ ...settings, customList }));
    } catch (_) {}
  };

  // ---------- IndexedDB for user-imported local blobs ----------
  const openDB = () => new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error('IndexedDB unavailable'));
    const req = indexedDB.open('kwp-db', 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('custom')) db.createObjectStore('custom', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });

  const idbOp = async (mode, fn) => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('custom', mode);
      const store = tx.objectStore('custom');
      const req = fn(store);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => { try { db.close(); } catch (_) {} };
    });
  };
  const idbPut = (rec) => idbOp('readwrite', (s) => s.put(rec));
  const idbGet = (id) => idbOp('readonly', (s) => s.get(id));
  const idbDel = (id) => idbOp('readwrite', (s) => s.delete(id));

  // ---------- helpers ----------
  const hexToRgba = (hex, a) => {
    const m = String(hex).replace('#', '');
    const full = m.length === 3 ? m.split('').map(c => c + c).join('') : m;
    const n = parseInt(full, 16);
    if (isNaN(n)) return `rgba(138,164,255,${a})`;
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  };
  const rgbaOf = (arr, a) => `rgba(${arr[0]},${arr[1]},${arr[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`;

  const findWallpaper = (id) => {
    const b = BUILTIN.find(x => x.id === id);
    if (b) return { ...b, custom: false };
    if (id.startsWith('custom:')) {
      const cid = id.slice(7);
      const c = customList.find(x => x.id === cid);
      if (c) return { ...c, custom: true };
    }
    return null;
  };

  const isLightScheme = () => {
    try {
      const el = document.documentElement;
      const s = el.getAttribute('data-color-scheme');
      if (s === 'light') return true;
      if (s === 'dark') return false;
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    } catch (_) { return false; }
  };

  // ---------- DOM construction ----------
  let stage, videoEl, imgEl, backdropEl, veilEl, canvasEl, fabEl, panelEl, toastEl, tokenStyleEl, mediaStyleEl, fileInput;
  let currentObjectUrl = null;
  let fabDrag = null;
  let loadSeq = 0;
  let videoTimer = null;
  let currentVideoReady = false;
  let panelOpen = false;
  let ctx2d = null;
  let particleRaf = null;
  const motes = [];

  const clearCurrentObjectUrl = () => {
    if (currentObjectUrl) {
      try { URL.revokeObjectURL(currentObjectUrl); } catch (_) {}
      currentObjectUrl = null;
    }
  };

  const setPosterImage = (url) => {
    if (!imgEl) return;
    if (videoEl) {
      videoEl.classList.remove('kwp-active');
      try { videoEl.pause(); } catch (_) {}
    }
    if (!url) return;
    imgEl.src = url;
    imgEl.classList.add('kwp-active');
  };

  const showVideoWithUrl = (url, posterUrl, seq) => {
    if (!videoEl || seq !== loadSeq) return;
    if (videoTimer) { clearTimeout(videoTimer); videoTimer = null; }
    currentVideoReady = false;
    imgEl.classList.remove('kwp-active');
    videoEl.poster = posterUrl || '';
    videoEl.src = url;
    videoEl.muted = true;
    videoEl.loop = true;
    videoEl.playsInline = true;
    videoEl.load();

    videoEl.onloadeddata = () => {
      if (seq !== loadSeq) return;
      currentVideoReady = true;
      if (videoTimer) { clearTimeout(videoTimer); videoTimer = null; }
      videoEl.classList.add('kwp-active');
      imgEl.classList.remove('kwp-active');
      if (!settings.pauseHidden || !document.hidden) {
        videoEl.play().catch(() => {});
      }
    };
    videoEl.onerror = () => {
      if (seq !== loadSeq) return;
      currentVideoReady = false;
      if (posterUrl) setPosterImage(posterUrl);
    };
    videoTimer = setTimeout(() => {
      if (seq !== loadSeq || currentVideoReady) return;
      if (posterUrl) setPosterImage(posterUrl);
    }, 15000);
  };

  const applyWallpaper = async () => {
    if (!settings.enabled) return;
    const seq = ++loadSeq;
    const item = findWallpaper(settings.wallpaperId) || BUILTIN[0];
    if (videoTimer) { clearTimeout(videoTimer); videoTimer = null; }

    try {
      if (item.custom) {
        let rec = null;
        try { rec = await idbGet(item.id); } catch (_) {}
        if (seq !== loadSeq) return;
        if (!rec || !rec.blob) {
          if (toastEl) toastEl.textContent = '本地存储里没找到该文件（可能被清理），请重新导入。';
          const def = BUILTIN[0];
          settings.wallpaperId = def.id;
          saveSettings();
          return applyWallpaper();
        }
        clearCurrentObjectUrl();
        currentObjectUrl = URL.createObjectURL(rec.blob);
        if (backdropEl) backdropEl.src = currentObjectUrl;
        if (item.kind === 'video') {
          showVideoWithUrl(currentObjectUrl, '', seq);
        } else {
          videoEl.classList.remove('kwp-active');
          imgEl.src = currentObjectUrl;
          imgEl.classList.add('kwp-active');
        }
      } else if (item.kind === 'video') {
        // Fetch arrayBuffer from same-origin app://renderer to bypass octet-stream MIME on .mp4,
        // then re-wrap into a typed video/mp4 Blob for native <video> playback.
        videoEl.classList.remove('kwp-active');
        imgEl.src = vurl(item.poster);
        imgEl.classList.add('kwp-active'); // show poster immediately while mp4 decodes

        const res = await fetch(vurl(item.file));
        if (!res.ok) throw new Error('fetch ' + res.status);
        const buf = await res.arrayBuffer();
        if (seq !== loadSeq) return;
        clearCurrentObjectUrl();
        const typed = new Blob([buf], { type: item.mime || 'video/mp4' });
        currentObjectUrl = URL.createObjectURL(typed);
        showVideoWithUrl(currentObjectUrl, vurl(item.poster), seq);
      } else {
        setPosterImage(vurl(item.poster));
      }
      if (backdropEl && item.poster && !item.custom) backdropEl.src = vurl(item.poster);
      computeLayout();
      if (toastEl) toastEl.textContent = '';
    } catch (err) {
      if (seq !== loadSeq) return;
      const item2 = findWallpaper(settings.wallpaperId);
      if (item2 && item2.poster) setPosterImage(vurl(item2.poster));
      if (toastEl) toastEl.textContent = '视频加载失败，已用静态预览图兜底。';
    }
  };

  // ---------- theme tokens & style vars ----------
  const computeLayout = () => {
    if (!mediaStyleEl || !stage) return;
    const blurCss = settings.blur > 0 ? `blur(${Number(settings.blur).toFixed(1)}px)` : 'none';
    const ww = window.innerWidth || 1920;
    const wh = window.innerHeight || 1080;
    const item = findWallpaper(settings.wallpaperId) || BUILTIN[0];
    const R = 16 / 9;
    const cx = item.anchorX !== undefined ? item.anchorX : 0.26;

    const baseScale = settings.blur > 0 ? 'transform:scale(1.05); ' : 'transform:none; ';
    const base = 'position:absolute; margin:0; left:0px; top:0px; width:100%; height:100%; filter:' + blurCss + '; transition:filter 0.2s ease; ' + baseScale + 'transform-origin:center center;';
    let objFit = 'cover';
    let opX = 50;

    if (settings.fitMode === 'cover') {
      objFit = 'cover'; opX = 50;
    } else {
      // adaptive pure cover with smooth focus anchor: keep native center on wide screens,
      // shift focus smoothly so character/moon anchor lands in visible chat area on narrow windows
      objFit = 'cover';
      const wideThreshold = R * 0.94; // ~1.67 aspect ratio
      if (ww / wh >= wideThreshold) {
        opX = 50;
      } else {
        const SW = wh * R; // scaled media width for cover fit
        const overflow = Math.max(1, SW - ww);
        const tx = Math.max(ww * 0.42, Math.min(ww * 0.68, 276 + (ww - 276) * 0.42));
        const rawOffset = cx * SW - tx;
        const pTarget = Math.max(0, Math.min(1, rawOffset / overflow));
        const narrowSpan = Math.max(0.05, wideThreshold - 1.0);
        const blend = Math.max(0, Math.min(1, (wideThreshold - ww / wh) / narrowSpan));
        opX = (0.5 + (pTarget - 0.5) * blend) * 100;
      }
    }
    mediaStyleEl.textContent = `#kwp-stage .kwp-media { ${base} object-fit:${objFit}; object-position:${opX.toFixed(2)}% 50%; }`;
    if (backdropEl) backdropEl.style.opacity = '0';
  };

  const applyTheme = () => {
    if (!tokenStyleEl) return;
    const html = document.documentElement;
    if (!settings.enabled) {
      if (videoEl) { try { videoEl.pause(); } catch (_) {} }
      html.removeAttribute('data-kwp-on');
      tokenStyleEl.textContent = '';
      mediaStyleEl.textContent = '';
      fabEl && fabEl.classList.add('kwp-off');
      return;
    }
    html.setAttribute('data-kwp-on', '1');
    fabEl && fabEl.classList.remove('kwp-off');

    computeLayout();

    if (settings.palette !== 'none' && PALETTES[settings.palette]) {
      const p = PALETTES[settings.palette];
      const op = Math.max(0.2, Math.min(1, settings.panelOpacity / 100));
      const opSide = op;
      const opBub = Math.min(0.96, op + 0.12);
      const opComp = Math.min(0.97, op + 0.06);
      const accent = settings.accent || ACCENTS[0];
      const darkVars = `
  --color-bg: ${rgbaOf(p.dark.bg, op)};
  --color-sidebar-bg: ${rgbaOf(p.dark.side, opSide)};
  --color-user-bubble-bg: ${rgbaOf(p.dark.bubble, opBub)};
  --color-composer-bg: ${rgbaOf(p.dark.comp, opComp)};
  --color-accent: ${accent};
  --color-accent-hover: ${hexToRgba(accent, 0.85)};
  --color-accent-soft: ${hexToRgba(accent, 0.18)};`;
      const lightVars = `
  --color-bg: ${rgbaOf(p.light.bg, op)};
  --color-sidebar-bg: ${rgbaOf(p.light.side, opSide)};
  --color-user-bubble-bg: ${rgbaOf(p.light.bubble, opBub)};
  --color-composer-bg: ${rgbaOf(p.light.comp, opComp)};
  --color-accent: ${accent};
  --color-accent-hover: ${hexToRgba(accent, 0.85)};
  --color-accent-soft: ${hexToRgba(accent, 0.2)};`;
      tokenStyleEl.textContent =
        `html[data-kwp-on="1"], html[data-kwp-on="1"][data-color-scheme="dark"] {${darkVars}\n}\n` +
        `html[data-kwp-on="1"][data-color-scheme="light"] {${lightVars}\n}`;
    } else {
      tokenStyleEl.textContent = '';
    }
    updateVeil();
  };

  const updateVeil = () => {
    if (!veilEl) return;
    veilEl.style.setProperty('--kwp-veil-alpha', (settings.veil / 100).toFixed(3));
    veilEl.style.setProperty('--kwp-veil-rgb', isLightScheme() ? '236,239,250' : '8,10,22');
  };

  // ---------- subtle particle overlay ----------
  const resizeCanvas = () => {
    if (!canvasEl || !ctx2d) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = window.innerWidth, h = window.innerHeight;
    canvasEl.width = Math.max(1, Math.floor(w * dpr));
    canvasEl.height = Math.max(1, Math.floor(h * dpr));
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const tickParticles = () => {
    if (!ctx2d || !canvasEl) return;
    if (!settings.enabled || !settings.particles || document.hidden) {
      particleRaf = null;
      ctx2d.clearRect(0, 0, window.innerWidth, window.innerHeight);
      return;
    }
    const w = window.innerWidth, h = window.innerHeight;
    ctx2d.clearRect(0, 0, w, h);
    const t = performance.now() / 1000;
    for (const m of motes) {
      const y = ((m.y - t * m.speed) % (h + 40) + (h + 40)) % (h + 40) - 20;
      const x = m.x + Math.sin(t * 0.6 + m.phase) * 14;
      const alpha = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(t * 1.4 + m.phase));
      ctx2d.beginPath();
      ctx2d.arc(x, y, m.r, 0, Math.PI * 2);
      ctx2d.fillStyle = `rgba(198, 214, 255, ${alpha.toFixed(3)})`;
      ctx2d.fill();
    }
    particleRaf = requestAnimationFrame(tickParticles);
  };

  const syncParticles = () => {
    if (!canvasEl) return;
    if (!ctx2d) ctx2d = canvasEl.getContext('2d');
    resizeCanvas();
    if (settings.enabled && settings.particles && !document.hidden) {
      if (!particleRaf) particleRaf = requestAnimationFrame(tickParticles);
    } else if (particleRaf) {
      cancelAnimationFrame(particleRaf);
      particleRaf = null;
      ctx2d.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  };

  // ---------- UI building ----------
  const moonSvg = `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M20.4 14.2A8.8 8.8 0 0 1 9.8 3.6a.7.7 0 0 0-.9-.9A10.2 10.2 0 1 0 21.3 15a.7.7 0 0 0-.9-.8Z" fill="currentColor"/>
    <path d="M17.5 3.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z" fill="#f3d27a"/>
  </svg>`;

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };

  const makeSwitch = (on, onChange) => {
    const b = el('button', 'kwp-switch' + (on ? ' kwp-on' : ''));
    b.type = 'button';
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const next = !b.classList.contains('kwp-on');
      b.classList.toggle('kwp-on', next);
      onChange(next);
    });
    return b;
  };

  const buildPanelContent = () => {
    if (!panelEl) return;
    panelEl.innerHTML = '';

    const head = el('div', 'kwp-head');
    const titleWrap = el('div');
    titleWrap.appendChild(el('div', 'kwp-title', '月与棱镜壁纸'));
    titleWrap.appendChild(el('div', 'kwp-subtitle', 'Kimi Code 动态背景 · 拖标题可移动'));
    head.appendChild(titleWrap);

    const headBtns = el('div', 'kwp-head-btns');
    headBtns.addEventListener('pointerdown', (e) => e.stopPropagation());
    const powerSwitch = makeSwitch(settings.enabled, (on) => {
      settings.enabled = on;
      saveSettings();
      applyTheme();
      if (on) {
        if (videoEl && videoEl.src && currentVideoReady) {
          videoEl.classList.add('kwp-active');
          imgEl.classList.remove('kwp-active');
          if (!settings.pauseHidden || !document.hidden) videoEl.play().catch(() => {});
        } else {
          applyWallpaper();
        }
      }
      syncParticles();
      renderGrid();
    });
    const closeBtn = el('button', 'kwp-icon-btn', '×');
    closeBtn.type = 'button';
    closeBtn.title = '收起面板（Alt+K 呼出）';
    closeBtn.addEventListener('click', () => togglePanel(false));
    headBtns.appendChild(powerSwitch);
    headBtns.appendChild(closeBtn);
    head.appendChild(headBtns);
    panelEl.appendChild(head);

    // drag by head
    let dragState = null;
    head.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const rect = panelEl.getBoundingClientRect();
      dragState = { startX: e.clientX, startY: e.clientY, left: rect.left, top: rect.top };
      panelEl.style.right = 'auto';
      panelEl.style.bottom = 'auto';
      panelEl.style.left = rect.left + 'px';
      panelEl.style.top = rect.top + 'px';
      try { head.setPointerCapture(e.pointerId); } catch (_) {}
    });
    head.addEventListener('pointermove', (e) => {
      if (!dragState) return;
      const nx = Math.max(8, Math.min(window.innerWidth - 360, dragState.left + e.clientX - dragState.startX));
      const ny = Math.max(8, Math.min(window.innerHeight - 60, dragState.top + e.clientY - dragState.startY));
      panelEl.style.left = nx + 'px';
      panelEl.style.top = ny + 'px';
    });
    const endHeadDrag = (e) => {
      if (!dragState) return;
      dragState = null;
      try { head.releasePointerCapture(e.pointerId); } catch (_) {}
      const r = panelEl.getBoundingClientRect();
      settings.panelPos = { x: r.left, y: r.top };
      saveSettings();
    };
    head.addEventListener('pointerup', endHeadDrag);
    head.addEventListener('pointercancel', endHeadDrag);

    // wallpaper grid
    panelEl.appendChild(el('div', 'kwp-section-label', '动态壁纸库'));
    const grid = el('div', 'kwp-grid');
    grid.id = 'kwp-grid-inner';
    panelEl.appendChild(grid);
    renderGrid();

    // import buttons
    const btnRow = el('div', 'kwp-btn-row');
    const bVideo = el('button', 'kwp-btn', '导入本地视频');
    bVideo.type = 'button';
    bVideo.addEventListener('click', () => {
      fileInput.accept = 'video/mp4,video/webm';
      fileInput.dataset.kind = 'video';
      fileInput.click();
    });
    const bImg = el('button', 'kwp-btn', '导入本地图片');
    bImg.type = 'button';
    bImg.addEventListener('click', () => {
      fileInput.accept = 'image/png,image/jpeg,image/webp,image/gif';
      fileInput.dataset.kind = 'image';
      fileInput.click();
    });
    btnRow.appendChild(bVideo);
    btnRow.appendChild(bImg);
    panelEl.appendChild(btnRow);

    // palette pills
    panelEl.appendChild(el('div', 'kwp-section-label', '界面配色（令牌重映射）'));
    const pills = el('div', 'kwp-pills');
    Object.keys(PALETTES).forEach((key) => {
      const p = el('button', 'kwp-pill' + (settings.palette === key ? ' kwp-selected' : ''), PALETTES[key].label);
      p.type = 'button';
      p.addEventListener('click', () => {
        settings.palette = key;
        saveSettings();
        applyTheme();
        buildPanelContent();
      });
      pills.appendChild(p);
    });
    panelEl.appendChild(pills);

    // accent dots
    const dotRowWrap = el('div', 'kwp-section-label', '强调色');
    const dots = el('div', 'kwp-dots');
    ACCENTS.forEach((hex) => {
      const d = el('button', 'kwp-dot' + (settings.accent === hex ? ' kwp-selected' : ''));
      d.type = 'button';
      d.style.background = hex;
      d.title = hex;
      d.addEventListener('click', () => {
        settings.accent = hex;
        saveSettings();
        applyTheme();
        dots.querySelectorAll('.kwp-dot').forEach(n => n.classList.remove('kwp-selected'));
        d.classList.add('kwp-selected');
      });
      dots.appendChild(d);
    });
    dotRowWrap.appendChild(dots);
    panelEl.appendChild(dotRowWrap);

    // sliders
    const addSlider = (label, min, max, val, fmt, onInput) => {
      const wrap = el('div', 'kwp-slider-row');
      const top = el('div', 'kwp-slider-top');
      const vSpan = el('span', 'kwp-slider-val', fmt(val));
      top.appendChild(el('span', '', label));
      top.appendChild(vSpan);
      const input = el('input');
      input.type = 'range';
      input.min = String(min);
      input.max = String(max);
      input.step = '1';
      input.value = String(val);
      input.addEventListener('input', () => {
        const v = Number(input.value);
        vSpan.textContent = fmt(v);
        onInput(v);
        saveSettings();
      });
      wrap.appendChild(top);
      wrap.appendChild(input);
      panelEl.appendChild(wrap);
    };
    const sLabel = el('div', 'kwp-section-label', '画面调节');
    panelEl.appendChild(sLabel);
    addSlider('背景遮罩压暗', 0, 95, settings.veil, v => v + '%', v => {
      settings.veil = v;
      updateVeil();
    });
    addSlider('背景模糊半径', 0, 20, settings.blur, v => (v === 0 ? '关闭' : v + ' px'), v => {
      settings.blur = v;
      applyTheme();
    });
    addSlider('面板背景浓度', 20, 100, settings.panelOpacity, v => v + '%', v => {
      settings.panelOpacity = v;
      applyTheme();
    });

    // adaptive fit mode selector
    const fLabel = el('div', 'kwp-section-label', '画面适配方式（随窗口宽度自动调整）');
    panelEl.appendChild(fLabel);
    const fitPills = el('div', 'kwp-pills');
    [['adaptive', '自适应'], ['cover', '铺满裁切']].forEach(([k, label]) => {
      const p = el('button', 'kwp-pill' + (settings.fitMode === k ? ' kwp-selected' : ''), label);
      p.type = 'button';
      p.addEventListener('click', () => {
        settings.fitMode = k;
        saveSettings();
        applyTheme();
        fitPills.querySelectorAll('.kwp-pill').forEach(n => n.classList.remove('kwp-selected'));
        p.classList.add('kwp-selected');
      });
      fitPills.appendChild(p);
    });
    panelEl.appendChild(fitPills);

    // toggles
    const togs = el('div', 'kwp-toggles');
    const t1 = el('div', 'kwp-toggle-row');
    t1.appendChild(el('span', '', '星尘微粒子漂浮层'));
    t1.appendChild(makeSwitch(settings.particles, (on) => {
      settings.particles = on;
      saveSettings();
      syncParticles();
    }));
    const t2 = el('div', 'kwp-toggle-row');
    t2.appendChild(el('span', '', '窗口隐藏时暂停视频省电'));
    t2.appendChild(makeSwitch(settings.pauseHidden, (on) => {
      settings.pauseHidden = on;
      saveSettings();
      if (!on && settings.enabled && currentVideoReady) videoEl.play().catch(() => {});
    }));
    togs.appendChild(t1);
    togs.appendChild(t2);
    panelEl.appendChild(togs);

    const rstRow = el('div', 'kwp-btn-row');
    const bRst = el('button', 'kwp-btn', '重置按钮与面板位置');
    bRst.type = 'button';
    bRst.addEventListener('click', () => {
      settings.fabManual = false;
      settings.fabPos = null;
      settings.panelPos = null;
      saveSettings();
      anchorFab();
      togglePanel(true);
    });
    rstRow.appendChild(bRst);
    panelEl.appendChild(rstRow);

    toastEl = el('div', 'kwp-toast');
    panelEl.appendChild(toastEl);
    panelEl.appendChild(el('div', 'kwp-note', '零后端进程 · 不改客户端主程序 · 配置存于本地。快捷键 Alt+K 呼出/收起面板；拖动小月亮可换位置。'));
  };

  function renderGrid() {
    const grid = document.getElementById('kwp-grid-inner');
    if (!grid) return;
    grid.innerHTML = '';
    const items = [...BUILTIN.map(b => ({ ...b, custom: false })), ...customList.map(c => ({ ...c, custom: true }))];
    for (const item of items) {
      const fullId = item.custom ? ('custom:' + item.id) : item.id;
      const card = el('div', 'kwp-card' + (settings.wallpaperId === fullId ? ' kwp-selected' : ''));
      card.dataset.wpid = fullId;
      const img = el('img', 'kwp-card-thumb');
      img.loading = 'lazy';
      if (item.custom) {
        if (item.kind === 'image') {
          idbGet(item.id).then(rec => {
            if (rec && rec.blob && card.isConnected) {
              const u = URL.createObjectURL(rec.blob);
              img.src = u;
              setTimeout(() => URL.revokeObjectURL(u), 5000);
            }
          }).catch(() => {});
          img.style.background = 'linear-gradient(135deg,#26315e,#151b36)';
        } else {
          // video custom thumb: paint a dark gradient placeholder with play glyph
          img.style.display = 'none';
          card.style.background = 'linear-gradient(135deg, rgba(42,56,108,0.8), rgba(24,30,58,0.9))';
          card.style.minHeight = '104px';
        }
      } else {
        img.src = vurl(item.thumb || item.poster);
      }
      card.appendChild(img);
      card.appendChild(el('div', 'kwp-badge', item.kind === 'video' ? '动态' : '静态'));
      card.appendChild(el('div', 'kwp-card-name', item.name));
      if (item.custom) {
        const del = el('button', 'kwp-del', '×');
        del.type = 'button';
        del.title = '删除这条自定义壁纸';
        del.addEventListener('click', async (e) => {
          e.stopPropagation();
          try { await idbDel(item.id); } catch (_) {}
          customList = customList.filter(x => x.id !== item.id);
          if (settings.wallpaperId === fullId) settings.wallpaperId = BUILTIN[0].id;
          saveSettings();
          applyWallpaper();
          renderGrid();
        });
        card.appendChild(del);
      }
      card.addEventListener('click', () => {
        settings.wallpaperId = fullId;
        if (item.align && settings.palette !== 'none') {
          // keep user's chosen alignment unless switching between builtin defaults? keep explicit user align
        }
        saveSettings();
        if (!settings.enabled) {
          settings.enabled = true;
          applyTheme();
        }
        applyWallpaper();
        renderGrid();
      });
      grid.appendChild(card);
    }
  }

  // ---------- import handling ----------
  const handleFileImport = async () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    const kind = (file.type.startsWith('video/') || /\.(mp4|webm|mov|mkv)$/i.test(file.name)) ? 'video' : 'image';
    if (kind === 'video' && !/\.(mp4|webm)$/i.test(file.name) && !/video\/(mp4|webm)/i.test(file.type)) {
      toastEl.textContent = '仅支持 mp4 / webm 视频（其他编码建议先转 mp4）。';
      fileInput.value = '';
      return;
    }
    const id = 'u' + Date.now().toString(36);
    const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 16) || '自定义壁纸';
    const rec = { id, name: cleanName, kind, blob: file, createdAt: Date.now() };
    try {
      await idbPut(rec);
      customList.push({ id, name: cleanName, kind });
      settings.wallpaperId = 'custom:' + id;
      if (!settings.enabled) settings.enabled = true;
      saveSettings();
      applyTheme();
      applyWallpaper();
      renderGrid();
      toastEl.textContent = '已导入并保存到本地（重启后依然有效）。';
    } catch (err) {
      // fallback: session-only blob
      clearCurrentObjectUrl();
      currentObjectUrl = URL.createObjectURL(file);
      if (kind === 'video') showVideoWithUrl(currentObjectUrl, '', loadSeq);
      else setPosterImage(currentObjectUrl);
      settings.enabled = true;
      applyTheme();
      toastEl.textContent = '本地数据库不可用：已临时播放，重启后需重选文件。';
    }
    fileInput.value = '';
  };

  // ---------- open / close panel & fab ----------
  const anchorFab = () => {
    if (!fabEl || (fabDrag && fabDrag.moved)) return;
    const bw = fabEl.offsetWidth || 88;
    if (settings.fabManual && settings.fabPos) {
      fabEl.style.right = 'auto'; fabEl.style.bottom = 'auto';
      fabEl.style.left = Math.max(4, Math.min(window.innerWidth - bw - 4, settings.fabPos.x)) + 'px';
      fabEl.style.top = Math.max(4, Math.min(window.innerHeight - 36, settings.fabPos.y)) + 'px';
      return;
    }
    const comp = document.querySelector('.chat-dock .composer-card') || document.querySelector('.composer-card') || document.querySelector('.chat-dock');
    if (comp) {
      const r = comp.getBoundingClientRect();
      if (r.width > 100 && r.bottom > 0 && r.top < window.innerHeight) {
        const nx = Math.max(8, Math.min(window.innerWidth - bw - 8, r.right - bw - 4));
        const ny = Math.max(8, r.top - 35);
        fabEl.style.right = 'auto'; fabEl.style.bottom = 'auto';
        fabEl.style.left = Math.round(nx) + 'px';
        fabEl.style.top = Math.round(ny) + 'px';
        return;
      }
    }
    fabEl.style.right = 'auto'; fabEl.style.bottom = 'auto';
    fabEl.style.left = Math.round(Math.min(window.innerWidth - bw - 12, window.innerWidth * 0.62)) + 'px';
    fabEl.style.top = Math.round(window.innerHeight - 170) + 'px';
  };

  function togglePanel(force) {
    panelOpen = typeof force === 'boolean' ? force : !panelOpen;
    if (!panelEl) return;
    if (panelOpen) {
      buildPanelContent();
      panelEl.classList.add('kwp-open');
      panelEl.style.right = 'auto';
      panelEl.style.bottom = 'auto';
      if (settings.panelPos) {
        const x = Math.max(8, Math.min(window.innerWidth - 360, settings.panelPos.x));
        const y = Math.max(8, Math.min(window.innerHeight - 80, settings.panelPos.y));
        panelEl.style.left = x + 'px';
        panelEl.style.top = y + 'px';
      } else {
        const ph = panelEl.offsetHeight || 740;
        const pw = panelEl.offsetWidth || 348;
        const fr = fabEl.getBoundingClientRect();
        const comp = document.querySelector('.chat-dock .composer-card') || document.querySelector('.composer-card');
        const rightEdge = comp ? comp.getBoundingClientRect().right : fr.right;
        const topRef = comp ? comp.getBoundingClientRect().top : fr.bottom;
        let px = Math.max(12, Math.min(window.innerWidth - pw - 12, rightEdge - pw - 8));
        let py = topRef - ph - 14;
        if (py < 8) py = Math.max(8, Math.min(window.innerHeight - ph - 8, fr.bottom + 8));
        panelEl.style.left = Math.round(px) + 'px';
        panelEl.style.top = Math.round(py) + 'px';
      }
    } else {
      panelEl.classList.remove('kwp-open');
    }
  }

  const boot = () => {
    if (!document.body) {
      setTimeout(boot, 60);
      return;
    }
    if (document.getElementById('kwp-stage')) return;

    // link style.css with cache-busting version
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = vurl('style.css');
    document.head.appendChild(link);

    tokenStyleEl = document.createElement('style');
    tokenStyleEl.id = 'kwp-tokens';
    document.head.appendChild(tokenStyleEl);
    mediaStyleEl = document.createElement('style');
    mediaStyleEl.id = 'kwp-media-style';
    document.head.appendChild(mediaStyleEl);

    stage = el('div');
    stage.id = 'kwp-stage';
    videoEl = document.createElement('video');
    videoEl.className = 'kwp-media';
    videoEl.muted = true;
    videoEl.loop = true;
    videoEl.setAttribute('playsinline', '');
    videoEl.setAttribute('muted', '');
    imgEl = document.createElement('img');
    imgEl.className = 'kwp-media';
    imgEl.alt = '';
    veilEl = el('div');
    veilEl.id = 'kwp-veil';
    canvasEl = document.createElement('canvas');
    canvasEl.id = 'kwp-particles';
    backdropEl = document.createElement('img');
    backdropEl.className = 'kwp-backdrop';
    backdropEl.alt = '';
    backdropEl.src = vurl(BUILTIN[0].poster);
    stage.appendChild(backdropEl);
    stage.appendChild(videoEl);
    stage.appendChild(imgEl);
    stage.appendChild(veilEl);
    stage.appendChild(canvasEl);
    document.body.appendChild(stage);

    fabEl = el('div', 'kwp-fab' + (settings.enabled ? '' : ' kwp-off'));
    fabEl.id = 'kwp-fab';
    fabEl.title = '月与棱镜壁纸设置（点击开关面板，拖动可自定义位置）';
    fabEl.innerHTML = moonSvg + '<span class="kwp-fab-text">壁纸</span>';
    document.body.appendChild(fabEl);
    anchorFab();

    // fab drag vs click
    fabEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const r = fabEl.getBoundingClientRect();
      fabDrag = { sx: e.clientX, sy: e.clientY, x: r.left, y: r.top, moved: false };
      try { fabEl.setPointerCapture(e.pointerId); } catch (_) {}
    });
    fabEl.addEventListener('pointermove', (e) => {
      if (!fabDrag) return;
      const dx = e.clientX - fabDrag.sx, dy = e.clientY - fabDrag.sy;
      if (!fabDrag.moved && Math.hypot(dx, dy) > 5) {
        fabDrag.moved = true;
        fabEl.classList.add('kwp-dragging');
      }
      if (fabDrag.moved) {
        const nx = Math.max(4, Math.min(window.innerWidth - 46, fabDrag.x + dx));
        const ny = Math.max(4, Math.min(window.innerHeight - 46, fabDrag.y + dy));
        fabEl.style.right = 'auto';
        fabEl.style.bottom = 'auto';
        fabEl.style.left = nx + 'px';
        fabEl.style.top = ny + 'px';
      }
    });
    const fabUp = (e) => {
      if (!fabDrag) return;
      const moved = fabDrag.moved;
      fabDrag = null;
      fabEl.classList.remove('kwp-dragging');
      try { fabEl.releasePointerCapture(e.pointerId); } catch (_) {}
      if (moved) {
        const r = fabEl.getBoundingClientRect();
        settings.fabPos = { x: r.left, y: r.top };
        settings.fabManual = true;
        saveSettings();
      } else {
        togglePanel();
      }
    };
    fabEl.addEventListener('pointerup', fabUp);
    fabEl.addEventListener('pointercancel', () => { fabDrag = null; fabEl.classList.remove('kwp-dragging'); });

    panelEl = el('div');
    panelEl.id = 'kwp-panel';
    document.body.appendChild(panelEl);

    fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.style.display = 'none';
    fileInput.addEventListener('change', handleFileImport);
    document.body.appendChild(fileInput);

    window.addEventListener('resize', () => { resizeCanvas(); updateVeil(); anchorFab(); computeLayout(); });
    let __lastWW = window.innerWidth, __lastWH = window.innerHeight;
    setInterval(() => { if (window.innerWidth !== __lastWW || window.innerHeight !== __lastWH) { __lastWW = window.innerWidth; __lastWH = window.innerHeight; computeLayout(); } }, 500);
    setInterval(() => { if (!settings.fabManual && !panelOpen) anchorFab(); }, 1500);
    document.addEventListener('visibilitychange', () => {
      if (settings.pauseHidden && videoEl) {
        if (document.hidden) videoEl.pause();
        else if (settings.enabled && currentVideoReady) videoEl.play().catch(() => {});
      }
      syncParticles();
    });
    window.addEventListener('keydown', (e) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        togglePanel();
      }
    });

    // watch scheme changes (light/dark/system)
    try {
      const mo = new MutationObserver(() => updateVeil());
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-color-scheme'] });
    } catch (_) {}

    applyTheme();
    if (settings.enabled) applyWallpaper();
    ctx2d = canvasEl.getContext('2d');
    for (let i = 0; i < 26; i++) {
      motes.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: 1 + Math.random() * 1.8,
        speed: 5 + Math.random() * 12,
        phase: Math.random() * Math.PI * 2
      });
    }
    syncParticles();

    // small diagnostic hook for read-only verification
    window.__kwp = {
      getSettings: () => ({ ...settings }),
      isVideoActive: () => !!(videoEl && videoEl.classList.contains('kwp-active')),
      videoState: () => videoEl ? ({ readyState: videoEl.readyState, currentTime: videoEl.currentTime, paused: videoEl.paused, duration: videoEl.duration, srcPrefix: (videoEl.src || '').slice(0, 30) }) : null,
      togglePanel,
      resetPositions: () => {
        settings.fabManual = false;
        settings.fabPos = null;
        settings.panelPos = null;
        saveSettings();
        anchorFab();
        if (panelOpen) togglePanel(true);
      }
    };
  };

  try {
    boot();
  } catch (err) {
    try { console.error('[kwp] init failed, restoring host style', err); } catch (_) {}
    try {
      document.documentElement.removeAttribute('data-kwp-on');
      ['kwp-tokens', 'kwp-media-style'].forEach(id => {
        const n = document.getElementById(id);
        if (n) n.remove();
      });
    } catch (_) {}
  }
})();
