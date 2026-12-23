/**
 * OJ — Orb Nexus JobNst
 * Core Application Controller, Public Website Renderer, Auth, Modals, Tables, & CSV Export
 */
window.OJ_APP = {
  state: {
    view: 'home',         // home | about | departments | services | service-detail | gallery | contact | staff-login | founder-login | dashboard
    serviceSlug: '',
    deptFilter: '',
    activeModule: 'overview',
    publicData: null,
    workspace: null,
    carouselIdx: 0,
    carouselTimer: null
  },

  esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  },

  money(n) {
    const sym = (this.getSetting('currency_symbol') || '₹');
    return sym + (Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  },

  normalizeImgUrl(url) {
    const s = String(url || '').trim();
    if (!s) return '';
    // Auto-convert standard Google Drive share/view links into reliable embeddable image URLs
    const m1 = s.match(/drive\.google\.com\/file\/d\/([^/?#]+)/i);
    if (m1) return `https://drive.google.com/thumbnail?id=${m1[1]}&sz=w1600`;
    const m2 = s.match(/drive\.google\.com\/uc\?.*id=([^&#]+)/i);
    if (m2) return `https://drive.google.com/thumbnail?id=${m2[1]}&sz=w1600`;
    return s;
  },

  getContent(key, fallback) {
    const c = (this.state.publicData && this.state.publicData.content) || {};
    const val = (c[key] !== undefined && c[key] !== '') ? c[key] : (fallback || '');
    return key === 'logo_url' ? this.normalizeImgUrl(val) : val;
  },

  getSetting(key) {
    const list = (this.state.workspace && this.state.workspace.settings) || [];
    const found = list.find(s => s['Setting Key'] === key);
    return found ? found['Value'] : '';
  },

  waLink(message) {
    const num = String(this.getContent('whatsapp_number', '6005753920')).replace(/\D+/g, '');
    const phone = num.length === 10 ? '91' + num : num;
    const text = message || 'Hello OJ (Orb Nexus JobNst), I would like to enquire about your services.';
    return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  },

  setLoading(on) {
    let bar = document.getElementById('oj-loading-bar');
    if (on) {
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'oj-loading-bar';
        bar.className = 'loading-bar';
        document.body.appendChild(bar);
      }
    } else if (bar) {
      bar.remove();
    }
  },

  toast(msg, type) {
    let wrap = document.getElementById('oj-toast-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'oj-toast-wrap';
      wrap.className = 'toast-container';
      document.body.appendChild(wrap);
    }
    const el = document.createElement('div');
    el.className = 'toast toast-' + (type || 'info');
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => { el.remove(); }, 4200);
  },

  openModal(title, bodyHtml, buttons, sizeClass) {
    this.closeModal();
    const overlay = document.createElement('div');
    overlay.id = 'oj-modal';
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal-box ${sizeClass || ''}" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3>${this.esc(title)}</h3>
          <button class="close-btn" type="button" aria-label="Close" onclick="OJ_APP.closeModal()">×</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${buttons && buttons.length ? `<div class="modal-footer" id="oj-modal-footer"></div>` : ''}
      </div>`;
    overlay.addEventListener('click', (e) => { if (e.target === overlay) this.closeModal(); });
    document.body.appendChild(overlay);
    if (buttons && buttons.length) {
      const footer = document.getElementById('oj-modal-footer');
      buttons.forEach(b => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn ' + (b.className || 'btn-secondary');
        btn.textContent = b.label;
        btn.onclick = b.onClick;
        footer.appendChild(btn);
      });
    }
  },

  closeModal() {
    const m = document.getElementById('oj-modal');
    if (m) m.remove();
  },

  confirm(title, message, onYes) {
    this.openModal(title, `<p style="margin:0;color:var(--text-secondary);">${this.esc(message)}</p>`, [
      { label: 'Cancel', className: 'btn-secondary', onClick: () => this.closeModal() },
      { label: 'Confirm', className: 'btn-danger', onClick: () => { this.closeModal(); onYes(); } }
    ], 'modal-sm');
  },

  can(moduleKey, action) {
    const u = this.state.workspace && this.state.workspace.user;
    if (!u) return false;
    if (u.roleCode === 'FOUNDER') return true;
    return !!(u.permissions && u.permissions[moduleKey] && u.permissions[moduleKey][action || 'view']);
  },

  exportCSV(filename, headers, rows) {
    const escape = (v) => {
      const s = String(v === null || v === undefined ? '' : v);
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const csv = [headers.map(escape).join(',')].concat(rows.map(r => r.map(escape).join(','))).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    this.toast('Exported ' + filename, 'success');
  },

  readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Could not read file'));
      reader.readAsDataURL(file);
    });
  },

  /**
   * Compress mobile camera/gallery photos cleanly before upload (max 1400px JPEG ~150-250KB).
   * Makes phone uploads fast over 4G and conserves Google Drive storage.
   */
  compressImageFile(file, maxSide = 1400, quality = 0.82) {
    return new Promise((resolve, reject) => {
      if (!file || !String(file.type || '').startsWith('image/')) {
        return this.readFileAsBase64(file).then(b => resolve({ base64: b, name: file.name, mime: file.type })).catch(reject);
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read image'));
      reader.onload = (ev) => {
        const img = new Image();
        img.onerror = () => resolve({ base64: ev.target.result, name: file.name, mime: file.type || 'image/jpeg' });
        img.onload = () => {
          let w = img.width, h = img.height;
          if (w > maxSide || h > maxSide) {
            if (w >= h) { h = Math.round((h * maxSide) / w); w = maxSide; }
            else { w = Math.round((w * maxSide) / h); h = maxSide; }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve({ base64: dataUrl, name: file.name.replace(/\.[^.]+$/, '.jpg'), mime: 'image/jpeg' });
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  },

  async init() {
    window.OJ_PWA.init();
    window.addEventListener('hashchange', () => this.syncFromHash());

    // Render instantly (<50ms) from cached publicData or bundled defaults
    try {
      const cached = localStorage.getItem('oj_public_cache_v1');
      if (cached) this.state.publicData = JSON.parse(cached);
    } catch (e) {}
    if (!this.state.publicData) {
      this.state.publicData = {
        ok: true,
        hasFounder: true,
        content: {
          company_name: 'OJ',
          company_full_name: window.OJ_DATA.company.fullName,
          company_concept: window.OJ_DATA.company.concept,
          company_vision: window.OJ_DATA.company.vision,
          hero_headline: window.OJ_DATA.company.fullName,
          hero_subheadline: window.OJ_DATA.company.concept,
          whatsapp_number: window.OJ_DATA.company.whatsappNumber
        },
        images: [],
        departments: window.OJ_DATA.defaultDepartments,
        subdepartments: window.OJ_DATA.defaultSubdepartments,
        services: window.OJ_DATA.defaultSubdepartments.map((s, idx) => ({
          id: 'SVC-' + String(idx + 1).padStart(3, '0'),
          departmentId: s.departmentId,
          subdepartmentId: s.id,
          name: s.name,
          slug: s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
          description: s.description || '',
          imageUrl: '',
          catalogueLink: '',
          instagramLink: '',
          whatsappMessage: 'Hello OJ, I would like to enquire about ' + s.name + '.',
          isFeatured: s.isFeatured,
          sortOrder: s.isFeatured ? s.featuredOrder : idx + 10
        })),
        whatsappNumber: window.OJ_DATA.company.whatsappNumber
      };
    }
    this.syncFromHash();

    // Refresh live data in background without blocking initial paint
    this.loadPublicData(true).then(() => {
      if (this.state.view !== 'dashboard') this.render();
    });

    // Resume existing session if valid
    if (window.OJ_API.getToken()) {
      const ok = await this.refreshWorkspace(true);
      if (ok && location.hash.startsWith('#dashboard')) this.syncFromHash();
    }
  },

  async loadPublicData(silent) {
    if (!silent) this.setLoading(true);
    try {
      const res = await window.OJ_API.call('public.bootstrap', {});
      if (res && res.ok) {
        this.state.publicData = res;
        try { localStorage.setItem('oj_public_cache_v1', JSON.stringify(res)); } catch (e) {}
      }
    } catch (e) {
      if (!silent) this.toast('Failed to load site data: ' + e.message, 'error');
    } finally {
      if (!silent) this.setLoading(false);
    }
  },

  async refreshWorkspace(silent) {
    if (!silent) this.setLoading(true);
    try {
      const res = await window.OJ_API.call('workspace.load', {});
      if (res && res.ok) {
        this.state.workspace = res;
        if (window.OJ_STORE && typeof window.OJ_STORE.updateBadges === 'function') window.OJ_STORE.updateBadges();
        return true;
      }
      if (res && res.code === 'UNAUTHORIZED') {
        window.OJ_API.setToken('');
        this.state.workspace = null;
      }
      return false;
    } catch (e) {
      if (!silent) this.toast('Workspace error: ' + e.message, 'error');
      return false;
    } finally {
      if (!silent) this.setLoading(false);
    }
  },

  navigate(view, extra) {
    this.state.view = view;
    if (extra && extra.serviceSlug !== undefined) this.state.serviceSlug = extra.serviceSlug;
    if (extra && extra.module !== undefined) this.state.activeModule = extra.module;
    if (extra && extra.deptFilter !== undefined) this.state.deptFilter = extra.deptFilter;

    if (view === 'service-detail' && this.state.serviceSlug) {
      location.hash = '#service/' + this.state.serviceSlug;
    } else if (view === 'dashboard') {
      location.hash = '#dashboard/' + this.state.activeModule;
    } else {
      location.hash = '#' + view;
    }
    this.render();
    window.scrollTo({ top: 0, behavior: 'instant' });
  },

  syncFromHash() {
    const h = (location.hash || '#home').replace(/^#/, '');
    if (h.startsWith('dashboard')) {
      if (!this.state.workspace) {
        this.state.view = 'staff-login';
      } else if (this.state.workspace.user && this.state.workspace.user.roleCode === 'CUSTOMER') {
        if (window.OJ_STORE) window.OJ_STORE.state.route = 'home';
        this.state.view = 'store';
        location.hash = '#home';
      } else {
        this.state.view = 'dashboard';
        this.state.activeModule = h.split('/')[1] || 'overview';
      }
    } else if (['staff-login', 'founder-login', 'login'].includes(h)) {
      this.state.view = h === 'founder-login' ? 'founder-login' : 'staff-login';
    } else if (window.OJ_STORE && window.OJ_STORE.parseHashRoute(h)) {
      this.state.view = 'store';
    } else {
      if (window.OJ_STORE) window.OJ_STORE.state.route = 'home';
      this.state.view = 'store';
    }
    this.render();
  },

  render() {
    const root = document.getElementById('oj-root');
    if (!root) return;
    if (this.state.carouselTimer) { clearInterval(this.state.carouselTimer); this.state.carouselTimer = null; }

    if (this.state.view === 'dashboard' && this.state.workspace) {
      this.renderDashboardShell(root);
      return;
    }

    if (window.OJ_STORE && this.state.view === 'store') {
      window.OJ_STORE.renderShell(root);
      return;
    }

    const logoUrl = this.getContent('logo_url', '') || './icons/logo.svg';
    const mode = window.OJ_API.getMode();
    const bannerHtml = mode === 'local'
      ? `<div class="mode-banner">Local Preview Mode — All modules are live in browser storage with zero fake data. Connect your Google Apps Script Web App URL in Founder Settings to sync live Google Sheets & Drive.</div>`
      : '';

    let mainHtml = '';
    switch (this.state.view) {
      case 'home': mainHtml = this.renderHome(); break;
      case 'about': mainHtml = this.renderAbout(); break;
      case 'departments': mainHtml = this.renderDepartments(); break;
      case 'services': mainHtml = this.renderServices(); break;
      case 'service-detail': mainHtml = this.renderServiceDetail(this.state.serviceSlug); break;
      case 'gallery': mainHtml = this.renderGallery(); break;
      case 'contact': mainHtml = this.renderContact(); break;
      case 'staff-login': mainHtml = this.renderLogin('staff'); break;
      case 'founder-login': mainHtml = this.renderLogin('founder'); break;
      default: mainHtml = this.renderHome();
    }

    if (this.state.view === 'staff-login' || this.state.view === 'founder-login') {
      root.innerHTML = `
        ${bannerHtml}
        <div class="auth-wrapper" style="flex-direction:column;gap:1.1rem;">
          <div class="brand" onclick="OJ_APP.navigate('home')">
            <img class="brand-logo" style="width:46px;height:46px;" src="./icons/logo.svg?v=4" alt="OJ">
            <div class="brand-text">
              <strong style="font-size:1.35rem;">OJ</strong>
              <span>Orb Nexus JobNst</span>
            </div>
          </div>
          ${this.renderLogin(this.state.view === 'founder-login' ? 'founder' : 'staff')}
        </div>`;
      return;
    }

    root.innerHTML = `
      ${bannerHtml}
      <main>${mainHtml}</main>
    `;

    if (this.state.view === 'home') this.startCarousel();
    window.OJ_PWA.updateButtons();
  },

  renderHome() {
    const pd = this.state.publicData || { departments: [], subdepartments: [], services: [], images: [] };
    const heroImages = (pd.images || []).filter(i => i['Category'] === 'homepage');
    const featured = (pd.subdepartments || []).filter(s => s.isFeatured).sort((a, b) => a.featuredOrder - b.featuredOrder);
    const otherSubs = (pd.subdepartments || []).filter(s => !s.isFeatured);
    const gallery = (pd.images || []).filter(i => i['Category'] === 'gallery').slice(0, 6);

    const slides = heroImages.length ? heroImages.map(i => ({
      title: i['Title'] || 'Orb Nexus JobNst',
      subtitle: i['Alt Text'] || this.getContent('company_concept'),
      bg: i['Image URL']
    })) : [
      { title: 'Khandar Utsav Hub', subtitle: 'NST Department · Jammu & Kashmir', bg: '' },
      { title: 'OJ Home', subtitle: 'Global business identity. Same name worldwide.', bg: '' },
      { title: 'OJ Print Studio', subtitle: 'Art & Visual Production · Digital & commercial printing.', bg: '' }
    ];

    return `
      <section class="hero">
        <div class="container hero-grid">
          <div>
            <span class="badge badge-gold">● Official Business Network</span>
            <h1 class="hero-title">${this.esc(this.getContent('hero_headline', 'Orb Nexus JobNst'))} <span class="accent">(OJ)</span></h1>
            <p class="hero-concept">${this.esc(this.getContent('hero_subheadline', window.OJ_DATA.company.concept))}</p>
            <div class="hero-vision">“${this.esc(this.getContent('company_vision', window.OJ_DATA.company.vision))}”</div>
            <div class="hero-actions">
              <button class="btn btn-primary btn-lg" data-pwa-install onclick="OJ_PWA.triggerInstall()">📲 Download OJ App</button>
              <a class="btn btn-emerald btn-lg" href="${this.waLink()}" target="_blank" rel="noopener">💬 WhatsApp Enquiry</a>
              <button class="btn btn-secondary btn-lg" onclick="OJ_APP.navigate('departments')">Explore Departments</button>
            </div>
          </div>
          <div class="hero-carousel" id="oj-hero-carousel">
            ${slides.map((s, idx) => `
              <div class="carousel-slide ${idx === 0 ? 'active' : ''}" style="${s.bg ? `background-image:url('${this.esc(s.bg)}');` : ''}">
                <div class="carousel-slide-overlay"></div>
                <div class="carousel-slide-content">
                  <span class="badge badge-emerald mb-1">Featured</span>
                  <h3 style="margin:0.2rem 0;font-size:1.35rem;">${this.esc(s.title)}</h3>
                  <p class="text-muted mb-0" style="font-size:0.88rem;">${this.esc(s.subtitle)}</p>
                </div>
              </div>`).join('')}
            <div class="carousel-dots">
              ${slides.map((_, idx) => `<button class="carousel-dot ${idx === 0 ? 'active' : ''}" onclick="OJ_APP.setCarouselSlide(${idx})" aria-label="Slide ${idx + 1}"></button>`).join('')}
            </div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-header">
            <div>
              <span class="badge badge-gold">Top Featured Businesses</span>
              <h2>Flagship OJ Ventures</h2>
            </div>
            <button class="btn btn-ghost btn-sm" onclick="OJ_APP.navigate('services')">View All Services →</button>
          </div>
          <div class="grid grid-3">
            ${featured.map(f => {
              const svc = (pd.services || []).find(sv => sv.subdepartmentId === f.id);
              const slug = svc ? svc.slug : '';
              return `<div class="card card-featured card-interactive" onclick="${slug ? `OJ_APP.navigate('service-detail',{serviceSlug:'${this.esc(slug)}'})` : `OJ_APP.navigate('departments')`}">
                ${f.imageUrl ? `<img class="card-img" src="${this.esc(f.imageUrl)}" alt="${this.esc(f.name)}">`
                  : `<div class="card-img-placeholder"><span style="font-size:1.6rem;color:var(--gold);">◆</span><span>${this.esc(f.name)}</span></div>`}
                <div class="flex justify-between items-center mb-1">
                  <span class="badge badge-gold">Featured #${f.featuredOrder}</span>
                  ${f.area ? `<span class="badge">${this.esc(f.area)}</span>` : ''}
                </div>
                <h3 style="margin:0.3rem 0;">${this.esc(f.name)}</h3>
                <p class="text-muted" style="font-size:0.86rem;margin-bottom:0.85rem;">${this.esc(f.description || f.departmentName)}</p>
                <span class="text-gold" style="font-size:0.83rem;font-weight:600;">Open Service Page →</span>
              </div>`;
            }).join('')}
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-header">
            <div>
              <span class="badge badge-emerald">All Divisions</span>
              <h2>OJ Departments (${pd.departments.length})</h2>
            </div>
            <button class="btn btn-ghost btn-sm" onclick="OJ_APP.navigate('departments')">Full Structure →</button>
          </div>
          <div class="grid grid-4">
            ${pd.departments.map(d => `
              <div class="card card-interactive" onclick="OJ_APP.navigate('departments',{deptFilter:'${this.esc(d.id)}'})">
                <span class="badge mb-1">${this.esc(d.group)}</span>
                <h4 style="margin:0.35rem 0 0.4rem;">${this.esc(d.name)}</h4>
                <p class="text-muted mb-0" style="font-size:0.8rem;">${this.esc(d.description ? d.description.slice(0, 95) + (d.description.length > 95 ? '…' : '') : 'Configurable department heading — editable in Founder Dashboard.')}</p>
              </div>`).join('')}
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-header">
            <div>
              <span class="badge badge-blue">Subdepartments & Units</span>
              <h2>Connected Business Units (${otherSubs.length})</h2>
            </div>
          </div>
          <div class="grid grid-3">
            ${otherSubs.map(s => {
              const svc = (pd.services || []).find(sv => sv.subdepartmentId === s.id);
              return `<div class="card card-interactive" onclick="${svc ? `OJ_APP.navigate('service-detail',{serviceSlug:'${this.esc(svc.slug)}'})` : `OJ_APP.navigate('departments')`}">
                <span class="badge mb-1">${this.esc(s.departmentName)}</span>
                <h4 style="margin:0.3rem 0;">${this.esc(s.name)}</h4>
                <p class="text-muted mb-0" style="font-size:0.82rem;">${this.esc((s.description || '').slice(0, 120))}${(s.description || '').length > 120 ? '…' : ''}</p>
              </div>`;
            }).join('')}
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-header">
            <div>
              <span class="badge badge-gold">Roadmap</span>
              <h2>OJ Expansion Strategy</h2>
            </div>
          </div>
          <div class="phase-grid">
            ${window.OJ_DATA.phases.map(ph => `
              <div class="phase-card">
                <span class="badge badge-gold">${this.esc(ph.code)}</span>
                <h4>${this.esc(ph.title)}</h4>
                <ul>${ph.items.map(it => `<li>${this.esc(it)}</li>`).join('')}</ul>
              </div>`).join('')}
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-header">
            <div>
              <span class="badge">Gallery</span>
              <h2>Media & Visual Highlights</h2>
            </div>
            <button class="btn btn-ghost btn-sm" onclick="OJ_APP.navigate('gallery')">Open Gallery →</button>
          </div>
          ${gallery.length ? `<div class="grid grid-3">${gallery.map(img => `
            <div class="card" style="padding:0.65rem;">
              <img class="card-img" style="margin-bottom:0.5rem;" src="${this.esc(img['Image URL'])}" alt="${this.esc(img['Alt Text'])}">
              <strong style="font-size:0.85rem;">${this.esc(img['Title'])}</strong>
            </div>`).join('')}</div>`
            : `<div class="card empty-state"><div class="empty-icon">🖼️</div><h4>Gallery Images Managed via Google Drive</h4><p>Upload homepage, department, service, or gallery images from the Founder Dashboard → Website Management.</p></div>`}
        </div>
      </section>`;
  },

  startCarousel() {
    const el = document.getElementById('oj-hero-carousel');
    if (!el) return;
    const slides = el.querySelectorAll('.carousel-slide');
    if (slides.length <= 1) return;
    this.state.carouselIdx = 0;
    this.state.carouselTimer = setInterval(() => {
      this.setCarouselSlide((this.state.carouselIdx + 1) % slides.length);
    }, 4500);
  },

  setCarouselSlide(idx) {
    this.state.carouselIdx = idx;
    const el = document.getElementById('oj-hero-carousel');
    if (!el) return;
    el.querySelectorAll('.carousel-slide').forEach((s, i) => s.classList.toggle('active', i === idx));
    el.querySelectorAll('.carousel-dot').forEach((d, i) => d.classList.toggle('active', i === idx));
  },

  renderAbout() {
    return `
      <section class="section" style="border-top:none;">
        <div class="container">
          <span class="badge badge-gold">About Us</span>
          <h1 style="font-size:2.3rem;margin:0.5rem 0;">${this.esc(this.getContent('company_full_name', 'Orb Nexus JobNst'))} (OJ)</h1>
          <p class="hero-concept">${this.esc(this.getContent('about_overview'))}</p>
          <div class="grid grid-2 mt-3">
            <div class="card">
              <h3 class="mt-0 text-gold">Company Concept</h3>
              <p class="text-muted mb-0">${this.esc(this.getContent('company_concept'))}</p>
            </div>
            <div class="card">
              <h3 class="mt-0 text-emerald">Company Vision</h3>
              <p class="text-muted mb-0">“${this.esc(this.getContent('company_vision'))}”</p>
            </div>
          </div>

          <h2 class="mt-3">Organisational Hierarchy</h2>
          <div class="hier-list">
            ${window.OJ_DATA.hierarchy.map(h => `
              <div class="hier-item" style="margin-left:${Math.min(h.level * 12, 72)}px;">
                <strong>${this.esc(h.name)}</strong>
                <span class="badge">${this.esc(h.scope)}</span>
              </div>`).join('')}
          </div>

          <div class="card mt-3">
            <h3 class="mt-0">Organisational Working Structure</h3>
            <ul style="color:var(--text-secondary);padding-left:1.25rem;margin-bottom:0;">
              ${window.OJ_DATA.company.workingStructure.map(w => `<li style="margin-bottom:0.35rem;">${this.esc(w)}</li>`).join('')}
            </ul>
          </div>

          <h2 class="mt-3">Expansion Strategy</h2>
          <div class="phase-grid">
            ${window.OJ_DATA.phases.map(ph => `
              <div class="phase-card">
                <span class="badge badge-gold">${this.esc(ph.code)}</span>
                <h4>${this.esc(ph.title)}</h4>
                <ul>${ph.items.map(it => `<li>${this.esc(it)}</li>`).join('')}</ul>
              </div>`).join('')}
          </div>
        </div>
      </section>`;
  },

  renderDepartments() {
    const pd = this.state.publicData || { departments: [], subdepartments: [], services: [] };
    const filter = this.state.deptFilter || '';
    const groups = ['Central Administrative', 'Business Operations', 'Other Departments'];
    const wearCats = this.getContent('wear_categories', 'Shoes,Socks,Clothing,Other apparel and related products').split(',').map(s => s.trim()).filter(Boolean);

    const visibleDepts = filter ? pd.departments.filter(d => d.id === filter) : pd.departments;
    return `
      <section class="section" style="border-top:none;">
        <div class="container">
          <div class="flex justify-between items-center flex-wrap gap-2 mb-3">
            <div>
              <span class="badge badge-gold">Organisation</span>
              <h1 style="margin:0.35rem 0 0;">OJ Departments & Subdepartments</h1>
            </div>
            ${filter ? `<button class="btn btn-secondary btn-sm" onclick="OJ_APP.navigate('departments',{deptFilter:''})">Show All Departments</button>` : ''}
          </div>
          ${groups.map(grp => {
            const list = visibleDepts.filter(d => d.group === grp);
            if (!list.length) return '';
            return `<h2 class="mt-3 mb-2 text-gold" style="font-size:1.25rem;">${this.esc(grp)}</h2>
              <div class="grid grid-2">
                ${list.map(d => {
                  const subs = pd.subdepartments.filter(s => s.departmentId === d.id);
                  return `<div class="card">
                    <h3 class="mt-0 mb-1">${this.esc(d.name)}</h3>
                    ${d.description ? `<p class="text-muted" style="font-size:0.86rem;">${this.esc(d.description)}</p>` : `<p class="text-dim" style="font-size:0.82rem;font-style:italic;">Department structure is editable by the Founder.</p>`}
                    ${d.hodResponsibilities ? `<div class="notice mt-2 mb-2"><strong>HOD Responsibilities:</strong><br>${this.esc(d.hodResponsibilities).replace(/\n/g, '<br>')}</div>` : ''}
                    ${d.id === 'DEPT-WEAR' ? `<div class="mb-2"><strong style="font-size:0.8rem;">Initial Categories:</strong> <div class="flex flex-wrap gap-1 mt-1">${wearCats.map(c => `<span class="badge badge-gold">${this.esc(c)}</span>`).join('')}</div></div>` : ''}
                    ${subs.length ? `<div class="mt-2"><strong style="font-size:0.8rem;color:var(--text-secondary);">Subdepartments (${subs.length}):</strong>
                      <div class="flex flex-wrap gap-1 mt-1">
                        ${subs.map(s => {
                          const svc = pd.services.find(sv => sv.subdepartmentId === s.id);
                          return `<button class="badge ${s.isFeatured ? 'badge-gold' : 'badge-emerald'}" style="cursor:pointer;" onclick="${svc ? `OJ_APP.navigate('service-detail',{serviceSlug:'${this.esc(svc.slug)}'})` : ''}">${this.esc(s.name)}</button>`;
                        }).join('')}
                      </div></div>` : ''}
                  </div>`;
                }).join('')}
              </div>`;
          }).join('')}
        </div>
      </section>`;
  },

  renderServices() {
    const pd = this.state.publicData || { services: [], departments: [] };
    return `
      <section class="section" style="border-top:none;">
        <div class="container">
          <span class="badge badge-emerald">Services</span>
          <h1 style="margin:0.35rem 0 0.5rem;">OJ Services Directory</h1>
          <p class="text-muted mb-3">Open any service to view details, images, catalogue link, Instagram reels link, and WhatsApp enquiry.</p>
          <div class="grid grid-3">
            ${pd.services.map(s => `
              <div class="card ${s.isFeatured ? 'card-featured' : ''} card-interactive" onclick="OJ_APP.navigate('service-detail',{serviceSlug:'${this.esc(s.slug)}'})">
                ${s.imageUrl ? `<img class="card-img" src="${this.esc(s.imageUrl)}" alt="${this.esc(s.name)}">`
                  : `<div class="card-img-placeholder"><span style="font-size:1.4rem;color:var(--emerald);">●</span><span>${this.esc(s.name)}</span></div>`}
                <h3 style="margin:0.2rem 0;">${this.esc(s.name)}</h3>
                <p class="text-muted" style="font-size:0.84rem;">${this.esc((s.description || '').slice(0, 120))}${(s.description || '').length > 120 ? '…' : ''}</p>
                <span class="text-gold" style="font-size:0.82rem;font-weight:600;">View Service Details →</span>
              </div>`).join('')}
          </div>
        </div>
      </section>`;
  },

  renderServiceDetail(slug) {
    const pd = this.state.publicData || { services: [], departments: [] };
    const svc = pd.services.find(s => s.slug === slug) || pd.services[0];
    if (!svc) return `<div class="container section"><p>Service not found.</p></div>`;
    const dept = pd.departments.find(d => d.id === svc.departmentId);
    const catLink = svc.catalogueLink || this.getContent('catalogue_main', '');
    const igLink = svc.instagramLink || this.getContent('instagram_main', '');

    return `
      <section class="section" style="border-top:none;">
        <div class="container">
          <button class="btn btn-ghost btn-sm mb-2" onclick="OJ_APP.navigate('services')">← Back to Services</button>
          <div class="service-hero">
            <div>
              ${dept ? `<span class="badge badge-gold mb-1">${this.esc(dept.name)}</span>` : ''}
              <h1 style="margin:0.4rem 0 0.75rem;">${this.esc(svc.name)}</h1>
              <p class="text-muted" style="font-size:0.98rem;">${this.esc(svc.description || 'Details can be updated anytime from the Founder Dashboard.')}</p>
              <div class="flex flex-wrap gap-1 mt-3">
                <a class="btn btn-emerald" href="${this.waLink(svc.whatsappMessage || ('Hello OJ, I would like to enquire about ' + svc.name + '.'))}" target="_blank" rel="noopener">💬 WhatsApp Enquiry</a>
                ${igLink ? `<a class="btn btn-secondary" href="${this.esc(igLink)}" target="_blank" rel="noopener">📸 Instagram Reels</a>` : `<button class="btn btn-ghost" onclick="OJ_APP.toast('Instagram reels link can be added in Founder Dashboard → Website Management.', 'info')">📸 Instagram Link Pending</button>`}
              </div>
            </div>
            <div>
              ${svc.imageUrl ? `<img src="${this.esc(svc.imageUrl)}" alt="${this.esc(svc.name)}" style="border-radius:14px;width:100%;max-height:360px;object-fit:cover;border:1px solid var(--border-strong);">`
                : `<div class="card-img-placeholder" style="height:260px;"><span style="font-size:2.4rem;color:var(--gold);">◆</span><strong>${this.esc(svc.name)}</strong><span>Images managed via Google Drive</span></div>`}
            </div>
          </div>

          <div class="card mt-3 flex justify-between items-center flex-wrap gap-2">
            <div>
              <h3 class="mt-0 mb-0">Product / Service Catalogue</h3>
              <p class="text-muted mb-0" style="font-size:0.84rem;">Access the latest official catalogue for ${this.esc(svc.name)}.</p>
            </div>
            ${catLink ? `<a class="btn btn-primary" href="${this.esc(catLink)}" target="_blank" rel="noopener">📄 Open Catalogue</a>`
              : `<button class="btn btn-secondary" onclick="OJ_APP.toast('Catalogue link can be configured in Founder Dashboard → Website Management.', 'info')">📄 Catalogue Link Not Set Yet</button>`}
          </div>
        </div>
      </section>`;
  },

  renderGallery() {
    const imgs = (this.state.publicData && this.state.publicData.images) || [];
    return `
      <section class="section" style="border-top:none;">
        <div class="container">
          <span class="badge badge-gold">Gallery</span>
          <h1 style="margin:0.35rem 0 1.25rem;">OJ Visual Gallery</h1>
          ${imgs.length ? `<div class="grid grid-3">${imgs.map(img => `
            <div class="card" style="padding:0.75rem;">
              <img class="card-img" style="height:210px;" src="${this.esc(img['Image URL'])}" alt="${this.esc(img['Alt Text'])}">
              <div class="flex justify-between items-center">
                <strong>${this.esc(img['Title'])}</strong>
                <span class="badge">${this.esc(img['Category'])}</span>
              </div>
            </div>`).join('')}</div>`
            : `<div class="card empty-state"><div class="empty-icon">🖼️</div><h4>No images uploaded yet</h4><p>The Founder can upload Logo, Homepage, Department, Service, and Gallery images directly into Google Drive via Website Management.</p></div>`}
        </div>
      </section>`;
  },

  renderContact() {
    const email = this.getContent('contact_email', '');
    const addr = this.getContent('contact_address', '');
    const wa = this.getContent('whatsapp_number', '6005753920');
    return `
      <section class="section" style="border-top:none;">
        <div class="container">
          <span class="badge badge-emerald">Contact Us</span>
          <h1 style="margin:0.35rem 0 1.2rem;">Connect with OJ</h1>
          <div class="grid grid-2">
            <div class="card">
              <h3 class="mt-0">Direct Enquiry</h3>
              <p class="text-muted">WhatsApp: <strong class="text-gold">${this.esc(wa)}</strong></p>
              ${email ? `<p class="text-muted">Email: <strong>${this.esc(email)}</strong></p>` : ''}
              ${addr ? `<p class="text-muted">Address: ${this.esc(addr)}</p>` : `<p class="text-dim" style="font-size:0.84rem;">Office address & email can be configured anytime in Founder Dashboard → Website Management.</p>`}
              <a class="btn btn-emerald mt-2" href="${this.waLink()}" target="_blank" rel="noopener">💬 Start WhatsApp Chat</a>
            </div>
            <div class="card">
              <h3 class="mt-0">Quick WhatsApp Enquiry Form</h3>
              <form onsubmit="event.preventDefault(); const msg='Hello OJ, Name: '+this.qname.value+' | Topic: '+this.qtopic.value+' | Message: '+this.qmsg.value; window.open(OJ_APP.waLink(msg),'_blank');">
                <div class="form-group"><label class="form-label">Your Name</label><input class="form-control" name="qname" required></div>
                <div class="form-group"><label class="form-label">Department / Service</label><input class="form-control" name="qtopic" placeholder="e.g., OJ Home, OJ Print Studio" required></div>
                <div class="form-group"><label class="form-label">Message</label><textarea class="form-control" name="qmsg" required></textarea></div>
                <button class="btn btn-primary" type="submit">Send via WhatsApp →</button>
              </form>
            </div>
          </div>
        </div>
      </section>`;
  },

  renderFooter(logoUrl) {
    return `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-grid">
            <div>
              <div class="brand mb-1">
                <img class="brand-logo" src="${this.esc(logoUrl)}" alt="OJ Logo" onerror="this.src='./icons/logo.svg'">
                <div class="brand-text">
                  <strong>OJ</strong>
                  <span>Orb Nexus JobNst</span>
                </div>
              </div>
              <p class="text-muted" style="font-size:0.83rem;max-width:34ch;">${this.esc(this.getContent('company_concept'))}</p>
            </div>
            <div>
              <h4 class="mt-0 mb-1">Navigation</h4>
              <div style="display:flex;flex-direction:column;gap:0.35rem;font-size:0.84rem;">
                <a href="#home" onclick="OJ_APP.navigate('home')">Home</a>
                <a href="#about" onclick="OJ_APP.navigate('about')">About Us</a>
                <a href="#departments" onclick="OJ_APP.navigate('departments')">Departments</a>
                <a href="#services" onclick="OJ_APP.navigate('services')">Services</a>
              </div>
            </div>
            <div>
              <h4 class="mt-0 mb-1">Portals</h4>
              <div style="display:flex;flex-direction:column;gap:0.35rem;font-size:0.84rem;">
                <a href="#staff-login" onclick="OJ_APP.navigate('staff-login')">Staff Login</a>
                <a href="#founder-login" onclick="OJ_APP.navigate('founder-login')">Founder Login</a>
                <a href="javascript:void(0)" onclick="OJ_PWA.triggerInstall()">Download OJ App (PWA)</a>
              </div>
            </div>
            <div>
              <h4 class="mt-0 mb-1">Contact</h4>
              <p class="text-muted" style="font-size:0.84rem;margin:0 0 0.6rem;">WhatsApp: ${this.esc(this.getContent('whatsapp_number', '6005753920'))}</p>
              <a class="btn btn-emerald btn-sm" href="${this.waLink()}" target="_blank" rel="noopener">Chat on WhatsApp</a>
            </div>
          </div>
          <div class="footer-bottom">
            <span>© ${new Date().getFullYear()} OJ — Orb Nexus JobNst. Built on free-tier technology.</span>
            <span>WhatsApp Enquiry: ${this.esc(this.getContent('whatsapp_number', '6005753920'))}</span>
          </div>
        </div>
      </footer>`;
  },

  renderLogin(portal) {
    const isFounder = portal === 'founder';
    const hasFounder = !!(this.state.publicData && this.state.publicData.hasFounder);

    const isSetup = !!(portal === 'founder' && !hasFounder);
    if (isSetup) {
      return `
        <div class="auth-wrapper">
          <div class="auth-card">
            <span class="badge badge-gold mb-1">One-Time Security Setup</span>
            <h2 class="mt-0 mb-1">Create Founder Account</h2>
            <p class="text-muted" style="font-size:0.85rem;">No default password is hardcoded in source code. Set up the primary Founder administrator account to lock down the OJ system.</p>
            <form id="oj-setup-form" onsubmit="OJ_APP.handleSetupFounder(event)">
              <div class="form-group"><label class="form-label">Founder Full Name</label><input class="form-control" name="fullName" required placeholder="Enter full name"></div>
              <div class="form-group"><label class="form-label">Username</label><input class="form-control" name="username" required minlength="3" placeholder="e.g., founder"></div>
              <div class="form-group"><label class="form-label">Mobile Number</label><input class="form-control" name="mobile" placeholder="Optional"></div>
              <div class="form-group"><label class="form-label">Email</label><input class="form-control" type="email" name="email" placeholder="Optional"></div>
              <div class="form-group"><label class="form-label">Password (min 8 chars)</label><input class="form-control" type="password" name="password" required minlength="8"></div>
              <button class="btn btn-primary w-full mt-1" type="submit">Initialize Founder Access</button>
            </form>
            <div class="text-center mt-2"><button class="btn btn-ghost btn-sm" onclick="OJ_APP.navigate('home')">← Back to Public Website</button></div>
          </div>
        </div>`;
    }

    return `
      <div class="auth-wrapper">
        <div class="auth-card">
          <h2 class="mt-0 mb-1">Sign In to OJ</h2>
          <p class="text-muted" style="font-size:0.85rem;">Enter your username and password — your account type (Founder, HOD, Manager, or Staff) is detected automatically.</p>
          <form onsubmit="OJ_APP.handleLogin(event, 'auto')">
            <div class="form-group"><label class="form-label">Username</label><input class="form-control" name="username" required autocomplete="username"></div>
            <div class="form-group"><label class="form-label">Password</label><input class="form-control" type="password" name="password" required autocomplete="current-password"></div>
            <button class="btn btn-primary w-full mt-1" type="submit">Sign In</button>
          </form>
          ${!hasFounder ? `<div class="notice mt-2">First-time setup? <a href="javascript:void(0)" onclick="OJ_APP.navigate('founder-login')" style="color:#7dd3fc;font-weight:600;">Initialize Founder Account →</a></div>` : ''}
          <div class="flex justify-between mt-2">
            <button class="btn btn-ghost btn-sm" onclick="OJ_APP.navigate('home')">← Back to OJ</button>
          </div>
        </div>
      </div>`;
  },

  async handleSetupFounder(e) {
    e.preventDefault();
    const f = e.target;
    this.setLoading(true);
    try {
      const res = await window.OJ_API.call('auth.setupFounder', {
        fullName: f.fullName.value,
        username: f.username.value,
        mobile: f.mobile.value,
        email: f.email.value,
        password: f.password.value
      });
      if (!res.ok) return this.toast(res.error || 'Setup failed', 'error');
      window.OJ_API.setToken(res.token);
      if (this.state.publicData) this.state.publicData.hasFounder = true;
      await this.refreshWorkspace();
      this.toast('Founder account created securely!', 'success');
      this.navigate('dashboard', { module: 'overview' });
    } catch (err) {
      this.toast(err.message, 'error');
    } finally {
      this.setLoading(false);
    }
  },

  async handleLogin(e, portal) {
    e.preventDefault();
    const f = e.target;
    this.setLoading(true);
    try {
      const res = await window.OJ_API.call('auth.login', {
        username: f.username.value,
        password: f.password.value,
        portal
      });
      if (!res.ok) return this.toast(res.error || 'Invalid credentials', 'error');
      window.OJ_API.setToken(res.token);
      if (res.user && res.user.roleCode === 'CUSTOMER') {
        this.state.workspace = { ok: true, user: res.user, notifications: [], messages: [] };
        this.toast('Welcome, ' + (res.user.fullName || res.user.username) + '!', 'success');
        this.state.view = 'store';
        if (window.OJ_STORE) {
          window.OJ_STORE.go('home');
          this.render();
          this.refreshWorkspace(true);
        } else {
          this.navigate('home');
        }
        return;
      }
      await this.refreshWorkspace();
      this.toast('Welcome, ' + (res.user.fullName || res.user.username) + '!', 'success');
      this.navigate('dashboard', { module: 'overview' });
    } catch (err) {
      this.toast(err.message, 'error');
    } finally {
      this.setLoading(false);
    }
  },

  async logout() {
    this.setLoading(true);
    try { await window.OJ_API.call('auth.logout', {}); } catch (e) {}
    window.OJ_API.setToken('');
    this.state.workspace = null;
    this.setLoading(false);
    this.toast('Signed out securely.', 'info');
    this.navigate('home');
  },

  renderDashboardShell(root) {
    const ws = this.state.workspace;
    const u = ws.user;
    const isFounder = u.roleCode === 'FOUNDER';
    const modules = (ws.modules || []).filter(m => String(m['Is Active']) !== 'FALSE' && (isFounder || this.can(m['Module Key'], 'view')));

    // Fallback if activeModule is not permitted
    if (!modules.some(m => m['Module Key'] === this.state.activeModule) && modules.length) {
      this.state.activeModule = modules[0]['Module Key'];
    }

    const groups = {};
    modules.forEach(m => {
      const g = m['Group'] || 'Modules';
      if (!groups[g]) groups[g] = [];
      groups[g].push(m);
    });

    const activeModObj = modules.find(m => m['Module Key'] === this.state.activeModule);
    const mode = window.OJ_API.getMode();

    root.innerHTML = `
      <div class="app-shell">
        <div class="sidebar-backdrop" id="oj-sb-backdrop" onclick="document.getElementById('oj-sidebar').classList.remove('open');this.classList.remove('open');"></div>
        <aside class="sidebar" id="oj-sidebar">
          <div class="sidebar-header">
            <div class="brand" onclick="OJ_APP.navigate('home')">
              <img class="brand-logo" style="width:42px;height:42px;" src="${this.esc(this.getContent('logo_url', '') || './icons/logo.svg?v=4')}" alt="OJ" onerror="this.src='./icons/logo.svg?v=4'">
              <div class="brand-text">
                <strong>OJ Portal</strong>
                <span>${this.esc(u.roleName || u.roleCode)}</span>
              </div>
            </div>
          </div>
          <nav class="sidebar-nav">
            ${Object.entries(groups).map(([gName, list]) => `
              <div class="sidebar-group-label">${this.esc(gName)}</div>
              ${list.map(m => {
                const mk = m['Module Key'];
                const icon = (m['Icon'] && m['Icon'].length <= 3) ? m['Icon'] : '▸';
                return `<button class="sidebar-item ${this.state.activeModule === mk ? 'active' : ''}" onclick="OJ_APP.openDashboardModule('${this.esc(mk)}')">
                  <span>${icon}</span><span>${this.esc(m['Label'])}</span>
                </button>`;
              }).join('')}
            `).join('')}
          </nav>
          <div class="sidebar-footer">
            <div style="margin-bottom:0.5rem;">
              <strong style="display:block;">${this.esc(u.fullName || u.username)}</strong>
              <span class="text-muted">${this.esc(u.username)} · ${this.esc(u.roleName || u.roleCode)}</span>
            </div>
            <div class="flex gap-1">
              <button class="btn btn-ghost btn-sm w-full" onclick="OJ_APP.navigate('home')">Website</button>
              <button class="btn btn-danger btn-sm w-full" onclick="OJ_APP.logout()">Logout</button>
            </div>
          </div>
        </aside>
        <div class="main-area">
          ${mode === 'local' ? `<div class="mode-banner">Local Preview Mode — Data stored in browser localStorage. Connect GAS Web App URL in Settings for live Google Sheets & Drive.</div>` : ''}
          <header class="topbar">
            <div class="flex items-center gap-2">
              <button class="mobile-menu-btn" onclick="document.getElementById('oj-sidebar').classList.toggle('open');document.getElementById('oj-sb-backdrop').classList.toggle('open');">☰</button>
              <h1 class="topbar-title">${this.esc(activeModObj ? activeModObj['Label'] : 'Dashboard')}</h1>
            </div>
            <div class="flex items-center gap-1">
              <span class="badge ${isFounder ? 'badge-gold' : 'badge-emerald'}">${this.esc(u.roleName || u.roleCode)}</span>
              <button class="btn btn-secondary btn-sm" onclick="OJ_APP.refreshWorkspace().then(()=>OJ_APP.render())">↻ Refresh</button>
            </div>
          </header>
          <main class="content-body" id="oj-module-container"></main>
        </div>
      </div>`;

    const container = document.getElementById('oj-module-container');
    if (activeModObj && activeModObj['Route Type'] === 'link' && activeModObj['Target URL']) {
      container.innerHTML = `<div class="card"><h3>${this.esc(activeModObj['Label'])}</h3><p class="text-muted">${this.esc(activeModObj['Description'] || 'Custom module configured by Founder.')}</p><a class="btn btn-primary" href="${this.esc(activeModObj['Target URL'])}" target="_blank" rel="noopener">Open Module →</a></div>`;
      return;
    }

    this.renderActiveModule(container, this.state.activeModule);
  },

  openDashboardModule(mk) {
    document.getElementById('oj-sidebar')?.classList.remove('open');
    document.getElementById('oj-sb-backdrop')?.classList.remove('open');
    this.navigate('dashboard', { module: mk });
  },

  renderActiveModule(container, mk) {
    const handlers = {
      overview: () => window.OJ_CORE.renderOverview(container),
      departments: () => window.OJ_CORE.renderDepartments(container),
      subdepartments: () => window.OJ_CORE.renderSubdepartments(container),
      employees: () => window.OJ_CORE.renderEmployees(container),
      employee_access: () => window.OJ_CORE.renderEmployeeAccess(container),
      employees_records: () => window.OJ_CORE.renderEmployeesRecords(container),
      assets: () => window.OJ_OPS.renderAssets(container),
      expenses: () => window.OJ_OPS.renderExpenses(container),
      invoices: () => window.OJ_OPS.renderInvoices(container),
      bookings: () => window.OJ_OPS.renderBookings(container),
      stock_movements: () => window.OJ_OPS.renderStockMovements(container),
      messages: () => window.OJ_MGMT.renderMessagesInbox(container),
      finance: () => window.OJ_OPS.renderFinance(container),
      meetings: () => window.OJ_MGMT.renderMeetings(container),
      coordination: () => window.OJ_MGMT.renderCoordination(container),
      reports: () => window.OJ_MGMT.renderReports(container),
      website: () => window.OJ_MGMT.renderWebsite(container),
      drive: () => window.OJ_MGMT.renderDrive(container),
      settings: () => window.OJ_MGMT.renderSettings(container),
      audit_logs: () => window.OJ_MGMT.renderAuditLogs(container)
    };
    if (handlers[mk]) handlers[mk]();
    else container.innerHTML = `<div class="card empty-state"><h4>Custom Module</h4><p>No built-in view mapped to <code>${this.esc(mk)}</code>. Configure a Target URL in Settings → Custom Modules.</p></div>`;
  }
};

document.addEventListener('DOMContentLoaded', () => window.OJ_APP.init());
