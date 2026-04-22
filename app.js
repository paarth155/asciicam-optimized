/**
 * ASCIIcam — app.js
 * Full client-side ASCII art live camera web app.
 * No framework, no bundler. Pure vanilla JS.
 */

(function () {
  'use strict';

  // ────────────────────────────────────────────
  // 0. CONFIGURATION & STATE
  // ────────────────────────────────────────────
  const RAMPS = {
    classic:  ' .:-=+*#%@',
    blocks:   '  ░▒▓█',
    matrix:   ' .:+*#@01',
    braille:  ' ⠁⠂⠃⠄⠅⠆⠇⠈⠉⠊⠋⠌⠍⠎⠏'
  };

  const state = {
    density: 80,               // columns
    ramp: 'classic',
    theme: 'green',
    invert: false,
    mirror: false,
    enhance: true,
    videoFilter: 'none',
    paused: false,

    stream: null,
    animFrameId: null,
    lastFrameTime: 0,
    frameInterval: 1000 / 30,  // target 30fps
    fpsCounter: 0,
    fpsTimestamp: 0,
    currentFps: 0,
    lastComputeMs: 0
  };

  // ────────────────────────────────────────────
  // 1. DOM REFERENCES
  // ────────────────────────────────────────────
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const els = {
    splash:           $('#splashScreen'),
    splashStatus:     $('#splashStatus'),
    splashFeedStatus: $('#splashFeedStatus'),
    splashError:      $('#splashError'),
    btnGrant:         $('#btnGrant'),

    app:              $('#appContainer'),
    video:            $('#cameraVideo'),
    canvas:           $('#captureCanvas'),
    asciiOutput:      $('#asciiOutput'),
    asciiFrame:       $('#asciiFrame'),

    // Status bar
    statusFps:     $('#statusFps'),
    statusLatency: $('#statusLatency'),
    statusMem:     $('#statusMem'),
    statusClock:   $('#statusClock'),

    // Desktop density
    densitySlider: $('#densitySlider'),
    densityValue:  $('#densityValue'),

    // Panel density
    panelDensitySlider: $('#panelDensitySlider'),
    panelDensityValue:  $('#panelDensityValue'),

    // Mobile density
    mobileDensitySlider: $('#mobileDensitySlider'),
    mobileDensityValue:  $('#mobileDensityValue'),

    // Desktop toggles
    themeBtnToggle:  $('#themeBtnToggle'),
    invertToggle:    $('#invertToggle'),
    edgeToggle:      $('#edgeToggle'),

    // Download buttons
    btnPng:       $('#btnPng'),
    btnTxt:       $('#btnTxt'),
    mobileBtnPng: $('#mobileBtnPng'),
    mobileBtnTxt: $('#mobileBtnTxt'),

    // Mobile toggles
    mobileThemeBtn:   $('#mobileThemeBtn'),
    mobileInvertBtn:  $('#mobileInvertBtn'),

    // Settings overlay
    settingsOverlay:   $('#settingsOverlay'),
    settingsBackdrop:  $('#settingsBackdrop'),
    btnOpenSettings:   $('#btnOpenSettings'),
    btnMobileSettings: $('#btnMobileSettings'),
    btnCloseSettings:  $('#btnCloseSettings'),

    // Drawer toggles
    drawerInvertToggle:    $('#drawerInvertToggle'),
    drawerMirrorToggle:    $('#drawerMirrorToggle'),
    drawerEnhanceToggle:   $('#drawerEnhanceToggle'),

    // Panel toggles
    panelMirrorToggle:     $('#panelMirrorToggle'),
    panelEnhanceToggle:    $('#panelEnhanceToggle'),

    // Desktop Filter anchor
    btnScrollToFilters:    $('#btnScrollToFilters'),
    videoFiltersSection:   $('#videoFiltersSection'),

    // Console
    consoleText: $('#consoleText'),

    // Mobile nav
    mobileNavSnap:     $('#mobileNavSnap'),
    mobileNavLive:     $('#mobileNavLive'),
    mobileNavLiveIcon: $('#mobileNavLiveIcon'),
    mobileNavLiveText: $('#mobileNavLiveText'),
    mobileNavGrid:     $('#mobileNavGrid'),
  };

  const ctx = els.canvas.getContext('2d', { willReadFrequently: true });

  // ────────────────────────────────────────────
  // 2. SPLASH SCREEN & CAMERA ACCESS
  // ────────────────────────────────────────────
  function logConsole(msg) {
    const line = document.createElement('span');
    line.textContent = '> ' + msg;
    const br = document.createElement('br');
    els.consoleText.appendChild(line);
    els.consoleText.appendChild(br);
    // Keep scrolled to bottom
    els.consoleText.parentElement.scrollTop = els.consoleText.parentElement.scrollHeight;
  }

  els.btnGrant.addEventListener('click', requestCamera);

  async function requestCamera() {
    els.btnGrant.disabled = true;
    els.btnGrant.textContent = 'Requesting...';
    els.splashStatus.textContent = '[ CONNECTING ]';
    els.splashFeedStatus.textContent = 'Feed_Connecting...';
    els.splashError.classList.remove('visible');

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera API not available (requires HTTPS or localhost).');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }
      });
      state.stream = stream;
      els.video.srcObject = stream;

      // Wait for video to be ready and playing
      await new Promise((resolve, reject) => {
        els.video.onloadedmetadata = () => {
          els.video.play()
            .then(resolve)
            .catch(reject);
        };
        els.video.onerror = (e) => reject(new Error('Video element error: ' + (els.video.error ? els.video.error.message : 'Unknown')));
      });

      els.splashStatus.textContent = '[ CONNECTED ]';
      els.splashFeedStatus.textContent = 'Feed_Online';

      logConsole('CAMERA STREAM ACQUIRED');
      logConsole('RESOLUTION: ' + els.video.videoWidth + 'x' + els.video.videoHeight);
      logConsole('STREAM ACTIVE. RENDERING...');

      // Transition to app
      setTimeout(() => {
        els.splash.style.opacity = '0';
        els.splash.style.transition = 'opacity 0.5s ease';
        setTimeout(() => {
          els.splash.style.display = 'none';
          els.app.classList.add('visible');
          startRendering();
        }, 500);
      }, 600);

    } catch (err) {
      console.error('Camera access denied:', err);
      els.splashError.innerHTML = '&#9888; Error: ' + err.message;
      els.splashError.classList.add('visible');
      els.splashStatus.textContent = '[ ERROR ]';
      els.splashFeedStatus.textContent = 'Feed_Denied';
      els.btnGrant.disabled = false;
      els.btnGrant.textContent = 'Retry Access';
    }
  }

  // ────────────────────────────────────────────
  // 3. ASCII RENDERING LOOP
  // ────────────────────────────────────────────
  function startRendering() {
    state.fpsTimestamp = performance.now();
    state.lastFrameTime = performance.now();
    renderLoop(performance.now());
  }

  function renderLoop(timestamp) {
    if (state.paused) {
      state.animFrameId = requestAnimationFrame(renderLoop);
      return;
    }

    state.animFrameId = requestAnimationFrame(renderLoop);

    const elapsed = timestamp - state.lastFrameTime;
    if (elapsed < state.frameInterval) return;
    state.lastFrameTime = timestamp - (elapsed % state.frameInterval);

    // FPS tracking
    state.fpsCounter++;
    if (timestamp - state.fpsTimestamp >= 1000) {
      state.currentFps = state.fpsCounter;
      state.fpsCounter = 0;
      state.fpsTimestamp = timestamp;
      els.statusFps.textContent = 'FPS: ' + state.currentFps;
    }

    const t0 = performance.now();
    processFrame();
    state.lastComputeMs = performance.now() - t0;
  }

  function buildFilterString() {
    let f = '';
    if (state.videoFilter === 'grayscale') f += 'grayscale(1) ';
    else if (state.videoFilter === 'sepia') f += 'sepia(1) contrast(1.2) ';
    else if (state.videoFilter === 'invert') f += 'invert(1) ';

    if (state.enhance) {
      f += 'contrast(1.2) brightness(1.1) saturate(1.2)';
    }

    return f.trim() || 'none';
  }

  function processFrame() {
    const video = els.video;
    if (video.readyState < 2) return;

    const cols = state.density;
    const aspectRatio = video.videoHeight / video.videoWidth;
    const charAspect = 0.55; // approximate height/width ratio of monospace chars
    const rows = Math.floor(cols * aspectRatio * charAspect);

    els.canvas.width = cols;
    els.canvas.height = rows;

    // Apply filters for higher quality output
    ctx.filter = buildFilterString();

    if (state.mirror) {
      ctx.translate(cols, 0);
      ctx.scale(-1, 1);
    }
    
    // Draw video frame to canvas, downsampled
    ctx.drawImage(video, 0, 0, cols, rows);
    
    if (state.mirror) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    let imageData = ctx.getImageData(0, 0, cols, rows);
    let pixels = imageData.data;

    // Update ASCII Output
    const ramp = RAMPS[state.ramp];
    const rampLen = ramp.length;
    
    renderAsciiFrame(pixels, cols, rows, ramp, rampLen);

    // Auto-size font to fit frame
    autoSizeFont(cols, rows);
  }

  // ────────────────────────────────────────────
  // 4. ASCII CONVERTER
  // ────────────────────────────────────────────
  const _HSL = { h: 0, s: 0, l: 0 };
  const CHAR_MAP = { ' ': '&nbsp;', '<': '&lt;', '>': '&gt;', '&': '&amp;' };

  function renderAsciiFrame(pixels, cols, rows, ramp, rampLen) {
    const isTruecolor = (state.theme === 'truecolor');
    let output = '';

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const idx = (y * cols + x) * 4;
        const r = pixels[idx];
        const g = pixels[idx + 1];
        const b = pixels[idx + 2];

        let brightness = getBrightness(r, g, b);
        if (state.invert) brightness = 255 - brightness;

        const charIdx = Math.floor((brightness / 255) * (rampLen - 1));
        let ch = ramp[charIdx];
        
        if (isTruecolor) {
          // Escape HTML safely
          ch = CHAR_MAP[ch] || ch;

          rgbToHsl(r, g, b, _HSL);
          let sat = Math.min(_HSL.s * 1.4, 100);
          let lit = Math.max(_HSL.l, 25);
          
          // Color quantizer to reduce color space layout overhead
          sat = Math.round(sat / 10) * 10;
          lit = Math.round(lit / 10) * 10;
          
          output += `<span style="color:hsl(${_HSL.h}, ${sat}%, ${lit}%)">${ch}</span>`;
        } else {
          output += ch;
        }
      }
      if (isTruecolor) {
        output += '<br/>';
      } else {
        output += '\n';
      }
    }

    // Super fast string mapping to view layer
    if (isTruecolor) {
      els.asciiOutput.innerHTML = output;
    } else {
      els.asciiOutput.textContent = output;
    }
  }

  function getBrightness(r, g, b) {
    return r * 0.299 + g * 0.587 + b * 0.114;
  }

  function rgbToHsl(r, g, b, outObj) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }

    // Bin Hue to 10-degree increments to drastically reduce DOM node churn
    outObj.h = Math.round(h * 36) * 10;
    outObj.s = Math.round(s * 100);
    outObj.l = Math.round(l * 100);
  }



  // ────────────────────────────────────────────
  // 6. AUTO-SIZE FONT
  // ────────────────────────────────────────────
  function autoSizeFont(cols, rows) {
    const frame = els.asciiFrame;
    const fw = frame.clientWidth - 16;
    const fh = frame.clientHeight - 16;

    // Each character needs width and height
    // Monospace char aspect ~0.6 (w:h)
    const charW = fw / cols;
    const charH = fh / rows;
    const fontSize = Math.min(charW / 0.6, charH) * 0.95;
    const clamped = Math.max(3, Math.min(fontSize, 18));

    els.asciiOutput.style.fontSize = clamped + 'px';
    els.asciiOutput.style.lineHeight = (clamped * 1.0) + 'px';
    els.asciiOutput.style.letterSpacing = '0px';
  }

  // ────────────────────────────────────────────
  // 7. DOWNLOAD FUNCTIONS
  // ────────────────────────────────────────────
  function downloadTxt() {
    const text = els.asciiOutput.textContent || els.asciiOutput.innerText;
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'asciicam_' + Date.now() + '.txt';
    a.click();
    URL.revokeObjectURL(url);
    logConsole('EXPORT TXT [OK]');
  }

  function downloadPng() {
    logConsole('RENDERING PNG...');
    // Temporarily make output selectable for html2canvas
    const pre = els.asciiOutput;
    const oldUserSelect = pre.style.userSelect;
    pre.style.userSelect = 'auto';

    html2canvas(els.asciiFrame, {
      backgroundColor: '#000000',
      scale: 2,
      logging: false,
    }).then((canvas) => {
      pre.style.userSelect = oldUserSelect;
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = 'asciicam_' + Date.now() + '.png';
      a.click();
      logConsole('EXPORT PNG [OK]');
    }).catch((err) => {
      pre.style.userSelect = oldUserSelect;
      logConsole('PNG EXPORT FAILED: ' + err.message);
    });
  }

  // ────────────────────────────────────────────
  // 8. CONTROL SYNC
  // ────────────────────────────────────────────
  // Sync a toggle state across all duplicated controls
  function syncToggle(prop, value) {
    state[prop] = value;

    switch (prop) {
      case 'invert':
        els.invertToggle.checked = value;
        if (els.drawerInvertToggle) els.drawerInvertToggle.checked = value;
        if (els.mobileInvertBtn) els.mobileInvertBtn.classList.toggle('active', value);
        break;
      case 'mirror':
        if (els.panelMirrorToggle) els.panelMirrorToggle.checked = value;
        if (els.drawerMirrorToggle) els.drawerMirrorToggle.checked = value;
        break;
      case 'enhance':
        if (els.panelEnhanceToggle) els.panelEnhanceToggle.checked = value;
        if (els.drawerEnhanceToggle) els.drawerEnhanceToggle.checked = value;
        break;
      case 'paused':
        if (els.mobileNavLiveIcon) {
          els.mobileNavLiveIcon.textContent = value ? 'play_circle' : 'pause_circle';
          els.mobileNavLiveText.textContent = value ? 'PLAY' : 'PAUSE';
          els.mobileNavLive.classList.toggle('active', !value);
        }
        break;
    }
  }

  function syncTheme(theme) {
    state.theme = theme;
    
    // Update data attribute for CSS
    document.documentElement.setAttribute('data-theme', theme);

    // Sync button text
    let shortName = 'GRN';
    if (theme === 'amber') shortName = 'AMB';
    if (theme === 'cyan') shortName = 'CYN';
    if (theme === 'truecolor') shortName = 'RGB';
    
    if (els.themeBtnToggle) {
      els.themeBtnToggle.querySelector('span').textContent = 'THEME: ' + shortName;
    }
    if (els.mobileThemeBtn) {
      els.mobileThemeBtn.textContent = 'THM: ' + shortName;
    }

    // Sync radios (desktop panel)
    const desktopRadios = document.querySelectorAll('input[name="appTheme"]');
    desktopRadios.forEach(r => r.checked = (r.value === theme));

    // Sync radios (drawer)
    const drawerRadios = document.querySelectorAll('input[name="drawerAppTheme"]');
    drawerRadios.forEach(r => r.checked = (r.value === theme));
    logConsole('THEME: ' + theme.toUpperCase());
  }

  function syncVideoFilter(filter) {
    state.videoFilter = filter;
    
    // Sync desktop panel
    const desktopRadios = document.querySelectorAll('input[name="videoFilter"]');
    desktopRadios.forEach(r => r.checked = (r.value === filter));
    
    // Sync drawer
    const drawerRadios = document.querySelectorAll('input[name="drawerVideoFilter"]');
    drawerRadios.forEach(r => r.checked = (r.value === filter));

    logConsole('FILTER: ' + filter.toUpperCase());
  }

  function cycleTheme() {
    const themes = ['green', 'amber', 'cyan', 'truecolor'];
    const idx = themes.indexOf(state.theme);
    const next = themes[(idx + 1) % themes.length];
    syncTheme(next);
  }

  function syncDensity(value) {
    state.density = value;
    els.densitySlider.value = value;
    els.panelDensitySlider.value = value;
    els.mobileDensitySlider.value = value;
    els.densityValue.textContent = value;
    els.panelDensityValue.textContent = value + ' cols';
    els.mobileDensityValue.textContent = value;
  }

  function syncRamp(value) {
    state.ramp = value;
    // Sync desktop panel
    const desktopRadios = document.querySelectorAll('input[name="charRamp"]');
    desktopRadios.forEach(r => r.checked = (r.value === value));
    // Sync drawer
    const drawerRadios = document.querySelectorAll('input[name="drawerCharRamp"]');
    drawerRadios.forEach(r => r.checked = (r.value === value));
    logConsole('RAMP: ' + value.toUpperCase());
  }

  // ────────────────────────────────────────────
  // 9. EVENT BINDING
  // ────────────────────────────────────────────
  function bindEvents() {
    // --- Density sliders ---
    els.densitySlider.addEventListener('input', (e) => syncDensity(parseInt(e.target.value)));
    els.panelDensitySlider.addEventListener('input', (e) => syncDensity(parseInt(e.target.value)));
    els.mobileDensitySlider.addEventListener('input', (e) => syncDensity(parseInt(e.target.value)));

    // --- Desktop toggles ---
    if (els.themeBtnToggle) els.themeBtnToggle.addEventListener('click', cycleTheme);
    els.invertToggle.addEventListener('change', (e) => syncToggle('invert', e.target.checked));

    // --- Drawer toggles ---
    if (els.drawerInvertToggle) els.drawerInvertToggle.addEventListener('change', (e) => syncToggle('invert', e.target.checked));
    if (els.drawerMirrorToggle) els.drawerMirrorToggle.addEventListener('change', (e) => syncToggle('mirror', e.target.checked));
    if (els.drawerEnhanceToggle) els.drawerEnhanceToggle.addEventListener('change', (e) => syncToggle('enhance', e.target.checked));

    // --- Panel toggles (new) ---
    if (els.panelMirrorToggle) els.panelMirrorToggle.addEventListener('change', (e) => syncToggle('mirror', e.target.checked));
    if (els.panelEnhanceToggle) els.panelEnhanceToggle.addEventListener('change', (e) => syncToggle('enhance', e.target.checked));

    // --- Mobile toggle buttons ---
    if (els.mobileThemeBtn) els.mobileThemeBtn.addEventListener('click', cycleTheme);
    if (els.mobileInvertBtn) els.mobileInvertBtn.addEventListener('click', () => syncToggle('invert', !state.invert));

    // --- Theme radios (desktop panel) ---
    document.querySelectorAll('input[name="appTheme"]').forEach((radio) => {
      radio.addEventListener('change', (e) => {
        if (e.target.checked) syncTheme(e.target.value);
      });
    });

    // --- Theme radios (drawer) ---
    document.querySelectorAll('input[name="drawerAppTheme"]').forEach((radio) => {
      radio.addEventListener('change', (e) => {
        if (e.target.checked) syncTheme(e.target.value);
      });
    });

    // --- Ramp radios (desktop panel) ---
    document.querySelectorAll('input[name="charRamp"]').forEach((radio) => {
      radio.addEventListener('change', (e) => {
        if (e.target.checked) syncRamp(e.target.value);
      });
    });

    // --- Ramp radios (drawer) ---
    document.querySelectorAll('input[name="drawerCharRamp"]').forEach((radio) => {
      radio.addEventListener('change', (e) => {
        if (e.target.checked) syncRamp(e.target.value);
      });
    });

    // --- Video Filter radios (desktop panel) ---
    document.querySelectorAll('input[name="videoFilter"]').forEach((radio) => {
      radio.addEventListener('change', (e) => {
        if (e.target.checked) syncVideoFilter(e.target.value);
      });
    });

    // --- Video Filter radios (drawer) ---
    document.querySelectorAll('input[name="drawerVideoFilter"]').forEach((radio) => {
      radio.addEventListener('change', (e) => {
        if (e.target.checked) syncVideoFilter(e.target.value);
      });
    });

    // --- Download buttons ---
    els.btnPng.addEventListener('click', downloadPng);
    els.btnTxt.addEventListener('click', downloadTxt);
    els.mobileBtnPng.addEventListener('click', downloadPng);
    els.mobileBtnTxt.addEventListener('click', downloadTxt);

    // --- Mobile snap = download PNG ---
    if (els.mobileNavSnap) els.mobileNavSnap.addEventListener('click', downloadPng);

    // --- Mobile Live (Play/Pause) ---
    if (els.mobileNavLive) {
      els.mobileNavLive.addEventListener('click', () => syncToggle('paused', !state.paused));
    }

    // --- Mobile grid = cycle ramps ---
    els.mobileNavGrid.addEventListener('click', () => {
      const rampKeys = Object.keys(RAMPS);
      const idx = rampKeys.indexOf(state.ramp);
      const next = rampKeys[(idx + 1) % rampKeys.length];
      syncRamp(next);
    });

    // --- Settings overlay ---
    if (els.btnOpenSettings) els.btnOpenSettings.addEventListener('click', openSettings);
    if (els.btnMobileSettings) els.btnMobileSettings.addEventListener('click', openSettings);
    if (els.btnCloseSettings) els.btnCloseSettings.addEventListener('click', closeSettings);
    if (els.settingsBackdrop) els.settingsBackdrop.addEventListener('click', closeSettings);

    // --- Desktop Filters Anchor ---
    if (els.btnScrollToFilters) {
      els.btnScrollToFilters.addEventListener('click', () => {
        if (els.videoFiltersSection) {
          els.videoFiltersSection.scrollIntoView({ behavior: 'smooth' });
        }
      });
    }
  }

  function openSettings() {
    els.settingsOverlay.classList.add('open');
  }

  function closeSettings() {
    els.settingsOverlay.classList.remove('open');
  }

  // ────────────────────────────────────────────
  // 10. STATUS BAR CLOCK & TELEMETRY
  // ────────────────────────────────────────────
  function updateClock() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    els.statusClock.textContent =
      pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
  }

  function updateTelemetry() {
    // Memory (if available)
    if (performance.memory) {
      const mb = Math.round(performance.memory.usedJSHeapSize / 1048576);
      els.statusMem.textContent = 'MEM: ' + mb + 'MB';
    } else {
      els.statusMem.textContent = 'MEM: N/A';
    }
    let latencyDisplay = Math.round(state.lastComputeMs);
    if (latencyDisplay < 1) latencyDisplay = '<1';
    els.statusLatency.textContent = 'LATENCY: ' + latencyDisplay + 'ms';
  }

  // ────────────────────────────────────────────
  // 11. INIT
  // ────────────────────────────────────────────
  function init() {
    bindEvents();
    syncTheme(state.theme);

    // Clock update every second
    updateClock();
    setInterval(updateClock, 1000);

    // Telemetry update every 2 seconds
    updateTelemetry();
    setInterval(updateTelemetry, 2000);

    // Show splash placeholder ASCII animation
    animateSplashNoise();
  }

  // Subtle animation for the splash screen ASCII noise
  function animateSplashNoise() {
    const noiseEl = document.querySelector('.splash-noise pre');
    if (!noiseEl) return;

    const chars = ' .:-=+*#%@';
    const lines = 14;
    const width = 44;

    function generateNoise() {
      if (els.splash.style.display === 'none') return;

      let text = '';
      for (let y = 0; y < lines; y++) {
        for (let x = 0; x < width; x++) {
          // Create a face-like pattern with noise
          const cx = width / 2, cy = lines / 2;
          const dx = x - cx, dy = y - cy;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const maxR = Math.min(cx, cy);

          let brightness;
          if (dist < maxR * 0.85) {
            // Face area: brighter with noise
            brightness = 0.3 + Math.random() * 0.7;
          } else {
            // Background: darker
            brightness = Math.random() * 0.3;
          }

          const idx = Math.floor(brightness * (chars.length - 1));
          text += chars[idx];
        }
        text += '\n';
      }
      noiseEl.textContent = text;
      requestAnimationFrame(generateNoise);
    }

    generateNoise();
  }

  // Start
  init();

})();
