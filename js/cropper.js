/**
 * OJ — Orb Nexus JobNst v3.1
 * Zero-dependency Mobile & Desktop Canvas Photo Crop, Zoom, Pan, Rotate,
 * Aspect-Ratio Editor + Automatic OJ Orb Logo Watermark Stamping.
 */
window.OJ_CROP = {
  _logoImg: null,

  loadLogo() {
    if (this._logoImg && this._logoImg.complete) return Promise.resolve(this._logoImg);
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => { this._logoImg = img; resolve(img); };
      img.onerror = () => resolve(null);
      img.src = './icons/logo.svg?v=4';
    });
  },

  async stampWatermarkOnDataUrl(dataUrl, corner) {
    const logo = await this.loadLogo();
    if (!logo) return dataUrl;
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0);
        this.drawLogoMark(ctx, c.width, c.height, logo, corner || 'br');
        resolve(c.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  },

  drawLogoMark(ctx, w, h, logo, corner) {
    if (!logo) return;
    const size = Math.max(36, Math.round(Math.min(w, h) * 0.12));
    const pad = Math.round(size * 0.32);
    let x = w - size - pad;
    let y = h - size - pad;
    if (corner === 'bl') { x = pad; y = h - size - pad; }
    else if (corner === 'tr') { x = w - size - pad; y = pad; }
    else if (corner === 'tl') { x = pad; y = pad; }

    ctx.save();
    ctx.globalAlpha = 0.88;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = Math.max(6, Math.round(size * 0.18));
    ctx.shadowOffsetY = 2;
    ctx.drawImage(logo, x, y, size, size);
    ctx.restore();
  },

  open(file, onApply) {
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const logo = await this.loadLogo();
      const img = new Image();
      img.onload = () => this._launchModal(img, logo, file.name || 'product.jpg', onApply);
      img.onerror = () => OJ_APP.toast('Could not open image for editing.', 'error');
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  },

  _launchModal(img, logo, fileName, onApply) {
    let ratio = 0; // Default to Original aspect ratio so uploaded images aren't unexpectedly chopped!
    let zoom = 1;
    let rot = 0;
    let brightness = 100;
    let contrast = 100;
    let addWatermark = true;
    let wmCorner = 'br';
    let panX = 0, panY = 0;
    let dragging = false, lastX = 0, lastY = 0;

    const body = `
      <div class="text-center mb-2">
        <canvas id="oj-crop-canvas" width="420" height="420" style="max-width:100%;max-height:46vh;border-radius:12px;border:1px solid #2b2b2f;background:#000;touch-action:none;cursor:grab;"></canvas>
      </div>
      <div class="flex flex-wrap gap-1 mb-2" style="justify-content:center;" id="oj-crop-ratios">
        <button type="button" class="ig-tag-chip active" data-r="0">Original</button>
        <button type="button" class="ig-tag-chip" data-r="1">1:1</button>
        <button type="button" class="ig-tag-chip" data-r="0.8">4:5</button>
        <button type="button" class="ig-tag-chip" data-r="1.333">4:3</button>
        <button type="button" class="ig-tag-chip" data-r="1.777">16:9</button>
        <button type="button" class="btn btn-secondary btn-sm" id="oj-crop-rot">Rotate 90°</button>
      </div>
      <div class="form-grid form-grid-3 mb-1">
        <div class="form-group"><label class="form-label">Zoom</label><input type="range" id="oj-crop-zoom" min="1" max="3" step="0.05" value="1"></div>
        <div class="form-group"><label class="form-label">Brightness</label><input type="range" id="oj-crop-bri" min="60" max="150" step="2" value="100"></div>
        <div class="form-group"><label class="form-label">Contrast</label><input type="range" id="oj-crop-con" min="60" max="150" step="2" value="100"></div>
      </div>
      <div class="flex justify-between items-center flex-wrap gap-1" style="padding:0.6rem 0.85rem;background:#141416;border:1px solid #262626;border-radius:10px;">
        <label class="checkbox-label" style="color:#f5f5f5;font-weight:600;margin:0;">
          <input type="checkbox" id="oj-wm-toggle" checked> Add OJ Logo Watermark
        </label>
        <select class="form-control" id="oj-wm-corner" style="width:auto;padding:0.3rem 0.55rem;font-size:0.78rem;">
          <option value="br" selected>Bottom Right</option>
          <option value="bl">Bottom Left</option>
          <option value="tr">Top Right</option>
          <option value="tl">Top Left</option>
        </select>
      </div>`;

    const overlay = document.createElement('div');
    overlay.id = 'oj-crop-overlay';
    overlay.className = 'modal-overlay';
    overlay.style.zIndex = '260';
    overlay.innerHTML = `<div class="modal-box" role="dialog" aria-modal="true">
      <div class="modal-header"><h3>Crop, Edit & Watermark Photo</h3><button class="close-btn" type="button" id="oj-crop-close">×</button></div>
      <div class="modal-body">${body}</div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" id="oj-crop-cancel">Cancel</button>
        <button type="button" class="btn btn-primary" id="oj-crop-apply">Apply & Attach</button>
      </div>
    </div>`;
    document.body.appendChild(overlay);

    const canvas = document.getElementById('oj-crop-canvas');
    const getDims = (isExport) => {
      const r = ratio === 0 ? (rot % 180 === 0 ? img.width / img.height : img.height / img.width) : ratio;
      const base = isExport ? 1280 : 420;
      if (r >= 1) return { w: base, h: Math.max(120, Math.round(base / r)) };
      return { w: Math.max(120, Math.round(base * r)), h: base };
    };

    const renderCanvas = (isExport) => {
      const { w, h } = getDims(isExport);
      const target = isExport ? document.createElement('canvas') : canvas;
      target.width = w;
      target.height = h;
      const ctx = target.getContext('2d');
      ctx.save();
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, w, h);
      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
      const scaleFactor = isExport ? (w / Math.max(1, canvas.width)) : 1;
      ctx.translate(w / 2 + panX * scaleFactor, h / 2 + panY * scaleFactor);
      ctx.rotate((rot * Math.PI) / 180);
      const iw = rot % 180 === 0 ? img.width : img.height;
      const ih = rot % 180 === 0 ? img.height : img.width;
      const cover = Math.max(w / iw, h / ih) * zoom;
      ctx.drawImage(img, (-img.width * cover) / 2, (-img.height * cover) / 2, img.width * cover, img.height * cover);
      ctx.restore();
      if (addWatermark && logo) {
        this.drawLogoMark(ctx, w, h, logo, wmCorner);
      }
      return target;
    };

    renderCanvas(false);

    document.querySelectorAll('#oj-crop-ratios button[data-r]').forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll('#oj-crop-ratios button[data-r]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        ratio = parseFloat(btn.dataset.r);
        panX = 0; panY = 0;
        renderCanvas(false);
      };
    });
    document.getElementById('oj-crop-rot').onclick = () => { rot = (rot + 90) % 360; panX = 0; panY = 0; renderCanvas(false); };
    document.getElementById('oj-crop-zoom').oninput = (e) => { zoom = parseFloat(e.target.value); renderCanvas(false); };
    document.getElementById('oj-crop-bri').oninput = (e) => { brightness = parseInt(e.target.value, 10); renderCanvas(false); };
    document.getElementById('oj-crop-con').oninput = (e) => { contrast = parseInt(e.target.value, 10); renderCanvas(false); };
    document.getElementById('oj-wm-toggle').onchange = (e) => { addWatermark = e.target.checked; renderCanvas(false); };
    document.getElementById('oj-wm-corner').onchange = (e) => { wmCorner = e.target.value; renderCanvas(false); };

    const startDrag = (x, y) => { dragging = true; lastX = x; lastY = y; canvas.style.cursor = 'grabbing'; };
    const moveDrag = (x, y) => { if (!dragging) return; panX += x - lastX; panY += y - lastY; lastX = x; lastY = y; renderCanvas(false); };
    const endDrag = () => { dragging = false; canvas.style.cursor = 'grab'; };
    const onMouseMove = (e) => moveDrag(e.clientX, e.clientY);

    canvas.onmousedown = (e) => startDrag(e.clientX, e.clientY);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', endDrag);
    canvas.ontouchstart = (e) => { if (e.touches[0]) startDrag(e.touches[0].clientX, e.touches[0].clientY); };
    canvas.ontouchmove = (e) => { if (e.touches[0]) { e.preventDefault(); moveDrag(e.touches[0].clientX, e.touches[0].clientY); } };
    canvas.ontouchend = endDrag;

    const cleanup = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', endDrag);
      overlay.remove();
    };
    document.getElementById('oj-crop-close').onclick = cleanup;
    document.getElementById('oj-crop-cancel').onclick = cleanup;
    document.getElementById('oj-crop-apply').onclick = () => {
      const out = renderCanvas(true);
      const dataUrl = out.toDataURL('image/jpeg', 0.85);
      cleanup();
      onApply({ base64: dataUrl, name: fileName.replace(/\.[^.]+$/, '.jpg'), mime: 'image/jpeg' });
    };
  }
};
