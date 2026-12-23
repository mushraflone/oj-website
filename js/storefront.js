/**
 * OJ — Orb Nexus JobNst
 * Instagram-Style Clean Public Storefront & Universal #Tag Search
 * Keeps all complex internal governance neatly inside Founder / Staff Login.
 */
window.OJ_STORE = {
  state: {
    tab: 'grid',      // grid | media | about
    query: '',
    activeTag: ''
  },

  SERVICE_ICONS: {
    'khandar': '🏔️', 'home': '🏠', 'realestate': '🏘️', 'apartments': '🏢',
    'nursery': '🌱', 'laundry': '🧺', 'travel': '✈️', 'print': '🖨️',
    'photo': '📸', 'content': '🎬', 'tiffin': '🍱', 'arabian': '🍽️',
    'agro': '🌾', 'wholesales': '📦', 'farming': '🚜', 'moto': '🏍️',
    'bookings': '🚗', 'coordination': '🚚', 'crypto': '🪙', 'share': '📈',
    'trading': '💹', 'marketing': '📣', 'pr': '🤝', 'sales': '🎯',
    'brand': '✨', 'analysis': '📊'
  },

  pickIcon(name) {
    const low = String(name || '').toLowerCase();
    for (const [k, ico] of Object.entries(this.SERVICE_ICONS)) {
      if (low.includes(k)) return ico;
    }
    return '◆';
  },

  parseTags(raw, fallbackWords) {
    const stop = new Set(['oj', 'and', 'the', 'for', 'with', 'img', 'image', 'photo', 'department', 'dept', 'to', 'others']);
    const set = new Set();
    const add = (w) => {
      const c = String(w || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      if (c.length >= 2 && !stop.has(c) && !/^\d+$/.test(c)) set.add(c);
    };
    if (raw) String(raw).split(/[,#\s]+/).forEach(add);
    (fallbackWords || []).forEach(txt => String(txt || '').split(/[^a-zA-Z0-9]+/).forEach(add));
    return Array.from(set).slice(0, 10);
  },

  buildFeedItems() {
    const pd = OJ_APP.state.publicData || { departments: [], subdepartments: [], services: [], images: [] };
    const deptMap = {};
    (pd.departments || []).forEach(d => { deptMap[d.id] = d.name; });

    const businessItems = (pd.services || []).map(s => {
      const deptName = deptMap[s.departmentId] || '';
      const imgUrl = OJ_APP.normalizeImgUrl(s.imageUrl || '');
      const tags = this.parseTags(s.tags, [s.name, deptName]);
      return {
        kind: 'service',
        id: s.id,
        slug: s.slug,
        title: s.name,
        subtitle: deptName,
        description: s.description || '',
        imageUrl: imgUrl,
        catalogueLink: s.catalogueLink || OJ_APP.getContent('catalogue_main', ''),
        instagramLink: s.instagramLink || OJ_APP.getContent('instagram_main', ''),
        whatsappMessage: s.whatsappMessage || `Hello OJ, I would like to enquire about ${s.name}.`,
        isFeatured: !!s.isFeatured,
        tags,
        searchBlob: `${s.name} ${deptName} ${s.description || ''} ${tags.join(' ')}`.toLowerCase(),
        icon: this.pickIcon(s.name)
      };
    });

    // Featured businesses always first (Khandar Utsav Hub -> OJ Home -> OJ Print Studio)
    businessItems.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));

    const mediaItems = (pd.images || [])
      .filter(i => String(i['Category'] || '').toLowerCase() !== 'logo' && String(i['Is Active'] || 'TRUE').toUpperCase() !== 'FALSE')
      .map(i => {
        const cat = String(i['Category'] || 'gallery').toLowerCase();
        const title = String(i['Title'] || 'OJ Media');
        const tags = this.parseTags(i['Tags'], [cat, title, i['Alt Text']]);
        return {
          kind: 'media',
          id: i['Image ID'] || title,
          category: cat,
          title,
          subtitle: cat.charAt(0).toUpperCase() + cat.slice(1),
          description: i['Alt Text'] || '',
          imageUrl: OJ_APP.normalizeImgUrl(i['Image URL'] || ''),
          catalogueLink: OJ_APP.getContent('catalogue_main', ''),
          instagramLink: OJ_APP.getContent('instagram_main', ''),
          whatsappMessage: `Hello OJ, I saw "${title}" on your website and would like more details.`,
          isFeatured: cat === 'homepage',
          tags,
          searchBlob: `${title} ${cat} ${i['Alt Text'] || ''} ${tags.join(' ')}`.toLowerCase(),
          icon: '🖼️'
        };
      });

    return { businessItems, mediaItems };
  },

  collectTopTags(items) {
    const counts = {};
    items.forEach(it => it.tags.forEach(t => { counts[t] = (counts[t] || 0) + 1; }));
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 14)
      .map(x => x[0]);
  },

  filterItems(items) {
    const q = this.state.query.trim().toLowerCase().replace(/^#/, '');
    const tag = this.state.activeTag.toLowerCase();
    return items.filter(it => {
      if (tag && !it.tags.includes(tag) && !it.searchBlob.includes(tag)) return false;
      if (q && !it.searchBlob.includes(q)) return false;
      return true;
    });
  },

  setTab(tab) {
    this.state.tab = tab;
    OJ_APP.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  setTag(tag) {
    this.state.activeTag = (this.state.activeTag === tag) ? '' : tag;
    if (this.state.tab === 'about') this.state.tab = 'grid';
    this.updateDynamicArea();
  },

  onSearch(val) {
    this.state.query = val;
    if (this.state.tab === 'about' && val.trim()) this.state.tab = 'grid';
    this.updateDynamicArea();
  },

  focusSearch() {
    if (this.state.tab === 'about') { this.state.tab = 'grid'; OJ_APP.render(); }
    const inp = document.getElementById('ig-search-input');
    if (inp) { inp.focus(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  },

  clearFilters() {
    this.state.query = '';
    this.state.activeTag = '';
    const inp = document.getElementById('ig-search-input');
    if (inp) inp.value = '';
    this.updateDynamicArea();
  },

  renderShell(root) {
    const logoUrl = OJ_APP.getContent('logo_url', '') || './icons/logo.svg';
    const mode = window.OJ_API.getMode();
    const bannerHtml = mode === 'local'
      ? `<div class="mode-banner">Local Preview Mode — Connect Google Apps Script URL in Founder Settings for live sync.</div>`
      : '';
    const { businessItems, mediaItems } = this.buildFeedItems();
    const highlights = [
      { label: 'All', tag: '', icon: '✨', img: '' },
      { label: 'Khandar', tag: 'khandar', icon: '🏔️', img: (businessItems.find(b => b.searchBlob.includes('khandar')) || {}).imageUrl || '' },
      { label: 'OJ Home', tag: 'home', icon: '🏠', img: (businessItems.find(b => b.searchBlob.includes('oj home')) || {}).imageUrl || '' },
      { label: 'Print', tag: 'print', icon: '🖨️', img: (businessItems.find(b => b.searchBlob.includes('print')) || {}).imageUrl || '' },
      { label: 'Tiffin', tag: 'tiffin', icon: '🍱', img: (businessItems.find(b => b.searchBlob.includes('tiffin')) || {}).imageUrl || '' },
      { label: 'Moto', tag: 'moto', icon: '🏍️', img: (businessItems.find(b => b.searchBlob.includes('moto')) || {}).imageUrl || '' },
      { label: 'Travel', tag: 'travel', icon: '✈️', img: (businessItems.find(b => b.searchBlob.includes('travel')) || {}).imageUrl || '' },
      { label: 'Media', tag: 'gallery', icon: '📸', img: '' }
    ];

    root.innerHTML = `
      ${bannerHtml}
      <header class="ig-header">
        <div class="ig-header-inner">
          <div class="brand" onclick="OJ_STORE.clearFilters();OJ_STORE.setTab('grid')">
            <img class="brand-logo" style="width:40px;height:40px;" src="${OJ_APP.esc(logoUrl)}" alt="OJ" onerror="this.src='./icons/logo.svg'">
            <div class="brand-text">
              <strong style="font-size:1.05rem;">${OJ_APP.esc(OJ_APP.getContent('company_name', 'OJ'))}</strong>
            </div>
          </div>
          <div class="ig-search-wrap">
            <span class="ig-search-icon">🔍</span>
            <input id="ig-search-input" class="ig-search-input" type="search" value="${OJ_APP.esc(this.state.query)}"
              placeholder="Search print, home, tiffin, #tag…" oninput="OJ_STORE.onSearch(this.value)">
          </div>
          <div class="flex items-center gap-1">
            <button class="btn btn-primary btn-sm" data-pwa-install onclick="OJ_PWA.triggerInstall()">📲 <span class="ig-header-install-txt">App</span></button>
            <button class="mobile-menu-btn" style="display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;font-size:1rem;" aria-label="Menu" onclick="OJ_STORE.openPortalMenu()">☰</button>
          </div>
        </div>
      </header>

      <main class="ig-shell">
        <section class="ig-profile">
          <div class="ig-avatar-ring" onclick="OJ_STORE.clearFilters();OJ_STORE.setTab('grid')" style="cursor:pointer;">
            <div class="ig-avatar-inner">
              <img src="${OJ_APP.esc(logoUrl)}" alt="OJ — Orb Nexus JobNst" onerror="this.src='./icons/logo.svg'">
            </div>
          </div>
          <div class="ig-profile-info">
            <div class="ig-handle-row">
              <h1 class="ig-handle">${OJ_APP.esc(OJ_APP.getContent('company_full_name', 'Orb Nexus JobNst'))}</h1>
              <span class="badge badge-gold">✓ Official</span>
            </div>
            <div class="ig-stats">
              <span><strong>${businessItems.length}</strong> businesses</span>
              <span><strong>${mediaItems.length}</strong> media</span>
              <span><strong>WA</strong> ${OJ_APP.esc(OJ_APP.getContent('whatsapp_number', '6005753920'))}</span>
            </div>
            <p class="ig-bio">${OJ_APP.esc(OJ_APP.getContent('company_concept', window.OJ_DATA.company.concept))}</p>
            <div class="ig-profile-actions">
              <a class="btn btn-emerald btn-sm" href="${OJ_APP.waLink()}" target="_blank" rel="noopener">💬 WhatsApp Enquiry</a>
              <button class="btn btn-primary btn-sm" data-pwa-install onclick="OJ_PWA.triggerInstall()">📲 Download OJ App</button>
              <button class="btn btn-ghost btn-sm" onclick="OJ_STORE.openPortalMenu()">Login / More</button>
            </div>
          </div>
        </section>

        <section class="ig-highlights" id="ig-highlights">
          ${highlights.map(h => `
            <button class="ig-story ${this.state.activeTag === h.tag && h.tag !== '' ? 'active' : (h.tag === '' && !this.state.activeTag ? 'active' : '')}"
              onclick="${h.tag === 'gallery' ? `OJ_STORE.setTab('media')` : `OJ_STORE.setTag('${h.tag}')`}">
              <div class="ig-story-ring">
                <div class="ig-story-inner">
                  ${h.img ? `<img src="${OJ_APP.esc(h.img)}" alt="${OJ_APP.esc(h.label)}">` : h.icon}
                </div>
              </div>
              <span class="ig-story-label">${OJ_APP.esc(h.label)}</span>
            </button>`).join('')}
        </section>

        <div class="ig-tabs">
          <button class="ig-tab ${this.state.tab === 'grid' ? 'active' : ''}" onclick="OJ_STORE.setTab('grid')">▦ Explore</button>
          <button class="ig-tab ${this.state.tab === 'media' ? 'active' : ''}" onclick="OJ_STORE.setTab('media')">🖼️ Media</button>
          <button class="ig-tab ${this.state.tab === 'about' ? 'active' : ''}" onclick="OJ_STORE.setTab('about')">ⓘ About</button>
        </div>

        <div id="ig-dynamic-area"></div>
      </main>

      <nav class="ig-bottom-nav" aria-label="Bottom navigation">
        <button class="ig-bnav-btn ${this.state.tab === 'grid' && !this.state.query && !this.state.activeTag ? 'active' : ''}" onclick="OJ_STORE.clearFilters();OJ_STORE.setTab('grid')">
          <span class="ico">🏠</span><span>Home</span>
        </button>
        <button class="ig-bnav-btn" onclick="OJ_STORE.focusSearch()">
          <span class="ico">🔍</span><span>Search</span>
        </button>
        <a class="ig-bnav-btn" href="${OJ_APP.waLink()}" target="_blank" rel="noopener">
          <span class="ico">💬</span><span>WhatsApp</span>
        </a>
        <button class="ig-bnav-btn ${this.state.tab === 'media' ? 'active' : ''}" onclick="OJ_STORE.setTab('media')">
          <span class="ico">🖼️</span><span>Media</span>
        </button>
        <button class="ig-bnav-btn ${this.state.tab === 'about' ? 'active' : ''}" onclick="OJ_STORE.openPortalMenu()">
          <span class="ico">☰</span><span>More</span>
        </button>
      </nav>
    `;

    this.updateDynamicArea();
    window.OJ_PWA.updateButtons();
  },

  updateDynamicArea() {
    const area = document.getElementById('ig-dynamic-area');
    if (!area) return;
    const { businessItems, mediaItems } = this.buildFeedItems();

    // Update active ring highlight state without full page re-render
    document.querySelectorAll('#ig-highlights .ig-story').forEach((btn, idx) => {
      const tags = ['', 'khandar', 'home', 'print', 'tiffin', 'moto', 'travel', 'gallery'];
      const t = tags[idx];
      btn.classList.toggle('active', t === 'gallery' ? this.state.tab === 'media' : (this.state.activeTag === t && this.state.tab === 'grid'));
    });

    if (this.state.tab === 'about') {
      area.innerHTML = this.renderAboutTab();
      return;
    }

    const pool = this.state.tab === 'media' ? mediaItems : businessItems.concat(mediaItems);
    const topTags = this.collectTopTags(pool);
    const filtered = this.filterItems(pool);

    const tagsHtml = topTags.length ? `
      <div class="ig-tags-row">
        <button class="ig-tag-chip ${!this.state.activeTag ? 'active' : ''}" onclick="OJ_STORE.setTag('')">All</button>
        ${topTags.map(t => `<button class="ig-tag-chip ${this.state.activeTag === t ? 'active' : ''}" onclick="OJ_STORE.setTag('${OJ_APP.esc(t)}')">#${OJ_APP.esc(t)}</button>`).join('')}
      </div>` : '';

    const activeFilterBar = (this.state.query || this.state.activeTag) ? `
      <div class="flex justify-between items-center mb-2" style="font-size:0.82rem;color:var(--text-secondary);">
        <span>Showing <strong style="color:var(--text-primary);">${filtered.length}</strong> result(s)${this.state.activeTag ? ` for <span class="text-gold">#${OJ_APP.esc(this.state.activeTag)}</span>` : ''}${this.state.query ? ` matching “${OJ_APP.esc(this.state.query)}”` : ''}</span>
        <button class="btn btn-ghost btn-sm" onclick="OJ_STORE.clearFilters()">Clear</button>
      </div>` : '';

    // Cache current rendered items by id for click modal
    this._lastMap = {};
    filtered.forEach(it => { this._lastMap[it.kind + ':' + it.id] = it; });

    const gridHtml = filtered.length ? `
      <div class="ig-grid">
        ${filtered.map(it => `
          <div class="ig-tile" onclick="OJ_STORE.openPostModal('${OJ_APP.esc(it.kind + ':' + it.id)}')">
            ${it.imageUrl ? `<img src="${OJ_APP.esc(it.imageUrl)}" alt="${OJ_APP.esc(it.title)}" loading="lazy">` : `<div class="ig-tile-glow"></div><div class="ig-tile-icon">${it.icon}</div>`}
            ${it.isFeatured ? `<span class="ig-tile-badge">★ Featured</span>` : (it.kind === 'media' ? `<span class="ig-tile-badge">${OJ_APP.esc(it.category)}</span>` : '')}
            <div class="ig-tile-overlay">
              <div class="ig-tile-title">${OJ_APP.esc(it.title)}</div>
              <div class="ig-tile-tags">${it.tags.slice(0, 3).map(t => '#' + OJ_APP.esc(t)).join(' ')}</div>
            </div>
          </div>`).join('')}
      </div>`
      : `<div class="card empty-state">
          <div class="empty-icon">🔍</div>
          <h4>${this.state.tab === 'media' && !mediaItems.length ? 'No photos uploaded yet' : 'No matching posts found'}</h4>
          <p>${this.state.tab === 'media' && !mediaItems.length ? 'Upload photos into Google Drive → Website Assets and click 🔄 Sync from Google Drive in Founder Dashboard.' : 'Try clearing your search or tapping another #tag above.'}</p>
          ${(this.state.query || this.state.activeTag) ? `<button class="btn btn-secondary btn-sm" onclick="OJ_STORE.clearFilters()">Show Everything</button>` : ''}
        </div>`;

    area.innerHTML = tagsHtml + activeFilterBar + gridHtml;
  },

  openPostModal(key) {
    const it = this._lastMap && this._lastMap[key];
    if (!it) return;
    const html = `
      <div>
        ${it.imageUrl
          ? `<img src="${OJ_APP.esc(it.imageUrl)}" alt="${OJ_APP.esc(it.title)}" style="width:100%;max-height:360px;object-fit:cover;border-radius:12px;margin-bottom:1rem;border:1px solid var(--border);">`
          : `<div class="card-img-placeholder" style="height:200px;margin-bottom:1rem;"><span style="font-size:2.6rem;">${it.icon}</span><strong>${OJ_APP.esc(it.title)}</strong></div>`}
        ${it.subtitle ? `<span class="badge badge-gold mb-1">${OJ_APP.esc(it.subtitle)}</span>` : ''}
        <p style="color:var(--text-secondary);font-size:0.93rem;margin:0.5rem 0 0.85rem;">${OJ_APP.esc(it.description || 'Message us on WhatsApp for pricing, availability, and latest details.')}</p>
        ${it.tags.length ? `<div class="flex flex-wrap gap-1 mb-2">${it.tags.map(t => `<button class="ig-tag-chip" onclick="OJ_APP.closeModal();OJ_STORE.setTag('${OJ_APP.esc(t)}')">#${OJ_APP.esc(t)}</button>`).join('')}</div>` : ''}
        <div class="flex flex-wrap gap-1 mt-2">
          <a class="btn btn-emerald" href="${OJ_APP.waLink(it.whatsappMessage)}" target="_blank" rel="noopener">💬 Enquire on WhatsApp</a>
          ${it.catalogueLink ? `<a class="btn btn-primary" href="${OJ_APP.esc(it.catalogueLink)}" target="_blank" rel="noopener">📄 Open Catalogue</a>` : ''}
          ${it.instagramLink ? `<a class="btn btn-secondary" href="${OJ_APP.esc(it.instagramLink)}" target="_blank" rel="noopener">📸 Instagram Reels</a>` : ''}
        </div>
      </div>`;
    OJ_APP.openModal(it.title, html, [
      { label: 'Close', className: 'btn-ghost', onClick: () => OJ_APP.closeModal() }
    ]);
  },

  renderAboutTab() {
    const email = OJ_APP.getContent('contact_email', '');
    const addr = OJ_APP.getContent('contact_address', '');
    const wa = OJ_APP.getContent('whatsapp_number', '6005753920');
    return `
      <div class="card mb-2">
        <h3 class="mt-0 mb-1">About OJ — ${OJ_APP.esc(OJ_APP.getContent('company_full_name', 'Orb Nexus JobNst'))}</h3>
        <p class="text-muted">${OJ_APP.esc(OJ_APP.getContent('about_overview', 'OJ aims to establish a connected network of business units, employment opportunities, business services, products and regional operations.'))}</p>
        <div class="hero-vision" style="margin:0.85rem 0 0;">“${OJ_APP.esc(OJ_APP.getContent('company_vision', window.OJ_DATA.company.vision))}”</div>
      </div>

      <div class="card mb-2">
        <h3 class="mt-0 mb-1">Direct Contact</h3>
        <p class="text-muted mb-1">WhatsApp: <strong class="text-gold">${OJ_APP.esc(wa)}</strong></p>
        ${email ? `<p class="text-muted mb-1">Email: <strong>${OJ_APP.esc(email)}</strong></p>` : ''}
        ${addr ? `<p class="text-muted mb-1">Address: ${OJ_APP.esc(addr)}</p>` : ''}
        <form class="mt-2" onsubmit="event.preventDefault(); const msg='Hello OJ, Name: '+this.qname.value+' | Topic: '+this.qtopic.value+' | Message: '+this.qmsg.value; window.open(OJ_APP.waLink(msg),'_blank');">
          <div class="form-grid">
            <div class="form-group"><input class="form-control" name="qname" placeholder="Your Name" required></div>
            <div class="form-group"><input class="form-control" name="qtopic" placeholder="Service / Tag (e.g., OJ Print)" required></div>
            <div class="form-group full"><textarea class="form-control" name="qmsg" placeholder="Write your message…" required></textarea></div>
          </div>
          <button class="btn btn-emerald btn-sm" type="submit">💬 Send via WhatsApp</button>
        </form>
      </div>

      <details class="ig-collapse">
        <summary>🚀 Expansion Roadmap (Phase 1 – Phase 5)</summary>
        <div class="phase-grid mt-2">
          ${window.OJ_DATA.phases.map(ph => `
            <div class="phase-card">
              <span class="badge badge-gold">${OJ_APP.esc(ph.code)}</span>
              <h4>${OJ_APP.esc(ph.title)}</h4>
              <ul>${ph.items.map(it => `<li>${OJ_APP.esc(it)}</li>`).join('')}</ul>
            </div>`).join('')}
        </div>
      </details>

      <details class="ig-collapse">
        <summary>🏢 Full Internal Department Structure (16 Departments)</summary>
        <div class="mt-2" style="display:flex;flex-wrap:wrap;gap:0.4rem;">
          ${((OJ_APP.state.publicData && OJ_APP.state.publicData.departments) || []).map(d => `<span class="badge">${OJ_APP.esc(d.name)}</span>`).join('')}
        </div>
      </details>`;
  },

  openPortalMenu() {
    OJ_APP.openModal('OJ Menu & Portals', `
      <div class="ig-menu-list">
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_PWA.triggerInstall()"><span>📲 Download OJ App (Android)</span><span>→</span></button>
        <a class="ig-menu-item" href="${OJ_APP.waLink()}" target="_blank" rel="noopener"><span>💬 WhatsApp (${OJ_APP.esc(OJ_APP.getContent('whatsapp_number', '6005753920'))})</span><span>↗</span></a>
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_STORE.setTab('about')"><span>ⓘ About OJ & Contact</span><span>→</span></button>
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_APP.navigate('staff-login')"><span>👥 Staff Login</span><span>→</span></button>
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_APP.navigate('founder-login')"><span>🔐 Founder Login</span><span>→</span></button>
      </div>`, [
      { label: 'Close', className: 'btn-ghost', onClick: () => OJ_APP.closeModal() }
    ], 'modal-sm');
  }
};
