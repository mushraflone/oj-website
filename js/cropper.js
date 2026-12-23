/**
 * OJ — Orb Nexus JobNst v3.0
 * Zero-dependency Mobile & Desktop Canvas Photo Crop, Zoom, Pan, Rotate & Aspect-Ratio Editor
 */
window.OJ_CROP = {
  open(file, onApply) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => this._launchModal(img, file.name || 'product.jpg', onApply);
      img.onerror = () => OJ_APP.toast('Could not open image for editing.', 'error');
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  },

  _launchModal(img, fileName, onApply) {
    let ratio = 1; // 1 = 1:1 Square, 0.8 = 4:5 Portrait, 1.333 = 4:3, 1.777 = 16:9, 0 = Free (original)
    let zoom = 1;
    let rot = 0; // degrees (0, 90, 180, 270)
    let brightness = 100;
    let contrast = 100;
    let panX = 0, panY = 0;
    let dragging = false, lastX = 0, lastY = 0;

    const body = `
      <div class="text-center mb-2">
        <canvas id="oj-crop-canvas" width="420" height="420" style="max-width:100%;border-radius:10px;border:1px solid #363636;background:#000;touch-action:none;cursor:grab;"></canvas>
      </div>
      <div class="flex flex-wrap gap-1 mb-2" style="justify-content:center;" id="oj-crop-ratios">
        <button type="button" class="ig-tag-chip active" data-r="1">1:1 Square</button>
        <button type="button" class="ig-tag-chip" data-r="0.8">4:5 Portrait</button>
        <button type="button" class="ig-tag-chip" data-r="1.333">4:3 Standard</button>
        <button type="button" class="ig-tag-chip" data-r="1.777">16:9 Wide</button>
        <button type="button" class="ig-tag-chip" data-r="0">Original</button>
        <button type="button" class="btn btn-secondary btn-sm" id="oj-crop-rot">↻ Rotate 90°</button>
      </div>
      <div class="form-grid form-grid-3">
        <div class="form-group"><label class="form-label">Zoom</label><input type="range" id="oj-crop-zoom" min="1" max="3" step="0.05" value="1"></div>
        <div class="form-group"><label class="form-label">Brightness</label><input type="range" id="oj-crop-bri" min="60" max="150" step="2" value="100"></div>
        <div class="form-group"><label class="form-label">Contrast</label><input type="range" id="oj-crop-con" min="60" max="150" step="2" value="100"></div>
      </div>
      <p class="text-dim text-center mb-0" style="font-size:0.74rem;">Drag photo to reposition · Pinch/slide Zoom to crop</p>`;

    const overlay = document.createElement('div');
    overlay.id = 'oj-crop-overlay';
    overlay.className = 'modal-overlay';
    overlay.style.zIndex = '260';
    overlay.innerHTML = `<div class="modal-box" role="dialog" aria-modal="true">
      <div class="modal-header"><h3>Crop & Edit Photo</h3><button class="close-btn" type="button" id="oj-crop-close">×</button></div>
      <div class="modal-body">${body}</div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" id="oj-crop-cancel">Cancel</button>
        <button type="button" class="btn btn-primary" id="oj-crop-apply">Apply & Attach</button>
      </div>
    </div>`;
    document.body.appendChild(overlay);
    const cleanup = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', endDrag);
      overlay.remove();
    };
    document.getElementById('oj-crop-close').onclick = cleanup;
    document.getElementById('oj-crop-cancel').onclick = cleanup;
    document.getElementById('oj-crop-apply').onclick = () => {
      const out = renderCanvas(true);
      const dataUrl = out.toDataURL('image/jpeg', 0.84);
      cleanup();
      onApply({ base64: dataUrl, name: fileName.replace(/\.[^.]+$/, '.jpg'), mime: 'image/jpeg' });
    };

    const canvas = document.getElementById('oj-crop-canvas');
    const getDims = (isExport) => {
      const r = ratio === 0 ? (rot % 180 === 0 ? img.width / img.height : img.height / img.width) : ratio;
      const base = isExport ? 1200 : 420;
      if (r >= 1) return { w: base, h: Math.round(base / r) };
      return { w: Math.round(base * r), h: base };
    };

    const renderCanvas = (isExport) => {
      const { w, h } = getDims(isExport);
      const target = isExport ? document.createElement('canvas') : canvas;
      target.width = w;
      target.height = h;
      const ctx = target.getContext('2d');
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

    // Mouse + touch pan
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
  }
};
