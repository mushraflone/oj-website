/**
 * OJ — Orb Nexus JobNst
 * Zero-dependency SVG Chart Library (100% Free & Offline Ready)
 */
window.OJ_CHARTS = {
  renderBarChart(container, labels, series, opts) {
    if (!container) return;
    opts = opts || {};
    const width = Math.max(container.clientWidth || 560, 320);
    const height = opts.height || 230;
    const padL = 56, padR = 16, padT = 24, padB = 42;
    const chartW = width - padL - padR;
    const chartH = height - padT - padB;

    if (!labels || !labels.length) {
      container.innerHTML = '<div class="empty-state" style="padding:2rem 1rem;"><p class="mb-0">No recorded data yet. Charts populate automatically from saved records.</p></div>';
      return;
    }

    let maxVal = 0;
    series.forEach(s => s.values.forEach(v => { if (v > maxVal) maxVal = v; }));
    if (maxVal === 0) maxVal = 100;
    const niceMax = Math.ceil(maxVal * 1.15);

    const groupW = chartW / labels.length;
    const barW = Math.min(30, Math.max(8, (groupW - 14) / Math.max(1, series.length)));

    let svg = `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" role="img">`;
    // Grid lines
    for (let i = 0; i <= 4; i++) {
      const y = padT + (chartH * i) / 4;
      const val = Math.round(niceMax * (1 - i / 4));
      svg += `<line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="rgba(148,163,184,0.14)" stroke-dasharray="3,3"/>`;
      svg += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#94a3b8" font-size="10">${this.shortNum(val)}</text>`;
    }

    // Bars
    labels.forEach((lbl, li) => {
      const gx = padL + li * groupW + (groupW - barW * series.length) / 2;
      series.forEach((s, si) => {
        const v = Number(s.values[li]) || 0;
        const bh = (v / niceMax) * chartH;
        const x = gx + si * barW;
        const y = padT + chartH - bh;
        svg += `<rect x="${x}" y="${y}" width="${Math.max(4, barW - 2)}" height="${Math.max(1, bh)}" rx="3" fill="${s.color}">
          <title>${lbl} — ${s.name}: ₹${v.toLocaleString('en-IN')}</title>
        </rect>`;
      });
      const lx = padL + li * groupW + groupW / 2;
      const shortLbl = String(lbl).length > 10 ? String(lbl).slice(0, 9) + '…' : lbl;
      svg += `<text x="${lx}" y="${height - 16}" text-anchor="middle" fill="#94a3b8" font-size="10">${shortLbl}</text>`;
    });

    // Legend
    let lxPos = padL;
    series.forEach(s => {
      svg += `<rect x="${lxPos}" y="6" width="10" height="10" rx="2" fill="${s.color}"/>`;
      svg += `<text x="${lxPos + 14}" y="15" fill="#cbd5e1" font-size="11">${s.name}</text>`;
      lxPos += 14 + s.name.length * 6.5 + 18;
    });

    svg += '</svg>';
    container.innerHTML = svg;
  },

  renderHorizontalBars(container, items, color) {
    if (!container) return;
    if (!items || !items.length) {
      container.innerHTML = '<div class="empty-state" style="padding:2rem 1rem;"><p class="mb-0">No records yet.</p></div>';
      return;
    }
    const maxVal = Math.max(...items.map(i => Number(i.value) || 0), 1);
    const barColor = color || '#e5e5e5';
    container.innerHTML = items.map(it => {
      const pct = Math.max(2, Math.round(((Number(it.value) || 0) / maxVal) * 100));
      return `<div style="margin-bottom:0.75rem;">
        <div class="flex justify-between" style="font-size:0.8rem;margin-bottom:0.25rem;">
          <span>${this.esc(it.label)}</span>
          <strong style="color:${barColor};">₹${(Number(it.value) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</strong>
        </div>
        <div style="height:8px;background:rgba(148,163,184,0.14);border-radius:99px;overflow:hidden;">
          <div style="height:100%;width:${pct}%;background:${barColor};border-radius:99px;"></div>
        </div>
      </div>`;
    }).join('');
  },

  shortNum(n) {
    if (n >= 10000000) return (n / 10000000).toFixed(1) + 'Cr';
    if (n >= 100000) return (n / 100000).toFixed(1) + 'L';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
    return String(n);
  },

  esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
};
