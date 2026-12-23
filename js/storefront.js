/**
 * OJ — Orb Nexus JobNst
 * Polished Instagram-Style Public Platform:
 * - True neutral dark mode (logo orb & real media stand out cleanly)
 * - Working Feed / Grid / Media / About tabs (never overwritten by route sync)
 * - Location-based & Near Me filtering (Jammu & Kashmir, Global, custom city, GPS)
 * - Universal #tag instant search across posts & Drive media
 * - Interactive Like, Save, Share & direct WhatsApp Enquiry
 * - Internal admin/corporate departments neatly hidden inside Founder/Staff Login
 */
window.OJ_STORE = {
  state: {
    tab: 'feed',       // feed | grid | media | about
    query: '',
    activeTag: '',
    activeLocation: '',
    userCity: '',
    geoStatus: ''
  },
  _lastRouteView: '',

  // Internal/back-office subdepartments kept off the customer home feed
  HIDDEN_INTERNAL_SUBS: [
    'marketing & advertising',
    'public relations & outreach',
    'sales & customer acquisition',
    'brand & creative promotion',
    'promotion analysis'
  ],

  SERVICE_ICONS: {
    'khandar': '🏔️', 'home': '🏠', 'real estate': '🏘️', 'apartments': '🏢',
    'nursery': '🌱', 'laundry': '🧺', 'travel': '✈️', 'print': '🖨️',
    'photo': '📸', 'content': '🎬', 'tiffin': '🍱', 'arabian': '🍽️',
    'agro': '🌾', 'wholesales': '📦', 'farming': '🚜', 'moto': '🏍️',
    'bookings': '🚗', 'coordination': '🚚', 'crypto': '🪙', 'share': '📈',
    'online trading': '💹'
  },

  DEFAULT_LOCATIONS: {
    'khandar': 'Jammu & Kashmir',
    'oj home': 'Global',
    'print studio': 'All Locations',
    'tiffin': 'All Locations',
    'moto care': 'All Locations'
  },

  pickIcon(name) {
    const low = String(name || '').toLowerCase();
    for (const [k, ico] of Object.entries(this.SERVICE_ICONS)) {
      if (low.includes(k)) return ico;
    }
    return '◆';
  },

  getSavedSet(key) {
    try { return new Set(JSON.parse(localStorage.getItem(key) || '[]')); } catch (e) { return new Set(); }
  },
  toggleSaved(key, id) {
    const set = this.getSavedSet(key);
    if (set.has(id)) set.delete(id); else set.add(id);
    localStorage.setItem(key, JSON.stringify(Array.from(set)));
    return set.has(id);
  },

  parseTags(raw, fallbackWords) {
    const stop = new Set(['oj', 'and', 'the', 'for', 'with', 'img', 'image', 'photo', 'department', 'dept', 'to', 'others', 'service', 'gallery', 'homepage']);
    const set = new Set();
    const add = (w) => {
      const c = String(w || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      if (c.length >= 2 && !stop.has(c) && !/^\d+$/.test(c)) set.add(c);
    };
    if (raw) String(raw).split(/[,#\s]+/).forEach(add);
    (fallbackWords || []).forEach(txt => String(txt || '').split(/[^a-zA-Z0-9]+/).forEach(add));
    return Array.from(set).slice(0, 8);
  },

  inferLocation(name, explicitLoc, area) {
    if (explicitLoc && String(explicitLoc).trim()) return String(explicitLoc).trim();
    if (area && String(area).trim()) return String(area).trim();
    const low = String(name || '').toLowerCase();
    for (const [k, loc] of Object.entries(this.DEFAULT_LOCATIONS)) {
      if (low.includes(k)) return loc;
    }
    return 'All Locations';
  },

  buildFeedItems() {
    const pd = OJ_APP.state.publicData || { departments: [], subdepartments: [], services: [], images: [] };
    const subMap = {};
    (pd.subdepartments || []).forEach(s => { subMap[s.id] = s; });

    // Real uploaded Drive media posts appear FIRST (just like Instagram!)
    const mediaPosts = (pd.images || [])
      .filter(i => String(i['Category'] || '').toLowerCase() !== 'logo' && String(i['Is Active'] || 'TRUE').toUpperCase() !== 'FALSE')
      .map(i => {
        const cat = String(i['Category'] || 'post').toLowerCase();
        const title = String(i['Title'] || 'OJ Update');
        const loc = this.inferLocation(title, i['Location'], '');
        const tags = this.parseTags(i['Tags'], [title, i['Alt Text'], cat]);
        return {
          kind: 'media',
          id: i['Image ID'] || title,
          category: cat,
          title,
          location: loc,
          description: i['Alt Text'] && i['Alt Text'] !== title ? i['Alt Text'] : `Latest update from OJ — ${title}`,
          imageUrl: OJ_APP.normalizeImgUrl(i['Image URL'] || ''),
          catalogueLink: OJ_APP.getContent('catalogue_main', ''),
          instagramLink: OJ_APP.getContent('instagram_main', ''),
          whatsappMessage: `Hello OJ, I saw "${title}" and would like more details.`,
          isFeatured: cat === 'homepage',
          tags,
          createdAt: i['Created At'] || '',
          searchBlob: `${title} ${cat} ${loc} ${i['Alt Text'] || ''} ${tags.join(' ')}`.toLowerCase(),
          icon: '📸'
        };
      });

    // Customer-facing business posts (hides internal corporate promotion/admin sub-units)
    const servicePosts = (pd.services || [])
      .filter(s => !this.HIDDEN_INTERNAL_SUBS.includes(String(s.name || '').toLowerCase().trim()))
      .map(s => {
        const sub = subMap[s.subdepartmentId] || {};
        const loc = this.inferLocation(s.name, s.location, sub.area);
        const imgUrl = OJ_APP.normalizeImgUrl(s.imageUrl || sub.imageUrl || '');
        const tags = this.parseTags(s.tags, [s.name]);
        return {
          kind: 'service',
          id: s.id,
          slug: s.slug,
          title: s.name,
          location: loc,
          description: s.description || `Explore ${s.name} by OJ — message us directly on WhatsApp for details.`,
          imageUrl: imgUrl,
          catalogueLink: s.catalogueLink || OJ_APP.getContent('catalogue_main', ''),
          instagramLink: s.instagramLink || OJ_APP.getContent('instagram_main', ''),
          whatsappMessage: s.whatsappMessage || `Hello OJ, I would like to enquire about ${s.name}.`,
          isFeatured: !!s.isFeatured,
          hasRealImage: !!imgUrl,
          tags,
          searchBlob: `${s.name} ${loc} ${s.description || ''} ${tags.join(' ')}`.toLowerCase(),
          icon: this.pickIcon(s.name)
        };
      });

    // Sort: real photos first, then featured flagships (Khandar Utsav, OJ Home, Print Studio)
    servicePosts.sort((a, b) => {
      if (a.hasRealImage !== b.hasRealImage) return b.hasRealImage ? 1 : -1;
      if (a.isFeatured !== b.isFeatured) return b.isFeatured ? 1 : -1;
      return 0;
    });

    const allPosts = mediaPosts.concat(servicePosts);
    return { mediaPosts, servicePosts, allPosts };
  },

  collectLocations(items) {
    const set = new Set();
    items.forEach(it => {
      if (it.location && it.location !== 'All Locations') set.add(it.location);
    });
    return Array.from(set);
  },

  collectTopTags(items) {
    const counts = {};
    items.forEach(it => it.tags.forEach(t => { counts[t] = (counts[t] || 0) + 1; }));
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 14)
      .map(x => x[0]);
  },

  filterAndRank(items) {
    const q = this.state.query.trim().toLowerCase().replace(/^#/, '');
    const tag = this.state.activeTag.toLowerCase();
    const loc = this.state.activeLocation.toLowerCase();

    const filtered = items.filter(it => {
      if (tag && !it.tags.includes(tag) && !it.searchBlob.includes(tag)) return false;
      if (q && !it.searchBlob.includes(q)) return false;
      if (loc && loc !== 'near') {
        const itLoc = String(it.location || '').toLowerCase();
        if (itLoc !== loc && itLoc !== 'global') return false;
      }
      return true;
    });

    // Prioritize exact selected location above Global when a specific region is chosen
    if (loc && loc !== 'near') {
      filtered.sort((a, b) => {
        const ae = String(a.location || '').toLowerCase() === loc ? 1 : 0;
        const be = String(b.location || '').toLowerCase() === loc ? 1 : 0;
        return be - ae;
      });
    }

    // If Near Me / userCity detected, boost matching local posts to the top
    if (this.state.userCity) {
      const city = this.state.userCity.toLowerCase();
      filtered.sort((a, b) => {
        const am = String(a.location || '').toLowerCase().includes(city) || String(a.searchBlob).includes(city) ? 1 : 0;
        const bm = String(b.location || '').toLowerCase().includes(city) || String(b.searchBlob).includes(city) ? 1 : 0;
        return bm - am;
      });
    }
    return filtered;
  },

  detectNearMe() {
    if (!navigator.geolocation) {
      OJ_APP.toast('Location detection is not supported on this device. Pick a location manually.', 'info');
      return;
    }
    this.state.geoStatus = 'Locating…';
    OJ_APP.toast('Finding posts near you…', 'info');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=8`);
          const data = await r.json();
          const addr = data.address || {};
          const region = addr.state || addr.city || addr.county || addr.district || '';
          if (region) {
            this.state.userCity = region;
            this.state.activeLocation = 'near';
            OJ_APP.toast(`Showing content prioritized for ${region}`, 'success');
          } else {
            OJ_APP.toast('Location detected — showing Global & All Locations posts.', 'info');
          }
        } catch (e) {
          OJ_APP.toast('Could not resolve city name — showing all OJ posts.', 'info');
        }
        this.state.geoStatus = '';
        this.renderDynamic();
      },
      () => {
        this.state.geoStatus = '';
        OJ_APP.toast('Location permission declined — choose a region pill instead.', 'info');
      },
      { timeout: 8000 }
    );
  },

  setTab(tab) {
    this.state.tab = tab;
    this.renderShell(document.getElementById('oj-root'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  setTag(tag) {
    this.state.activeTag = (this.state.activeTag === tag) ? '' : tag;
    if (this.state.tab === 'about') this.state.tab = 'grid';
    this.renderDynamic();
  },

  setLocation(loc) {
    if (loc === 'near') { this.detectNearMe(); return; }
    this.state.activeLocation = (this.state.activeLocation === loc) ? '' : loc;
    this.renderDynamic();
  },

  onSearch(val) {
    this.state.query = val;
    if (this.state.tab === 'about' && val.trim()) this.state.tab = 'grid';
    this.renderDynamic();
  },

  focusSearch() {
    if (this.state.tab === 'about') { this.state.tab = 'grid'; this.renderShell(document.getElementById('oj-root')); }
    const inp = document.getElementById('ig-search-input');
    if (inp) { inp.focus(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  },

  clearFilters() {
    this.state.query = '';
    this.state.activeTag = '';
    this.state.activeLocation = '';
    const inp = document.getElementById('ig-search-input');
    if (inp) inp.value = '';
    this.renderDynamic();
  },

  toggleLike(key, btn) {
    const liked = this.toggleSaved('oj_liked_posts', key);
    if (btn) {
      btn.textContent = liked ? '♥' : '♡';
      btn.classList.toggle('is-liked', liked);
    }
  },

  toggleBookmark(key, btn) {
    const saved = this.toggleSaved('oj_saved_posts', key);
    if (btn) {
      btn.textContent = saved ? '★' : '☆';
      btn.classList.toggle('is-saved', saved);
    }
    OJ_APP.toast(saved ? 'Saved to your bookmarks.' : 'Removed from bookmarks.', 'info');
  },

  async sharePost(title, slug) {
    const url = location.origin + location.pathname + (slug ? '#service/' + slug : '#home');
    try {
      if (navigator.share) {
        await navigator.share({ title: `OJ — ${title}`, text: `Check out ${title} on OJ (Orb Nexus JobNst)`, url });
      } else {
        await navigator.clipboard.writeText(url);
        OJ_APP.toast('Link copied to clipboard!', 'success');
      }
    } catch (e) {}
  },

  renderShell(root) {
    if (!root) return;
    // Always use the faithful borderless vector white-on-orb SVG by default for crisp rendering
    const logoUrl = './icons/logo.svg?v=4';
    const mode = window.OJ_API.getMode();
    const bannerHtml = mode === 'local'
      ? `<div class="mode-banner">Local Preview Mode — Connect Google Apps Script URL in Founder Settings for live sync.</div>`
      : '';
    const { mediaPosts, servicePosts } = this.buildFeedItems();

    const highlights = [
      { label: 'All', tag: '', icon: '✨', img: '' },
      { label: 'Khandar', tag: 'khandar', icon: '🏔️', img: (servicePosts.find(b => b.searchBlob.includes('khandar')) || {}).imageUrl || '' },
      { label: 'OJ Home', tag: 'home', icon: '🏠', img: (servicePosts.find(b => b.searchBlob.includes('oj home')) || {}).imageUrl || '' },
      { label: 'Print', tag: 'print', icon: '🖨️', img: (servicePosts.find(b => b.searchBlob.includes('print')) || {}).imageUrl || '' },
      { label: 'Tiffin', tag: 'tiffin', icon: '🍱', img: (servicePosts.find(b => b.searchBlob.includes('tiffin')) || {}).imageUrl || '' },
      { label: 'Moto', tag: 'moto', icon: '🏍️', img: (servicePosts.find(b => b.searchBlob.includes('moto')) || {}).imageUrl || '' },
      { label: 'Travel', tag: 'travel', icon: '✈️', img: (servicePosts.find(b => b.searchBlob.includes('travel')) || {}).imageUrl || '' }
    ];

    root.innerHTML = `
      ${bannerHtml}
      <header class="ig-header">
        <div class="ig-header-inner">
          <div class="brand" onclick="OJ_STORE.clearFilters();OJ_STORE.setTab('feed')">
            <img class="brand-logo" style="width:36px;height:36px;" src="${logoUrl}" alt="OJ">
            <div class="brand-text">
              <strong style="font-size:1.1rem;">OJ</strong>
            </div>
          </div>
          <div class="ig-search-wrap">
            <span class="ig-search-icon">🔍</span>
            <input id="ig-search-input" class="ig-search-input" type="search" value="${OJ_APP.esc(this.state.query)}"
              placeholder="Search print, home, tiffin, #tag…" oninput="OJ_STORE.onSearch(this.value)">
          </div>
          <button class="ig-icon-btn" aria-label="Menu" onclick="OJ_STORE.openPortalMenu()">☰</button>
        </div>
      </header>

      <main class="ig-shell">
        <section class="ig-profile">
          <div class="ig-avatar-ring" onclick="OJ_STORE.clearFilters();OJ_STORE.setTab('feed')" style="cursor:pointer;">
            <div class="ig-avatar-inner">
              <img src="${logoUrl}" alt="OJ — Orb Nexus JobNst">
            </div>
          </div>
          <div class="ig-profile-info">
            <div class="ig-handle-row">
              <h1 class="ig-handle">${OJ_APP.esc(OJ_APP.getContent('company_full_name', 'Orb Nexus JobNst'))}</h1>
              <span class="ig-verified" title="Official OJ Account">✓</span>
            </div>
            <div class="ig-stats">
              <span><strong>${servicePosts.length}</strong> services</span>
              <span><strong>${mediaPosts.length}</strong> posts</span>
              <span><strong>WA</strong> ${OJ_APP.esc(OJ_APP.getContent('whatsapp_number', '6005753920'))}</span>
            </div>
            <p class="ig-bio">${OJ_APP.esc(OJ_APP.getContent('company_concept', window.OJ_DATA.company.concept))}</p>
            <div class="ig-profile-actions">
              <a class="btn btn-emerald btn-sm" href="${OJ_APP.waLink()}" target="_blank" rel="noopener">WhatsApp</a>
              <button class="btn btn-primary btn-sm" data-pwa-install onclick="OJ_PWA.triggerInstall()">Download OJ App</button>
              <button class="btn btn-ghost btn-sm" onclick="OJ_STORE.openPortalMenu()">Login</button>
            </div>
          </div>
        </section>

        <section class="ig-highlights" id="ig-highlights">
          ${highlights.map(h => `
            <button class="ig-story ${this.state.activeTag === h.tag ? 'active' : ''}" onclick="OJ_STORE.setTag('${h.tag}')">
              <div class="ig-story-ring">
                <div class="ig-story-inner">
                  ${h.img ? `<img src="${OJ_APP.esc(h.img)}" alt="${OJ_APP.esc(h.label)}">` : h.icon}
                </div>
              </div>
              <span class="ig-story-label">${OJ_APP.esc(h.label)}</span>
            </button>`).join('')}
        </section>

        <div class="ig-tabs">
          <button class="ig-tab ${this.state.tab === 'feed' ? 'active' : ''}" onclick="OJ_STORE.setTab('feed')">☰ Feed</button>
          <button class="ig-tab ${this.state.tab === 'grid' ? 'active' : ''}" onclick="OJ_STORE.setTab('grid')">▦ Grid</button>
          <button class="ig-tab ${this.state.tab === 'media' ? 'active' : ''}" onclick="OJ_STORE.setTab('media')">▣ Media</button>
          <button class="ig-tab ${this.state.tab === 'about' ? 'active' : ''}" onclick="OJ_STORE.setTab('about')">ⓘ About</button>
        </div>

        <div id="ig-dynamic-area"></div>
      </main>

      <nav class="ig-bottom-nav" aria-label="Bottom navigation">
        <button class="ig-bnav-btn ${this.state.tab === 'feed' ? 'active' : ''}" onclick="OJ_STORE.setTab('feed')">
          <span class="ico">⌂</span><span>Feed</span>
        </button>
        <button class="ig-bnav-btn ${this.state.tab === 'grid' ? 'active' : ''}" onclick="OJ_STORE.focusSearch()">
          <span class="ico">⌕</span><span>Search</span>
        </button>
        <a class="ig-bnav-btn" href="${OJ_APP.waLink()}" target="_blank" rel="noopener">
          <span class="ico">✆</span><span>WhatsApp</span>
        </a>
        <button class="ig-bnav-btn ${this.state.tab === 'media' ? 'active' : ''}" onclick="OJ_STORE.setTab('media')">
          <span class="ico">▣</span><span>Media</span>
        </button>
        <button class="ig-bnav-btn ${this.state.tab === 'about' ? 'active' : ''}" onclick="OJ_STORE.openPortalMenu()">
          <span class="ico">☰</span><span>More</span>
        </button>
      </nav>
    `;

    this.renderDynamic();
    window.OJ_PWA.updateButtons();
  },

  renderDynamic() {
    const area = document.getElementById('ig-dynamic-area');
    if (!area) return;
    const { mediaPosts, servicePosts, allPosts } = this.buildFeedItems();

    // Keep story rings synced
    const tagsOrder = ['', 'khandar', 'home', 'print', 'tiffin', 'moto', 'travel'];
    document.querySelectorAll('#ig-highlights .ig-story').forEach((btn, i) => {
      btn.classList.toggle('active', this.state.activeTag === tagsOrder[i]);
    });

    if (this.state.tab === 'about') {
      area.innerHTML = this.renderAboutTab();
      return;
    }

    const pool = this.state.tab === 'media' ? mediaPosts : (this.state.tab === 'feed' ? allPosts : servicePosts.concat(mediaPosts));
    const locations = this.collectLocations(allPosts);
    const topTags = this.collectTopTags(pool);
    const filtered = this.filterAndRank(pool);

    const locRow = `
      <div class="ig-tags-row" style="padding-bottom:0.45rem;">
        <button class="ig-loc-chip ${!this.state.activeLocation ? 'active' : ''}" onclick="OJ_STORE.setLocation('')">📍 All Locations</button>
        <button class="ig-loc-chip ${this.state.activeLocation === 'near' ? 'active' : ''}" onclick="OJ_STORE.setLocation('near')">◎ ${this.state.userCity ? OJ_APP.esc(this.state.userCity) : 'Near Me'}</button>
        ${locations.map(l => `<button class="ig-loc-chip ${this.state.activeLocation === l ? 'active' : ''}" onclick="OJ_STORE.setLocation('${OJ_APP.esc(l)}')">${OJ_APP.esc(l)}</button>`).join('')}
      </div>`;

    const tagsRow = topTags.length ? `
      <div class="ig-tags-row">
        <button class="ig-tag-chip ${!this.state.activeTag ? 'active' : ''}" onclick="OJ_STORE.setTag('')">All Tags</button>
        ${topTags.map(t => `<button class="ig-tag-chip ${this.state.activeTag === t ? 'active' : ''}" onclick="OJ_STORE.setTag('${OJ_APP.esc(t)}')">#${OJ_APP.esc(t)}</button>`).join('')}
      </div>` : '';

    const activeBar = (this.state.query || this.state.activeTag || this.state.activeLocation) ? `
      <div class="flex justify-between items-center mb-2" style="font-size:0.82rem;color:var(--text-secondary);">
        <span><strong>${filtered.length}</strong> result(s)${this.state.activeTag ? ` · #${OJ_APP.esc(this.state.activeTag)}` : ''}${this.state.query ? ` · “${OJ_APP.esc(this.state.query)}”` : ''}</span>
        <button class="btn btn-ghost btn-sm" onclick="OJ_STORE.clearFilters()">Clear</button>
      </div>` : '';

    this._lastMap = {};
    filtered.forEach(it => { this._lastMap[it.kind + ':' + it.id] = it; });

    if (!filtered.length) {
      area.innerHTML = locRow + tagsRow + activeBar + `
        <div class="card empty-state">
          <div class="empty-icon">${this.state.tab === 'media' ? '▣' : '🔍'}</div>
          <h4>${this.state.tab === 'media' && !mediaPosts.length ? 'No Drive photos synced yet' : 'No matching posts found'}</h4>
          <p>${this.state.tab === 'media' && !mediaPosts.length ? 'Upload photos into Google Drive → OJ MANAGEMENT SYSTEM/Website Assets/ and click Sync from Google Drive in Founder Dashboard.' : 'Try clearing your search, location, or #tag filter.'}</p>
          ${(this.state.query || this.state.activeTag || this.state.activeLocation) ? `<button class="btn btn-secondary btn-sm" onclick="OJ_STORE.clearFilters()">Reset Filters</button>` : ''}
        </div>`;
      return;
    }

    if (this.state.tab === 'feed') {
      const likes = this.getSavedSet('oj_liked_posts');
      const saves = this.getSavedSet('oj_saved_posts');
      area.innerHTML = locRow + tagsRow + activeBar + `
        <div class="ig-feed">
          ${filtered.map(it => {
            const key = it.kind + ':' + it.id;
            const liked = likes.has(key);
            const saved = saves.has(key);
            return `
              <article class="ig-post">
                <div class="ig-post-head">
                  <div class="flex items-center gap-1" style="min-width:0;">
                    <img src="./icons/logo.svg?v=4" alt="OJ" style="width:30px;height:30px;flex-shrink:0;">
                    <div style="min-width:0;">
                      <strong style="font-size:0.88rem;display:block;line-height:1.15;">${OJ_APP.esc(it.title)}</strong>
                      <span style="font-size:0.72rem;color:var(--text-muted);">📍 ${OJ_APP.esc(it.location)}</span>
                    </div>
                  </div>
                  ${it.isFeatured ? `<span class="badge">Featured</span>` : ''}
                </div>
                <div class="ig-post-media" onclick="OJ_STORE.openPostModal('${OJ_APP.esc(key)}')">
                  ${it.imageUrl
                    ? `<img src="${OJ_APP.esc(it.imageUrl)}" alt="${OJ_APP.esc(it.title)}" loading="lazy">`
                    : `<div class="ig-post-placeholder"><span>${it.icon}</span><strong>${OJ_APP.esc(it.title)}</strong></div>`}
                </div>
                <div class="ig-post-actions">
                  <div class="flex items-center gap-2">
                    <button class="ig-act-btn ${liked ? 'is-liked' : ''}" onclick="OJ_STORE.toggleLike('${OJ_APP.esc(key)}', this)" aria-label="Like">${liked ? '♥' : '♡'}</button>
                    <a class="ig-act-btn" href="${OJ_APP.waLink(it.whatsappMessage)}" target="_blank" rel="noopener" aria-label="WhatsApp Enquiry">💬</a>
                    <button class="ig-act-btn" onclick="OJ_STORE.sharePost('${OJ_APP.esc(it.title)}','${OJ_APP.esc(it.slug || '')}')" aria-label="Share">↗</button>
                  </div>
                  <button class="ig-act-btn ${saved ? 'is-saved' : ''}" onclick="OJ_STORE.toggleBookmark('${OJ_APP.esc(key)}', this)" aria-label="Save">${saved ? '★' : '☆'}</button>
                </div>
                <div class="ig-post-body">
                  <p class="ig-post-caption"><strong>oj</strong> ${OJ_APP.esc(it.description)}</p>
                  <div class="ig-post-tags">
                    ${it.tags.slice(0, 5).map(t => `<button onclick="OJ_STORE.setTag('${OJ_APP.esc(t)}')">#${OJ_APP.esc(t)}</button>`).join(' ')}
                  </div>
                  <div class="flex flex-wrap gap-1 mt-1">
                    <a class="btn btn-emerald btn-sm" href="${OJ_APP.waLink(it.whatsappMessage)}" target="_blank" rel="noopener">Enquire on WhatsApp</a>
                    ${it.catalogueLink ? `<a class="btn btn-secondary btn-sm" href="${OJ_APP.esc(it.catalogueLink)}" target="_blank" rel="noopener">Catalogue PDF</a>` : ''}
                    ${it.instagramLink ? `<a class="btn btn-ghost btn-sm" href="${OJ_APP.esc(it.instagramLink)}" target="_blank" rel="noopener">Reels ↗</a>` : ''}
                  </div>
                </div>
              </article>`;
          }).join('')}
        </div>`;
      return;
    }

    // Grid & Media tabs
    area.innerHTML = locRow + tagsRow + activeBar + `
      <div class="ig-grid">
        ${filtered.map(it => {
          const key = it.kind + ':' + it.id;
          return `
            <div class="ig-tile" onclick="OJ_STORE.openPostModal('${OJ_APP.esc(key)}')">
              ${it.imageUrl ? `<img src="${OJ_APP.esc(it.imageUrl)}" alt="${OJ_APP.esc(it.title)}" loading="lazy">` : `<div class="ig-tile-icon">${it.icon}</div>`}
              ${it.isFeatured ? `<span class="ig-tile-badge">★</span>` : ''}
              <div class="ig-tile-overlay">
                <div class="ig-tile-title">${OJ_APP.esc(it.title)}</div>
                <div class="ig-tile-tags">📍 ${OJ_APP.esc(it.location)}</div>
              </div>
            </div>`;
        }).join('')}
      </div>`;
  },

  openPostModal(key) {
    const it = this._lastMap && this._lastMap[key];
    if (!it) return;
    const html = `
      <div>
        ${it.imageUrl
          ? `<img src="${OJ_APP.esc(it.imageUrl)}" alt="${OJ_APP.esc(it.title)}" style="width:100%;max-height:380px;object-fit:cover;border-radius:10px;margin-bottom:0.9rem;">`
          : `<div class="card-img-placeholder" style="height:200px;margin-bottom:0.9rem;"><span style="font-size:2.6rem;">${it.icon}</span><strong>${OJ_APP.esc(it.title)}</strong></div>`}
        <div class="flex items-center gap-1 mb-1" style="font-size:0.78rem;color:var(--text-muted);"><span>📍 ${OJ_APP.esc(it.location)}</span></div>
        <p style="color:var(--text-secondary);font-size:0.92rem;margin:0.4rem 0 0.85rem;">${OJ_APP.esc(it.description)}</p>
        ${it.tags.length ? `<div class="flex flex-wrap gap-1 mb-2">${it.tags.map(t => `<button class="ig-tag-chip" onclick="OJ_APP.closeModal();OJ_STORE.setTag('${OJ_APP.esc(t)}')">#${OJ_APP.esc(t)}</button>`).join('')}</div>` : ''}
        <div class="flex flex-wrap gap-1 mt-2">
          <a class="btn btn-emerald" href="${OJ_APP.waLink(it.whatsappMessage)}" target="_blank" rel="noopener">WhatsApp Enquiry</a>
          ${it.catalogueLink ? `<a class="btn btn-primary" href="${OJ_APP.esc(it.catalogueLink)}" target="_blank" rel="noopener">Open Catalogue</a>` : ''}
          ${it.instagramLink ? `<a class="btn btn-secondary" href="${OJ_APP.esc(it.instagramLink)}" target="_blank" rel="noopener">Instagram Reels</a>` : ''}
          <button class="btn btn-ghost" onclick="OJ_STORE.sharePost('${OJ_APP.esc(it.title)}','${OJ_APP.esc(it.slug || '')}')">Share</button>
        </div>
      </div>`;
    OJ_APP.openModal(it.title, html, [{ label: 'Close', className: 'btn-ghost', onClick: () => OJ_APP.closeModal() }]);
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
        <p class="text-muted mb-1">WhatsApp: <strong style="color:var(--text-primary);">${OJ_APP.esc(wa)}</strong></p>
        ${email ? `<p class="text-muted mb-1">Email: <strong>${OJ_APP.esc(email)}</strong></p>` : ''}
        ${addr ? `<p class="text-muted mb-1">Address: ${OJ_APP.esc(addr)}</p>` : ''}
        <form class="mt-2" onsubmit="event.preventDefault(); const msg='Hello OJ, Name: '+this.qname.value+' | Topic: '+this.qtopic.value+' | Message: '+this.qmsg.value; window.open(OJ_APP.waLink(msg),'_blank');">
          <div class="form-grid">
            <div class="form-group"><input class="form-control" name="qname" placeholder="Your Name" required></div>
            <div class="form-group"><input class="form-control" name="qtopic" placeholder="Service / City / Tag" required></div>
            <div class="form-group full"><textarea class="form-control" name="qmsg" placeholder="Write your message…" required></textarea></div>
          </div>
          <button class="btn btn-emerald btn-sm" type="submit">Send via WhatsApp</button>
        </form>
      </div>
      <details class="ig-collapse">
        <summary>Expansion Roadmap (Phase 1 – Phase 5)</summary>
        <div class="phase-grid mt-2">
          ${window.OJ_DATA.phases.map(ph => `<div class="phase-card"><span class="badge">${OJ_APP.esc(ph.code)}</span><h4>${OJ_APP.esc(ph.title)}</h4><ul>${ph.items.map(it => `<li>${OJ_APP.esc(it)}</li>`).join('')}</ul></div>`).join('')}
        </div>
      </details>
      <details class="ig-collapse">
        <summary>Internal Departments (16)</summary>
        <div class="mt-2" style="display:flex;flex-wrap:wrap;gap:0.4rem;">
          ${((OJ_APP.state.publicData && OJ_APP.state.publicData.departments) || []).map(d => `<span class="badge">${OJ_APP.esc(d.name)}</span>`).join('')}
        </div>
      </details>`;
  },

  openPortalMenu() {
    OJ_APP.openModal('OJ Menu', `
      <div class="ig-menu-list">
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_PWA.triggerInstall()"><span>Download OJ App (Android)</span><span>→</span></button>
        <a class="ig-menu-item" href="${OJ_APP.waLink()}" target="_blank" rel="noopener"><span>WhatsApp (${OJ_APP.esc(OJ_APP.getContent('whatsapp_number', '6005753920'))})</span><span>↗</span></a>
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_STORE.setTab('about')"><span>About OJ & Contact</span><span>→</span></button>
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_APP.navigate('staff-login')"><span>Staff Login</span><span>→</span></button>
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_APP.navigate('founder-login')"><span>Founder Login</span><span>→</span></button>
      </div>`, [{ label: 'Close', className: 'btn-ghost', onClick: () => OJ_APP.closeModal() }], 'modal-sm');
  }
};
