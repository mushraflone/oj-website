/**
 * OJ — Orb Nexus JobNst v2.0
 * Multi-Profile Instagram-Style Platform:
 * - True Home Feed (only posts from followed @profiles; smart Discover card on first visit)
 * - Dedicated Profiles (#/@handle) + Shareable Catalogues (#catalog/@handle)
 * - Dedicated Multi-Image Post Galleries (#post/<id>) with carousel & share links
 * - Real Instagram Search (#search) with grouped autocomplete + Recent Searches
 * - Compact Location / Near Me selector
 * - Book / Order Now flow saved directly to Google Sheets + My Bookings
 * - Desktop Left Icon Rail + Right Suggestions + Mobile 5-Icon Bottom Bar
 */
window.OJ_STORE = {
  state: {
    route: 'home',        // home | search | explore | businesses | saved | profile | user-profile | catalog | post
    handle: '',
    postId: '',
    query: '',
    activeLocation: '',
    userCity: '',
    bizTab: 'customer',   // customer | all
    savedTab: 'posts',    // posts | bookings
    profileTab: 'posts',  // posts | about
    carouselIdx: {}       // postId -> active slide index
  },

  HIDDEN_INTERNAL_SUBS: [
    'marketing & advertising',
    'public relations & outreach',
    'sales & customer acquisition',
    'brand & creative promotion',
    'promotion analysis'
  ],

  FLAGSHIP_HANDLES: ['ojkhandarutsavhub', 'ojhome', 'ojprintstudio', 'ojtiffin', 'ojmotocare'],

  ICONS: {
    'khandar': '🏔️', 'home': '🏠', 'real estate': '🏘️', 'apartments': '🏢',
    'nursery': '🌱', 'laundry': '🧺', 'travel': '✈️', 'print': '🖨️',
    'photo': '📸', 'content': '🎬', 'tiffin': '🍱', 'arabian': '🍽️',
    'agro': '🌾', 'wholesales': '📦', 'farming': '🚜', 'moto': '🏍️',
    'bookings': '🚗', 'coordination': '🚚', 'crypto': '🪙', 'share': '📈',
    'online trading': '💹'
  },

  pickIcon(name) {
    const low = String(name || '').toLowerCase();
    for (const [k, ico] of Object.entries(this.ICONS)) if (low.includes(k)) return ico;
    return '◆';
  },

  slugHandle(name) {
    return String(name || 'oj').toLowerCase().replace(/[^a-z0-9]+/g, '') || 'oj';
  },

  getLS(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  },
  setLS(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  },

  getFollows() { return new Set(this.getLS('oj_follows_v2', [])); },
  isFollowing(handle) { return this.getFollows().has(handle); },
  toggleFollow(handle, rerender) {
    const h = String(handle || '').toLowerCase().replace(/^@/, '');
    const set = this.getFollows();
    let nowFollowing = false;
    if (set.has(h)) set.delete(h); else { set.add(h); nowFollowing = true; }
    this.setLS('oj_follows_v2', Array.from(set));
    OJ_APP.toast(nowFollowing ? `Following @${h}` : `Unfollowed @${h}`, 'info');
    if (rerender !== false) this.renderCurrent();
  },

  getRecentSearches() { return this.getLS('oj_recent_searches', []); },
  saveRecentSearch(q) {
    const clean = String(q || '').trim();
    if (clean.length < 2) return;
    const list = [clean].concat(this.getRecentSearches().filter(x => x.toLowerCase() !== clean.toLowerCase())).slice(0, 6);
    this.setLS('oj_recent_searches', list);
  },
  clearRecentSearches() { this.setLS('oj_recent_searches', []); this.renderSearchContent(); },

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

  // ------------------------------------------------------------------
  // UNIFIED DATA MODEL: PROFILES (@handle) & POSTS
  // ------------------------------------------------------------------
  buildDirectory() {
    const pd = OJ_APP.state.publicData || { departments: [], subdepartments: [], services: [], images: [], posts: [] };
    const subMap = {};
    (pd.subdepartments || []).forEach(s => { subMap[s.id] = s; });

    const profilesMap = {};

    // Always include official umbrella @oj profile
    profilesMap['oj'] = {
      handle: 'oj',
      name: OJ_APP.getContent('company_full_name', 'Orb Nexus JobNst'),
      bio: OJ_APP.getContent('company_concept', window.OJ_DATA.company.concept),
      location: 'Global',
      avatarUrl: './icons/logo.svg?v=4',
      isSvgAvatar: true,
      icon: 'OJ',
      catalogueLink: OJ_APP.getContent('catalogue_main', ''),
      instagramLink: OJ_APP.getContent('instagram_main', ''),
      whatsappNumber: OJ_APP.getContent('whatsapp_number', '6005753920'),
      isFlagship: false,
      isVerified: true
    };

    // Build customer-facing profile for every non-internal service/subdepartment
    (pd.services || []).forEach(s => {
      if (this.HIDDEN_INTERNAL_SUBS.includes(String(s.name || '').toLowerCase().trim())) return;
      const sub = subMap[s.subdepartmentId] || {};
      const handle = String(s.handle || this.slugHandle(s.name)).toLowerCase().replace(/[^a-z0-9_]/g, '');
      const loc = s.location || sub.area || (handle.includes('khandar') ? 'Jammu & Kashmir' : (handle === 'ojhome' ? 'Global' : 'All Locations'));
      const imgUrl = OJ_APP.normalizeImgUrl(s.imageUrl || sub.imageUrl || '');
      profilesMap[handle] = {
        handle,
        name: s.name,
        bio: s.description || `Official OJ profile for ${s.name}.`,
        location: loc,
        avatarUrl: imgUrl,
        icon: this.pickIcon(s.name),
        catalogueLink: s.catalogueLink || OJ_APP.getContent('catalogue_main', ''),
        instagramLink: s.instagramLink || OJ_APP.getContent('instagram_main', ''),
        whatsappNumber: OJ_APP.getContent('whatsapp_number', '6005753920'),
        isFlagship: !!s.isFeatured || this.FLAGSHIP_HANDLES.includes(handle),
        isVerified: true
      };
    });

    const posts = [];

    // 1. Explicit published Posts (multi-image carousel) from Founder Post Studio
    (pd.posts || []).forEach(p => {
      const h = String(p.handle || 'oj').toLowerCase().replace(/^@/, '');
      const prof = profilesMap[h] || profilesMap['oj'];
      const imgs = (Array.isArray(p.images) ? p.images : []).map(u => OJ_APP.normalizeImgUrl(u)).filter(Boolean);
      const tags = this.parseTags(p.tags, [p.title, p.caption, prof.name, p.department, p.category]);
      posts.push({
        id: String(p.id),
        sku: p.sku || String(p.id),
        source: 'post',
        handle: prof.handle,
        profileName: p.profileName || prof.name,
        department: p.department || '',
        category: p.category || '',
        profileAvatar: prof.avatarUrl,
        profileIcon: prof.icon,
        title: p.title,
        caption: p.caption || p.title,
        images: imgs,
        tags,
        location: p.location || prof.location || 'All Locations',
        mrp: Number(p.mrp) || 0,
        sellingPrice: Number(p.sellingPrice) || 0,
        discountPercent: Number(p.discountPercent) || 0,
        priceLabel: p.priceLabel || '',
        stockQty: (p.stockQty === null || p.stockQty === undefined || p.stockQty === '') ? null : Number(p.stockQty),
        unit: p.unit || 'pcs',
        colors: String(p.colors || '').split(',').map(s => s.trim()).filter(Boolean),
        sizes: String(p.sizes || '').split(',').map(s => s.trim()).filter(Boolean),
        attributes: Array.isArray(p.attributes) ? p.attributes : [],
        inquiryOnly: !!p.inquiryOnly,
        catalogueLink: p.catalogueLink || prof.catalogueLink || '',
        instagramLink: p.instagramLink || prof.instagramLink || '',
        whatsappNumber: p.whatsappNumber || prof.whatsappNumber || '6005753920',
        callNumber: p.callNumber || p.whatsappNumber || prof.whatsappNumber || '6005753920',
        isFeatured: !!p.isFeatured,
        createdAt: p.createdAt || '',
        searchBlob: `${p.title} ${p.caption} ${prof.name} @${prof.handle} ${p.department || ''} ${p.category || ''} ${p.location || ''} ${p.colors || ''} ${p.sizes || ''} ${tags.join(' ')}`.toLowerCase()
      });
    });

    // 2. Drive-synced Website Images (gallery / homepage / service / department)
    (pd.images || [])
      .filter(i => String(i['Category'] || '').toLowerCase() !== 'logo' && String(i['Is Active'] || 'TRUE').toUpperCase() !== 'FALSE')
      .forEach(i => {
        const title = String(i['Title'] || 'OJ Update');
        const imgUrl = OJ_APP.normalizeImgUrl(i['Image URL'] || '');
        if (!imgUrl) return;
        const cat = String(i['Category'] || 'gallery').toLowerCase();
        // Match image to a profile if filename/tags mention one
        let matched = profilesMap['oj'];
        const normTitle = title.toLowerCase().replace(/[^a-z0-9]/g, '');
        Object.values(profilesMap).forEach(pr => {
          if (pr.handle === 'oj') return;
          const shortKey = pr.handle.replace(/^oj/, '');
          if (shortKey.length >= 4 && normTitle.includes(shortKey)) matched = pr;
        });
        const tags = this.parseTags(i['Tags'], [title, i['Alt Text'], cat, matched.name]);
        posts.push({
          id: String(i['Image ID'] || this.slugHandle(title)),
          source: 'media',
          handle: matched.handle,
          profileName: matched.name,
          profileAvatar: matched.avatarUrl,
          profileIcon: matched.icon,
          title,
          caption: (i['Alt Text'] && i['Alt Text'] !== title) ? i['Alt Text'] : `${title} — shared by @${matched.handle}.`,
          images: [imgUrl],
          tags,
          location: i['Location'] || matched.location || 'All Locations',
          priceLabel: '',
          catalogueLink: matched.catalogueLink || '',
          instagramLink: matched.instagramLink || '',
          whatsappNumber: matched.whatsappNumber || '6005753920',
          isFeatured: cat === 'homepage',
          createdAt: i['Created At'] || '',
          searchBlob: `${title} ${matched.name} @${matched.handle} ${cat} ${i['Location'] || ''} ${tags.join(' ')}`.toLowerCase()
        });
      });

    // No fake/placeholder auto-generated business posts — only REAL published Posts & real Drive Media!
    const profiles = Object.values(profilesMap);
    return { profiles, profilesMap, posts };
  },

  shareUrl(pathHash) {
    return `${location.origin}${location.pathname}${pathHash}`;
  },

  async copyLink(pathHash, label) {
    const url = this.shareUrl(pathHash);
    try {
      if (navigator.share) {
        await navigator.share({ title: `OJ — ${label}`, url });
      } else {
        await navigator.clipboard.writeText(url);
        OJ_APP.toast('Share link copied!', 'success');
      }
    } catch (e) {
      try { await navigator.clipboard.writeText(url); OJ_APP.toast('Share link copied!', 'success'); } catch (e2) { OJ_APP.toast(url, 'info'); }
    }
  },

  // ------------------------------------------------------------------
  // ROUTING HELPERS
  // ------------------------------------------------------------------
  go(route, extra) {
    extra = extra || {};
    this.state.route = route;
    if (route === 'user-profile') {
      this.state.handle = String(extra.handle || 'oj').toLowerCase().replace(/^@/, '');
      location.hash = '#/@' + this.state.handle;
    } else if (route === 'catalog') {
      this.state.handle = String(extra.handle || 'oj').toLowerCase().replace(/^@/, '');
      location.hash = '#catalog/@' + this.state.handle;
    } else if (route === 'post') {
      this.state.postId = String(extra.postId || '');
      location.hash = '#post/' + this.state.postId;
    } else {
      location.hash = '#' + route;
    }
    this.renderCurrent();
    window.scrollTo({ top: 0, behavior: 'instant' });
  },

  parseHashRoute(h) {
    const clean = String(h || 'home').replace(/^#/, '');
    if (clean.startsWith('/@')) {
      this.state.route = 'user-profile';
      this.state.handle = clean.slice(2).toLowerCase();
      return true;
    }
    if (clean.startsWith('catalog/@')) {
      this.state.route = 'catalog';
      this.state.handle = clean.slice(9).toLowerCase();
      return true;
    }
    if (clean.startsWith('post/')) {
      this.state.route = 'post';
      this.state.postId = clean.slice(5);
      return true;
    }
    if (clean.startsWith('service/')) {
      const slug = clean.slice(8).replace(/-/g, '');
      this.state.route = 'user-profile';
      this.state.handle = slug;
      return true;
    }
    if (['home', 'search', 'explore', 'businesses', 'saved', 'profile'].includes(clean)) {
      this.state.route = clean;
      return true;
    }
    if (clean === 'about' || clean === 'contact') {
      this.state.route = 'profile';
      this.state.profileTab = 'about';
      return true;
    }
    if (clean === 'gallery') {
      this.state.route = 'explore';
      return true;
    }
    if (clean === 'departments' || clean === 'services') {
      this.state.route = 'businesses';
      return true;
    }
    return false;
  },

  // ------------------------------------------------------------------
  // SHELL: Desktop Left Rail + Center + Right Suggestions + Mobile Bottom Bar
  // ------------------------------------------------------------------
  renderShell(root) {
    if (!root) return;
    const { profiles, profilesMap, posts } = this.buildDirectory();
    this._dir = { profiles, profilesMap, posts };
    this._postMap = {};
    posts.forEach(p => { this._postMap[p.id] = p; });

    const r = this.state.route;
    const isWide = ['explore', 'profile', 'user-profile', 'catalog', 'businesses', 'saved'].includes(r);
    const follows = this.getFollows();
    const suggested = profiles.filter(p => p.handle !== 'oj' && !follows.has(p.handle))
      .sort((a, b) => (b.isFlagship ? 1 : 0) - (a.isFlagship ? 1 : 0))
      .slice(0, 5);

    const navItems = [
      { id: 'home', ico: '⌂', label: 'Home' },
      { id: 'search', ico: '⌕', label: 'Search' },
      { id: 'explore', ico: '▦', label: 'Explore' },
      { id: 'businesses', ico: '◈', label: 'Businesses' },
      { id: 'saved', ico: '☆', label: 'Saved' },
      { id: 'profile', ico: '◉', label: 'Profile' }
    ];

    const mode = window.OJ_API.getMode();
    const banner = mode === 'local' ? `<div class="mode-banner">Local Preview Mode — Connect GAS URL in Founder Settings for live Sheets & Drive.</div>` : '';

    root.innerHTML = `
      ${banner}
      <div class="ig-app">
        <aside class="ig-rail" aria-label="Main navigation">
          <div>
            <div class="ig-rail-brand">
              <div class="brand" onclick="OJ_STORE.go('home')">
                <img class="brand-logo" src="./icons/logo.svg?v=4" alt="OJ">
                <div class="brand-text"><strong>OJ</strong><span>Orb Nexus JobNst</span></div>
              </div>
            </div>
            <nav class="ig-rail-nav">
              ${navItems.map(n => `
                <button class="ig-rail-item ${r === n.id ? 'active' : ''}" onclick="OJ_STORE.go('${n.id}')">
                  <span class="ig-rail-ico">${n.ico}</span><span>${n.label}</span>
                </button>`).join('')}
              <a class="ig-rail-item" href="${OJ_APP.waLink()}" target="_blank" rel="noopener">
                <span class="ig-rail-ico">✆</span><span>WhatsApp</span>
              </a>
            </nav>
          </div>
          <div class="ig-rail-foot">
            <button class="ig-rail-item" data-pwa-install onclick="OJ_PWA.triggerInstall()">
              <span class="ig-rail-ico">↓</span><span>Install App</span>
            </button>
            <button class="ig-rail-item" onclick="OJ_STORE.openPortalMenu()">
              <span class="ig-rail-ico">☰</span><span>Menu</span>
            </button>
          </div>
        </aside>

        <div style="flex:1;min-width:0;display:flex;flex-direction:column;">
          <header class="ig-mobile-top">
            <div class="brand" onclick="OJ_STORE.go('home')">
              <img class="brand-logo" style="width:32px;height:32px;" src="./icons/logo.svg?v=4" alt="OJ">
              <div class="brand-text"><strong style="font-size:1rem;">OJ</strong></div>
            </div>
            <button class="ig-icon-btn" onclick="OJ_STORE.openPortalMenu()" aria-label="Menu">☰</button>
          </header>

          <div class="ig-main-wrap">
            <main class="ig-center ${isWide ? 'wide' : ''}" id="oj-store-main"></main>
            ${r === 'home' ? `
              <aside class="ig-right-rail">
                <div class="card mb-2" style="padding:1rem;">
                  <div class="flex justify-between items-center mb-1">
                    <span class="text-muted" style="font-size:0.78rem;font-weight:700;">Suggested OJ Profiles</span>
                    <button style="background:none;border:none;color:#f5f5f5;font-size:0.74rem;font-weight:700;cursor:pointer;" onclick="OJ_STORE.go('businesses')">See All</button>
                  </div>
                  ${suggested.length ? suggested.map(p => this.renderProfileRow(p)).join('') : `<p class="text-muted mb-0" style="font-size:0.8rem;">You are following all suggested profiles.</p>`}
                </div>
                <div class="card" style="padding:1rem;">
                  <strong style="font-size:0.84rem;display:block;margin-bottom:0.25rem;">Get the OJ Android App</strong>
                  <p class="text-muted" style="font-size:0.76rem;margin:0 0 0.7rem;">Install OJ directly from Chrome — no APK or Play Store needed.</p>
                  <button class="btn btn-primary btn-sm w-full" data-pwa-install onclick="OJ_PWA.triggerInstall()">Download OJ App</button>
                </div>
              </aside>` : ''}
          </div>
        </div>

        <nav class="ig-bottom-nav" aria-label="Mobile navigation">
          <button class="ig-bnav-btn ${r === 'home' ? 'active' : ''}" onclick="OJ_STORE.go('home')"><span class="ico">⌂</span><span>Home</span></button>
          <button class="ig-bnav-btn ${r === 'search' ? 'active' : ''}" onclick="OJ_STORE.go('search')"><span class="ico">⌕</span><span>Search</span></button>
          <button class="ig-bnav-btn ${r === 'explore' ? 'active' : ''}" onclick="OJ_STORE.go('explore')"><span class="ico">▦</span><span>Explore</span></button>
          <button class="ig-bnav-btn ${r === 'saved' ? 'active' : ''}" onclick="OJ_STORE.go('saved')"><span class="ico">☆</span><span>Saved</span></button>
          <button class="ig-bnav-btn ${r === 'profile' ? 'active' : ''}" onclick="OJ_STORE.go('profile')"><span class="ico">◉</span><span>Profile</span></button>
        </nav>
      </div>`;

    this.renderCurrent();
    window.OJ_PWA.updateButtons();
  },

  renderCurrent() {
    const main = document.getElementById('oj-store-main');
    if (!main) return;
    const r = this.state.route;
    if (r === 'home') this.renderHome(main);
    else if (r === 'search') this.renderSearch(main);
    else if (r === 'explore') this.renderExplore(main);
    else if (r === 'businesses') this.renderBusinesses(main);
    else if (r === 'saved') this.renderSaved(main);
    else if (r === 'profile') this.renderAccountTab(main);
    else if (r === 'user-profile') this.renderProfile(main, this.state.handle);
    else if (r === 'catalog') this.renderCatalog(main, this.state.handle);
    else if (r === 'post') this.renderPostPage(main, this.state.postId);
    else this.renderHome(main);
  },

  renderLocationDropdown() {
    const { posts } = this._dir || this.buildDirectory();
    const locs = Array.from(new Set(posts.map(p => p.location).filter(l => l && l !== 'All Locations')));
    const cur = this.state.activeLocation;
    return `
      <div class="loc-select-wrap">
        <span style="font-size:0.75rem;">📍</span>
        <select class="loc-select" aria-label="Filter by location" onchange="OJ_STORE.onLocationChange(this.value)">
          <option value="" ${!cur ? 'selected' : ''}>All Locations</option>
          <option value="near" ${cur === 'near' ? 'selected' : ''}>${this.state.userCity ? OJ_APP.esc(this.state.userCity) : 'Near Me'}</option>
          ${locs.map(l => `<option value="${OJ_APP.esc(l)}" ${cur === l ? 'selected' : ''}>${OJ_APP.esc(l)}</option>`).join('')}
        </select>
      </div>`;
  },

  onLocationChange(val) {
    if (val === 'near') {
      if (!navigator.geolocation) return OJ_APP.toast('GPS unavailable — pick a location manually.', 'info');
      OJ_APP.toast('Detecting your city/state…', 'info');
      navigator.geolocation.getCurrentPosition(async (pos) => {
        try {
          const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}&zoom=8`);
          const data = await r.json();
          const a = data.address || {};
          this.state.userCity = a.state || a.city || a.county || '';
          this.state.activeLocation = this.state.userCity ? 'near' : '';
          OJ_APP.toast(this.state.userCity ? `Prioritizing ${this.state.userCity}` : 'Showing all locations.', 'success');
        } catch (e) { OJ_APP.toast('Could not detect city.', 'info'); }
        this.renderCurrent();
      }, () => OJ_APP.toast('Location permission declined.', 'info'));
      return;
    }
    this.state.activeLocation = val;
    this.renderCurrent();
  },

  filterByLocation(list) {
    const loc = String(this.state.activeLocation || '').toLowerCase();
    if (!loc) return list;
    if (loc === 'near' && this.state.userCity) {
      const c = this.state.userCity.toLowerCase();
      return list.slice().sort((a, b) => ((b.searchBlob.includes(c) ? 1 : 0) - (a.searchBlob.includes(c) ? 1 : 0)));
    }
    if (loc === 'near') return list;
    return list.filter(p => {
      const pl = String(p.location || '').toLowerCase();
      return pl === loc || pl === 'global';
    });
  },

  // ------------------------------------------------------------------
  // HOME: FOLLOWING-ONLY FEED (No profile clutter!)
  // ------------------------------------------------------------------
  renderHome(main) {
    const { profiles, posts } = this._dir;
    const follows = this.getFollows();
    const followedProfiles = profiles.filter(p => follows.has(p.handle));
    const storyProfiles = followedProfiles.length
      ? followedProfiles
      : profiles.filter(p => p.isFlagship).slice(0, 7);

    const storiesHtml = `
      <div class="ig-stories">
        ${storyProfiles.map(p => `
          <button class="ig-story" onclick="OJ_STORE.go('user-profile',{handle:'${OJ_APP.esc(p.handle)}'})">
            <div class="ig-story-ring ${followedProfiles.length ? '' : 'dim'}">
              <div class="ig-story-inner">
                ${p.avatarUrl ? `<img src="${OJ_APP.esc(p.avatarUrl)}" alt="${OJ_APP.esc(p.name)}">` : p.icon}
              </div>
            </div>
            <span class="ig-story-label">${OJ_APP.esc(p.name.replace(/^OJ\s+/i, ''))}</span>
          </button>`).join('')}
      </div>`;

    const feedHeader = `
      <div class="feed-topbar">
        <span style="font-size:0.86rem;font-weight:700;">${follows.size ? `Following (${follows.size})` : 'Home'}</span>
        ${OJ_APP.state.workspace && (OJ_APP.state.workspace.user.roleCode === 'FOUNDER' || OJ_APP.can('website', 'add'))
          ? `<button class="btn btn-primary btn-sm" onclick="OJ_MGMT.openPostStudioModal()">+ Post</button>` : ''}
      </div>`;

    // Show clean honest empty state if no real posts exist yet
    if (posts.length === 0) {
      const canPost = OJ_APP.state.workspace && (OJ_APP.state.workspace.user.roleCode === 'FOUNDER' || OJ_APP.can('website', 'add'));
      main.innerHTML = feedHeader + `
        <div class="card empty-state" style="padding:3rem 1.4rem;">
          <div class="empty-icon">📷</div>
          <h4>No products posted yet</h4>
          <p>Real products, offers, and updates posted by OJ staff will appear right here — no fake placeholders.</p>
          ${canPost
            ? `<button class="btn btn-primary btn-sm" onclick="OJ_MGMT.openPostStudioModal()">+ Post Your First Product</button>`
            : `<button class="btn btn-secondary btn-sm" onclick="OJ_STORE.go('businesses')">Browse OJ Businesses</button>`}
        </div>`;
      return;
    }

    if (follows.size === 0) {
      const feedPosts = this.filterByLocation(posts);
      main.innerHTML = feedHeader + storiesHtml + `<div class="ig-feed">${feedPosts.map(p => this.renderPostCard(p)).join('')}</div>`;
      return;
    }

    const feedPosts = this.filterByLocation(posts.filter(p => follows.has(p.handle)));
    main.innerHTML = feedHeader + storiesHtml + (feedPosts.length
      ? `<div class="ig-feed">${feedPosts.map(p => this.renderPostCard(p)).join('')}</div>`
      : `<div class="card empty-state"><h4>No posts match this location</h4><p>Switch Location to All Locations or follow more OJ profiles.</p><button class="btn btn-secondary btn-sm" onclick="OJ_STORE.go('explore')">Explore All</button></div>`);
  },

  renderProfileRow(p) {
    const following = this.isFollowing(p.handle);
    return `
      <div class="prof-row">
        <div class="prof-row-main" onclick="OJ_STORE.go('user-profile',{handle:'${OJ_APP.esc(p.handle)}'})">
          <div class="ig-mini-avatar">${p.avatarUrl ? `<img src="${OJ_APP.esc(p.avatarUrl)}" alt="${OJ_APP.esc(p.name)}">` : p.icon}</div>
          <div style="min-width:0;">
            <span class="prof-row-title">${OJ_APP.esc(p.name)}</span>
            <span class="prof-row-sub">@${OJ_APP.esc(p.handle)}${p.location && p.location !== 'All Locations' ? ' · ' + OJ_APP.esc(p.location) : ''}</span>
          </div>
        </div>
        <button class="btn-follow ${following ? 'following' : ''}" onclick="event.stopPropagation();OJ_STORE.toggleFollow('${OJ_APP.esc(p.handle)}')">${following ? 'Following' : 'Follow'}</button>
      </div>`;
  },

  _selectedVariant: {},

  pickVariant(postId, kind, val, btn) {
    this._selectedVariant[postId] = this._selectedVariant[postId] || {};
    this._selectedVariant[postId][kind] = val;
    if (btn && btn.parentElement) {
      btn.parentElement.querySelectorAll('button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    }
  },

  renderPostCard(p) {
    const likes = new Set(this.getLS('oj_liked_posts', []));
    const saves = new Set(this.getLS('oj_saved_posts', []));
    const liked = likes.has(p.id);
    const saved = saves.has(p.id);
    const idx = this.state.carouselIdx[p.id] || 0;
    const imgCount = p.images.length;
    const activeImg = imgCount ? p.images[idx % imgCount] : '';
    const sel = this._selectedVariant[p.id] || {};
    const outOfStock = (p.stockQty === 0);
    const lowStock = (p.stockQty !== null && p.stockQty > 0 && p.stockQty <= 5);
    const waNum = String(p.whatsappNumber || '6005753920').replace(/\D+/g, '');
    const callNum = String(p.callNumber || p.whatsappNumber || '6005753920').replace(/[^\d+]/g, '');
    const waFull = waNum.length === 10 ? '91' + waNum : waNum;
    const waMsg = `Hello OJ, I'm interested in ${p.title}${p.sku ? ' [' + p.sku + ']' : ''}${sel.color ? ' | Color: ' + sel.color : ''}${sel.size ? ' | Size: ' + sel.size : ''}${p.sellingPrice > 0 ? ' | Price: ₹' + p.sellingPrice : ''} (${this.shareUrl('#post/' + p.id)})`;

    return `
      <article class="ig-post">
        <div class="ig-post-head">
          <div class="ig-post-author" onclick="OJ_STORE.go('user-profile',{handle:'${OJ_APP.esc(p.handle)}'})">
            <div class="ig-mini-avatar">${p.profileAvatar ? `<img src="${OJ_APP.esc(p.profileAvatar)}" alt="${OJ_APP.esc(p.profileName)}">` : p.profileIcon}</div>
            <div style="min-width:0;">
              <strong style="font-size:0.86rem;display:block;line-height:1.15;">@${OJ_APP.esc(p.handle)}</strong>
              <span style="font-size:0.71rem;color:var(--text-muted);">${OJ_APP.esc(p.location)}</span>
            </div>
          </div>
          <button class="btn btn-ghost btn-sm" onclick="OJ_STORE.copyLink('#post/${OJ_APP.esc(p.id)}','${OJ_APP.esc(p.title)}')">↗ Share</button>
        </div>

        <div class="ig-post-media" onclick="OJ_STORE.go('post',{postId:'${OJ_APP.esc(p.id)}'})">
          ${activeImg ? `<img id="car-img-${OJ_APP.esc(p.id)}" src="${OJ_APP.esc(activeImg)}" alt="${OJ_APP.esc(p.title)}" loading="lazy">`
            : `<div class="ig-post-placeholder"><span>${p.profileIcon}</span><strong>${OJ_APP.esc(p.title)}</strong></div>`}
          ${imgCount > 1 ? `
            <span class="ig-car-count" id="car-cnt-${OJ_APP.esc(p.id)}">${(idx % imgCount) + 1}/${imgCount}</span>
            <button class="ig-car-btn prev" onclick="event.stopPropagation();OJ_STORE.stepCarousel('${OJ_APP.esc(p.id)}',-1)">‹</button>
            <button class="ig-car-btn next" onclick="event.stopPropagation();OJ_STORE.stepCarousel('${OJ_APP.esc(p.id)}',1)">›</button>` : ''}
        </div>

        <div class="ig-post-actions">
          <div class="flex items-center gap-2">
            <button class="ig-act-btn ${liked ? 'is-liked' : ''}" onclick="OJ_STORE.toggleLike('${OJ_APP.esc(p.id)}',this)" aria-label="Like">${liked ? '♥' : '♡'}</button>
            <button class="ig-act-btn" onclick="OJ_STORE.openBookingModal('${OJ_APP.esc(p.id)}')" aria-label="Buy / Order">🛒</button>
            <button class="ig-act-btn" onclick="OJ_STORE.copyLink('#post/${OJ_APP.esc(p.id)}','${OJ_APP.esc(p.title)}')" aria-label="Share">↗</button>
          </div>
          <button class="ig-act-btn ${saved ? 'is-saved' : ''}" onclick="OJ_STORE.toggleSave('${OJ_APP.esc(p.id)}',this)" aria-label="Save">${saved ? '★' : '☆'}</button>
        </div>

        <div class="ig-post-body">
          <div class="flex justify-between items-center flex-wrap gap-1 mb-1">
            <strong style="font-size:0.96rem;">${OJ_APP.esc(p.title)}</strong>
            ${outOfStock ? `<span class="badge badge-rose">Out of Stock</span>` : (lowStock ? `<span class="badge badge-amber">Only ${p.stockQty} left</span>` : (p.stockQty !== null ? `<span class="badge badge-emerald">In Stock</span>` : ''))}
          </div>

          ${p.inquiryOnly ? `<div class="text-muted mb-1" style="font-size:0.84rem;font-weight:600;">Price on Request</div>`
            : (p.sellingPrice > 0 ? `<div class="flex items-center flex-wrap gap-1 mb-1">
                <strong style="font-size:1.12rem;color:#ffffff;">₹${Number(p.sellingPrice).toLocaleString('en-IN')}</strong>
                <span class="text-muted" style="font-size:0.78rem;">/ ${OJ_APP.esc(p.unit || 'pcs')}</span>
                ${p.mrp > p.sellingPrice ? `<span style="text-decoration:line-through;color:#737373;font-size:0.84rem;">₹${Number(p.mrp).toLocaleString('en-IN')}</span>` : ''}
                ${p.discountPercent > 0 ? `<span class="badge badge-emerald">${p.discountPercent}% OFF</span>` : ''}
              </div>` : '')}

          <p class="ig-post-caption"><strong>@${OJ_APP.esc(p.handle)}</strong> ${OJ_APP.esc(p.caption)}</p>

          ${Array.isArray(p.colors) && p.colors.length ? `<div class="attr-grid"><span style="font-size:0.74rem;color:#737373;align-self:center;">Color:</span>${p.colors.map(c => `<button type="button" class="ig-tag-chip ${sel.color === c ? 'active' : ''}" onclick="OJ_STORE.pickVariant('${OJ_APP.esc(p.id)}','color','${OJ_APP.esc(c)}',this)">${OJ_APP.esc(c)}</button>`).join('')}</div>` : ''}
          ${Array.isArray(p.sizes) && p.sizes.length ? `<div class="attr-grid"><span style="font-size:0.74rem;color:#737373;align-self:center;">Size:</span>${p.sizes.map(s => `<button type="button" class="ig-tag-chip ${sel.size === s ? 'active' : ''}" onclick="OJ_STORE.pickVariant('${OJ_APP.esc(p.id)}','size','${OJ_APP.esc(s)}',this)">${OJ_APP.esc(s)}</button>`).join('')}</div>` : ''}
          ${Array.isArray(p.attributes) && p.attributes.length ? `<div class="attr-grid">${p.attributes.map(a => `<span class="attr-pill"><span>${OJ_APP.esc(a.key)}:</span> ${OJ_APP.esc(a.value)}</span>`).join('')}</div>` : ''}

          <div class="ig-post-tags">${p.tags.slice(0, 5).map(t => `<button onclick="OJ_STORE.searchTag('${OJ_APP.esc(t)}')">#${OJ_APP.esc(t)}</button>`).join('')}</div>

          <div class="flex flex-wrap gap-1 mt-1">
            <button class="btn btn-primary btn-sm" ${outOfStock ? 'disabled' : ''} onclick="OJ_STORE.openBookingModal('${OJ_APP.esc(p.id)}')">${p.inquiryOnly ? 'Request Quote' : (outOfStock ? 'Out of Stock' : 'Buy / Order Now')}</button>
            <a class="btn btn-emerald btn-sm" href="https://wa.me/${waFull}?text=${encodeURIComponent(waMsg)}" target="_blank" rel="noopener">WhatsApp</a>
            <a class="btn btn-secondary btn-sm" href="tel:${OJ_APP.esc(callNum)}">Call</a>
            ${p.catalogueLink ? `<a class="btn btn-ghost btn-sm" href="${OJ_APP.esc(p.catalogueLink)}" target="_blank" rel="noopener">Catalogue</a>` : ''}
          </div>
        </div>
      </article>`;
  },

  stepCarousel(postId, delta) {
    const p = this._postMap && this._postMap[postId];
    if (!p || p.images.length < 2) return;
    const len = p.images.length;
    const next = ((this.state.carouselIdx[postId] || 0) + delta + len) % len;
    this.state.carouselIdx[postId] = next;
    const img = document.getElementById('car-img-' + postId);
    const cnt = document.getElementById('car-cnt-' + postId);
    if (img) img.src = p.images[next];
    if (cnt) cnt.textContent = `${next + 1}/${len}`;
  },

  toggleLike(id, btn) {
    const set = new Set(this.getLS('oj_liked_posts', []));
    const on = !set.has(id);
    if (on) set.add(id); else set.delete(id);
    this.setLS('oj_liked_posts', Array.from(set));
    btn.textContent = on ? '♥' : '♡';
    btn.classList.toggle('is-liked', on);
  },

  toggleSave(id, btn) {
    const set = new Set(this.getLS('oj_saved_posts', []));
    const on = !set.has(id);
    if (on) set.add(id); else set.delete(id);
    this.setLS('oj_saved_posts', Array.from(set));
    btn.textContent = on ? '★' : '☆';
    btn.classList.toggle('is-saved', on);
    OJ_APP.toast(on ? 'Saved! View anytime in Saved tab.' : 'Removed from Saved.', 'info');
  },

  searchTag(tag) {
    this.state.query = '#' + tag;
    this.go('search');
  },

  // ------------------------------------------------------------------
  // REAL INSTAGRAM SEARCH (Grouped Autocomplete + Recent Searches)
  // ------------------------------------------------------------------
  renderSearch(main) {
    main.innerHTML = `
      <div class="search-box-wrap">
        <span class="search-ico-l">⌕</span>
        <input id="oj-ig-search" class="search-input-lg" type="search" value="${OJ_APP.esc(this.state.query)}"
          placeholder="Search @profiles, services, #tags, locations…" autocomplete="off"
          oninput="OJ_STORE.state.query=this.value;document.getElementById('oj-search-clr').classList.toggle('hidden',!this.value);OJ_STORE.renderSearchContent();"
          onkeydown="if(event.key==='Enter'){OJ_STORE.saveRecentSearch(this.value);}">
        <button id="oj-search-clr" class="search-clr-r ${this.state.query ? '' : 'hidden'}" onclick="OJ_STORE.state.query='';document.getElementById('oj-ig-search').value='';this.classList.add('hidden');OJ_STORE.renderSearchContent();" aria-label="Clear">×</button>
      </div>
      <div id="oj-search-body"></div>`;
    this.renderSearchContent();
  },

  renderSearchContent() {
    const box = document.getElementById('oj-search-body');
    if (!box) return;
    const { profiles, posts } = this._dir;
    const qRaw = this.state.query.trim();
    const q = qRaw.toLowerCase().replace(/^[@#]/, '');

    if (!q) {
      const recents = this.getRecentSearches();
      box.innerHTML = `
        ${recents.length ? `
          <div class="search-results-panel">
            <div class="flex justify-between items-center mb-1">
              <span class="search-group-title" style="margin:0;">Recent</span>
              <button style="background:none;border:none;color:#7dd3fc;font-size:0.74rem;cursor:pointer;" onclick="OJ_STORE.clearRecentSearches()">Clear all</button>
            </div>
            <div class="flex flex-wrap gap-1 mt-1">
              ${recents.map(rc => `<button class="ig-tag-chip" onclick="OJ_STORE.state.query='${OJ_APP.esc(rc)}';document.getElementById('oj-ig-search').value='${OJ_APP.esc(rc)}';OJ_STORE.renderSearchContent();">${OJ_APP.esc(rc)}</button>`).join('')}
            </div>
          </div>` : ''}
        <div class="feed-topbar">
          <span style="font-size:0.82rem;font-weight:700;color:var(--text-secondary);">Explore</span>
          ${this.renderLocationDropdown()}
        </div>
        ${this.renderGridHtml(this.filterByLocation(posts))}`;
      return;
    }

    const matchProfiles = profiles.filter(p => `${p.name} @${p.handle} ${p.location}`.toLowerCase().includes(q));
    const matchPosts = posts.filter(p => p.searchBlob.includes(q));
    const allTags = new Set();
    posts.forEach(p => p.tags.forEach(t => { if (t.includes(q)) allTags.add(t); }));
    const matchLocs = Array.from(new Set(posts.map(p => p.location).filter(l => l && l.toLowerCase().includes(q))));

    box.innerHTML = `
      <div class="search-results-panel">
        ${matchProfiles.length ? `<div class="search-group-title">Profiles (${matchProfiles.length})</div>${matchProfiles.slice(0, 5).map(p => this.renderProfileRow(p)).join('')}` : ''}
        ${allTags.size ? `<div class="search-group-title">Tags</div><div class="flex flex-wrap gap-1 mb-1">${Array.from(allTags).slice(0, 10).map(t => `<button class="ig-tag-chip" onclick="OJ_STORE.saveRecentSearch('#${OJ_APP.esc(t)}');OJ_STORE.searchTag('${OJ_APP.esc(t)}')">#${OJ_APP.esc(t)}</button>`).join('')}</div>` : ''}
        ${matchLocs.length ? `<div class="search-group-title">Locations</div><div class="flex flex-wrap gap-1 mb-1">${matchLocs.map(l => `<button class="ig-tag-chip" onclick="OJ_STORE.state.activeLocation='${OJ_APP.esc(l)}';OJ_STORE.go('explore')">📍 ${OJ_APP.esc(l)}</button>`).join('')}</div>` : ''}
        <div class="search-group-title">Posts & Services (${matchPosts.length})</div>
        ${matchPosts.length ? this.renderGridHtml(matchPosts) : `<p class="text-muted mb-0" style="font-size:0.84rem;">No posts matched “${OJ_APP.esc(qRaw)}”.</p>`}
      </div>`;
  },

  // ------------------------------------------------------------------
  // EXPLORE GRID
  // ------------------------------------------------------------------
  renderExplore(main) {
    const { posts } = this._dir;
    main.innerHTML = `
      <div class="feed-topbar">
        <strong style="font-size:0.95rem;">Explore All</strong>
        ${this.renderLocationDropdown()}
      </div>
      ${this.renderGridHtml(this.filterByLocation(posts))}`;
  },

  renderGridHtml(list) {
    if (!list.length) return `<div class="card empty-state"><h4>Nothing here yet</h4><p>Try switching location or clearing filters.</p></div>`;
    return `<div class="ig-grid">${list.map(p => `
      <div class="ig-tile" onclick="OJ_STORE.go('post',{postId:'${OJ_APP.esc(p.id)}'})">
        ${p.images[0] ? `<img src="${OJ_APP.esc(p.images[0])}" alt="${OJ_APP.esc(p.title)}" loading="lazy">` : `<div class="ig-tile-icon">${p.profileIcon}</div>`}
        ${p.images.length > 1 ? `<span class="ig-tile-badge">❐ ${p.images.length}</span>` : ''}
        <div class="ig-tile-overlay">
          <div class="ig-tile-title">${OJ_APP.esc(p.title)}</div>
          <div class="ig-tile-sub">@${OJ_APP.esc(p.handle)}</div>
        </div>
      </div>`).join('')}</div>`;
  },

  // ------------------------------------------------------------------
  // BUSINESSES DIRECTORY (Clean Profiles List instead of bulky Departments)
  // ------------------------------------------------------------------
  renderBusinesses(main) {
    const { profiles } = this._dir;
    const customerList = profiles.filter(p => p.handle !== 'oj');
    const depts = (OJ_APP.state.publicData && OJ_APP.state.publicData.departments) || [];

    main.innerHTML = `
      <div class="feed-topbar">
        <strong style="font-size:0.98rem;">OJ Businesses</strong>
        <span class="badge">${customerList.length} profiles</span>
      </div>
      <div class="ig-tabs">
        <button class="ig-tab ${this.state.bizTab === 'customer' ? 'active' : ''}" onclick="OJ_STORE.state.bizTab='customer';OJ_STORE.renderCurrent()">Profiles</button>
        <button class="ig-tab ${this.state.bizTab === 'all' ? 'active' : ''}" onclick="OJ_STORE.state.bizTab='all';OJ_STORE.renderCurrent()">Divisions</button>
      </div>
      ${this.state.bizTab === 'customer'
        ? `<div class="card">${customerList.map(p => this.renderProfileRow(p)).join('')}</div>`
        : `<div class="card">${depts.map(d => `<div class="prof-row"><div><strong style="font-size:0.88rem;">${OJ_APP.esc(d.name)}</strong><br><span class="text-muted" style="font-size:0.75rem;">${OJ_APP.esc(d.group)}</span></div><span class="badge">${OJ_APP.esc(d.group.split(' ')[0])}</span></div>`).join('')}</div>`}`;
  },

  // ------------------------------------------------------------------
  // SAVED POSTS & MY BOOKINGS
  // ------------------------------------------------------------------
  renderSaved(main) {
    const { posts } = this._dir;
    const savedIds = new Set(this.getLS('oj_saved_posts', []));
    const savedPosts = posts.filter(p => savedIds.has(p.id));
    const myBookings = this.getLS('oj_my_bookings', []);

    main.innerHTML = `
      <div class="feed-topbar"><strong style="font-size:0.98rem;">Saved & My Bookings</strong></div>
      <div class="ig-tabs">
        <button class="ig-tab ${this.state.savedTab === 'posts' ? 'active' : ''}" onclick="OJ_STORE.state.savedTab='posts';OJ_STORE.renderCurrent()">Saved (${savedPosts.length})</button>
        <button class="ig-tab ${this.state.savedTab === 'bookings' ? 'active' : ''}" onclick="OJ_STORE.state.savedTab='bookings';OJ_STORE.renderCurrent()">Bookings (${myBookings.length})</button>
      </div>
      ${this.state.savedTab === 'posts'
        ? (savedPosts.length ? this.renderGridHtml(savedPosts) : `<div class="card empty-state"><div class="empty-icon">☆</div><h4>No saved posts yet</h4><p>Tap the star icon on any post to bookmark it here.</p></div>`)
        : (myBookings.length ? `<div class="flex" style="flex-direction:column;gap:0.75rem;">${myBookings.slice().reverse().map(b => `
            <div class="card">
              <div class="flex justify-between items-center mb-1">
                <code>${OJ_APP.esc(b['Booking ID'])}</code>
                <span class="badge badge-emerald">${OJ_APP.esc(b['Status'] || 'Submitted')}</span>
              </div>
              <strong>${OJ_APP.esc(b['Item Title'])}</strong> <span class="text-muted">(Qty: ${OJ_APP.esc(b['Quantity'])})</span>
              <div class="text-muted" style="font-size:0.78rem;margin-top:0.25rem;">${OJ_APP.esc(b['Profile Name'])} · ${OJ_APP.esc(b['Booking Date'])} ${b['Preferred Date'] ? '· Pref: ' + OJ_APP.esc(b['Preferred Date']) : ''}</div>
            </div>`).join('')}</div>`
          : `<div class="card empty-state"><div class="empty-icon">📋</div><h4>No bookings yet</h4><p>Tap <strong>Book / Order</strong> on any post or profile to place a request.</p></div>`)}`;
  },

  // ------------------------------------------------------------------
  // LOGGED-IN USER ACCOUNT TAB (#profile) — Shows Sign In if guest!
  // ------------------------------------------------------------------
  renderAccountTab(main) {
    const ws = OJ_APP.state.workspace;
    const u = ws && ws.user;
    const follows = this.getFollows();
    const saved = this.getLS('oj_saved_posts', []);
    const myBk = this.getLS('oj_my_bookings', []);

    if (!u) {
      main.innerHTML = `
        <div class="card mb-2" style="padding:1.8rem 1.4rem;">
          <div class="text-center mb-2">
            <img src="./icons/logo.svg?v=4" alt="OJ" style="width:54px;height:54px;margin:0 auto 0.65rem;">
            <h2 class="mt-0 mb-1">Sign In</h2>
            <p class="text-muted mb-0" style="font-size:0.84rem;">Enter your OJ username & password — your role and access are detected automatically.</p>
          </div>
          <form onsubmit="OJ_APP.handleLogin(event, 'auto')" style="max-width:340px;margin:0 auto;">
            <div class="form-group"><label class="form-label">Username</label><input class="form-control" name="username" required autocomplete="username"></div>
            <div class="form-group"><label class="form-label">Password</label><input class="form-control" type="password" name="password" required autocomplete="current-password"></div>
            <button class="btn btn-primary w-full mt-1" type="submit">Sign In</button>
          </form>
          <div class="ig-stats" style="justify-content:center;margin-top:1.25rem;padding-top:1rem;border-top:1px solid #262626;">
            <span><strong>${follows.size}</strong> following</span>
            <span><strong>${saved.length}</strong> saved</span>
            <span><strong>${myBk.length}</strong> orders</span>
          </div>
        </div>
        <div class="ig-menu-list">
          <button class="ig-menu-item" onclick="OJ_STORE.go('user-profile',{handle:'oj'})"><span>About OJ (Orb Nexus JobNst)</span><span>→</span></button>
          <button class="ig-menu-item" onclick="OJ_STORE.go('saved')"><span>My Saved Items & Orders</span><span>→</span></button>
          <button class="ig-menu-item" onclick="OJ_PWA.triggerInstall()"><span>Install OJ Android App</span><span>↓</span></button>
          <a class="ig-menu-item" href="${OJ_APP.waLink()}" target="_blank" rel="noopener"><span>WhatsApp Support (${OJ_APP.esc(OJ_APP.getContent('whatsapp_number', '6005753920'))})</span><span>↗</span></a>
        </div>`;
      return;
    }

    const isFounder = u.roleCode === 'FOUNDER';
    const canPost = isFounder || OJ_APP.can('website', 'add');
    const canDept = isFounder || OJ_APP.can('departments', 'view');
    const canBk = isFounder || OJ_APP.can('bookings', 'view');

    main.innerHTML = `
      <section class="ig-profile">
        <div class="ig-avatar-ring">
          <div class="ig-avatar-inner" style="font-size:1.8rem;font-weight:800;">
            ${OJ_APP.esc(String(u.fullName || u.username || 'U').slice(0, 1).toUpperCase())}
          </div>
        </div>
        <div style="flex:1;min-width:0;">
          <div class="ig-handle-row">
            <h1 class="ig-handle">${OJ_APP.esc(u.fullName || u.username)}</h1>
            <span class="badge ${isFounder ? 'badge-emerald' : ''}">${OJ_APP.esc(u.roleName || u.roleCode)}</span>
          </div>
          <div class="text-muted" style="font-size:0.82rem;margin-top:0.2rem;">@${OJ_APP.esc(u.username)}${u.department ? ' · ' + OJ_APP.esc(u.department) : ''}${u.subdepartment ? ' / ' + OJ_APP.esc(u.subdepartment) : ''}</div>
          <div class="ig-stats">
            <span><strong>${follows.size}</strong> following</span>
            <span><strong>${saved.length}</strong> saved</span>
            <span><strong>${myBk.length}</strong> bookings</span>
          </div>
          <div class="ig-profile-actions">
            <button class="btn btn-primary btn-sm" onclick="OJ_APP.navigate('dashboard',{module:'overview'})">Open Dashboard</button>
            ${canPost ? `<button class="btn btn-emerald btn-sm" onclick="OJ_APP.navigate('dashboard',{module:'website'});setTimeout(()=>OJ_MGMT.openPostStudioModal(),150);">+ Post Product</button>` : ''}
            <button class="btn btn-danger btn-sm" onclick="OJ_APP.logout()">Logout</button>
          </div>
        </div>
      </section>
      <div class="ig-menu-list">
        ${canDept ? `<button class="ig-menu-item" onclick="OJ_APP.navigate('dashboard',{module:'departments'})"><span>Manage Departments & Subdepartments</span><span>→</span></button>` : ''}
        ${canBk ? `<button class="ig-menu-item" onclick="OJ_APP.navigate('dashboard',{module:'bookings'})"><span>Manage Customer Bookings / Orders</span><span>→</span></button>` : ''}
        <button class="ig-menu-item" onclick="OJ_APP.navigate('dashboard',{module:'website'})"><span>Website, Posts & Google Drive Sync</span><span>→</span></button>
        <button class="ig-menu-item" onclick="OJ_STORE.go('user-profile',{handle:'oj'})"><span>View Official @oj Company Page</span><span>→</span></button>
      </div>`;
  },

  // ------------------------------------------------------------------
  // DEDICATED PROFILE PAGE (#/@handle)
  // ------------------------------------------------------------------
  renderProfile(main, handle) {
    const { profilesMap, posts } = this._dir;
    const h = String(handle || 'oj').toLowerCase().replace(/^@/, '');
    const p = profilesMap[h] || profilesMap['oj'];
    const isMain = p.handle === 'oj';
    const profPosts = isMain ? posts.filter(x => x.source !== 'profile-card') : posts.filter(x => x.handle === p.handle);
    const following = this.isFollowing(p.handle);

    main.innerHTML = `
      <section class="ig-profile">
        <div class="ig-avatar-ring">
          <div class="ig-avatar-inner">
            ${p.avatarUrl ? `<img class="${p.isSvgAvatar ? '' : 'cover'}" src="${OJ_APP.esc(p.avatarUrl)}" alt="${OJ_APP.esc(p.name)}">` : p.icon}
          </div>
        </div>
        <div style="flex:1;min-width:0;">
          <div class="ig-handle-row">
            <h1 class="ig-handle">${OJ_APP.esc(p.name)}</h1>
            ${p.isVerified ? `<span class="ig-verified">✓</span>` : ''}
          </div>
          <div class="text-muted" style="font-size:0.8rem;">@${OJ_APP.esc(p.handle)}${p.location ? ' · 📍 ' + OJ_APP.esc(p.location) : ''}</div>
          <div class="ig-stats">
            <span><strong>${profPosts.length}</strong> posts</span>
            <span><strong>WA</strong> ${OJ_APP.esc(p.whatsappNumber)}</span>
          </div>
          <p class="ig-bio">${OJ_APP.esc(p.bio)}</p>
          <div class="ig-profile-actions">
            ${!isMain ? `<button class="btn-follow ${following ? 'following' : ''}" onclick="OJ_STORE.toggleFollow('${OJ_APP.esc(p.handle)}')">${following ? 'Following' : 'Follow'}</button>` : ''}
            <button class="btn btn-primary btn-sm" onclick="OJ_STORE.go('catalog',{handle:'${OJ_APP.esc(p.handle)}'})">Catalogue Gallery</button>
            <a class="btn btn-emerald btn-sm" href="${OJ_APP.waLink(`Hello OJ, I would like to connect with ${p.name} (@${p.handle}).`)}" target="_blank" rel="noopener">WhatsApp</a>
            <button class="btn btn-ghost btn-sm" onclick="OJ_STORE.copyLink('#/@${OJ_APP.esc(p.handle)}','${OJ_APP.esc(p.name)}')">↗ Share</button>
            ${isMain ? `<button class="btn btn-secondary btn-sm" onclick="OJ_STORE.openPortalMenu()">Login</button>` : ''}
          </div>
        </div>
      </section>

      <div class="ig-tabs">
        <button class="ig-tab ${this.state.profileTab === 'posts' ? 'active' : ''}" onclick="OJ_STORE.state.profileTab='posts';OJ_STORE.renderCurrent()">▦ Posts</button>
        <button class="ig-tab ${this.state.profileTab === 'about' ? 'active' : ''}" onclick="OJ_STORE.state.profileTab='about';OJ_STORE.renderCurrent()">ⓘ About</button>
      </div>

      ${this.state.profileTab === 'about' ? this.renderAboutSection(p, isMain) : this.renderGridHtml(profPosts)}`;
  },

  renderAboutSection(p, isMain) {
    return `
      <div class="card mb-2">
        <h3 class="mt-0 mb-1">${OJ_APP.esc(p.name)}</h3>
        <p class="text-muted">${OJ_APP.esc(p.bio)}</p>
        ${isMain ? `<div class="notice mt-2 mb-0">“${OJ_APP.esc(OJ_APP.getContent('company_vision', window.OJ_DATA.company.vision))}”</div>` : ''}
        <div class="flex flex-wrap gap-1 mt-2">
          ${p.catalogueLink ? `<a class="btn btn-primary btn-sm" href="${OJ_APP.esc(p.catalogueLink)}" target="_blank" rel="noopener">Open PDF Catalogue</a>` : ''}
          ${p.instagramLink ? `<a class="btn btn-secondary btn-sm" href="${OJ_APP.esc(p.instagramLink)}" target="_blank" rel="noopener">Instagram Reels ↗</a>` : ''}
          <a class="btn btn-emerald btn-sm" href="${OJ_APP.waLink(`Hello OJ, enquiry for ${p.name}.`)}" target="_blank" rel="noopener">WhatsApp</a>
        </div>
      </div>
      ${isMain ? `
        <details class="ig-collapse">
          <summary>Expansion Roadmap (Phase 1 – Phase 5)</summary>
          <div class="phase-grid mt-2">${window.OJ_DATA.phases.map(ph => `<div class="phase-card"><span class="badge">${OJ_APP.esc(ph.code)}</span><h4>${OJ_APP.esc(ph.title)}</h4><ul>${ph.items.map(it => `<li>${OJ_APP.esc(it)}</li>`).join('')}</ul></div>`).join('')}</div>
        </details>
        <details class="ig-collapse">
          <summary>Internal Departments (${((OJ_APP.state.publicData && OJ_APP.state.publicData.departments) || []).length})</summary>
          <div class="flex flex-wrap gap-1 mt-2">${((OJ_APP.state.publicData && OJ_APP.state.publicData.departments) || []).map(d => `<span class="badge">${OJ_APP.esc(d.name)}</span>`).join('')}</div>
        </details>` : ''}`;
  },

  // ------------------------------------------------------------------
  // SHAREABLE CATALOGUE & PRODUCT GALLERY VIEW (#catalog/@handle)
  // ------------------------------------------------------------------
  renderCatalog(main, handle) {
    const { profilesMap, posts } = this._dir;
    const p = profilesMap[handle] || profilesMap['oj'];
    const items = p.handle === 'oj' ? posts : posts.filter(x => x.handle === p.handle);

    main.innerHTML = `
      <div class="flex justify-between items-center flex-wrap gap-2 mb-2">
        <div>
          <button class="btn btn-ghost btn-sm mb-1" onclick="OJ_STORE.go('user-profile',{handle:'${OJ_APP.esc(p.handle)}'})">← @${OJ_APP.esc(p.handle)}</button>
          <h2 class="mt-0 mb-0">${OJ_APP.esc(p.name)} — Catalogue & Gallery</h2>
        </div>
        <div class="flex gap-1 flex-wrap">
          ${p.catalogueLink ? `<a class="btn btn-primary btn-sm" href="${OJ_APP.esc(p.catalogueLink)}" target="_blank" rel="noopener">📄 PDF Catalogue</a>` : ''}
          <button class="btn btn-secondary btn-sm" onclick="OJ_STORE.copyLink('#catalog/@${OJ_APP.esc(p.handle)}','${OJ_APP.esc(p.name)} Catalogue')">↗ Copy Catalogue Link</button>
        </div>
      </div>
      <div class="grid grid-3">
        ${items.map(it => `
          <div class="card" style="padding:0.75rem;">
            <div class="ig-tile" style="border-radius:8px;margin-bottom:0.6rem;" onclick="OJ_STORE.go('post',{postId:'${OJ_APP.esc(it.id)}'})">
              ${it.images[0] ? `<img src="${OJ_APP.esc(it.images[0])}" alt="${OJ_APP.esc(it.title)}">` : `<div class="ig-tile-icon">${it.profileIcon}</div>`}
              ${it.images.length > 1 ? `<span class="ig-tile-badge">❐ ${it.images.length}</span>` : ''}
            </div>
            <strong style="font-size:0.88rem;display:block;">${OJ_APP.esc(it.title)}</strong>
            ${it.priceLabel ? `<div class="text-muted" style="font-size:0.78rem;">${OJ_APP.esc(it.priceLabel)}</div>` : ''}
            <div class="flex gap-1 mt-1">
              <button class="btn btn-primary btn-sm w-full" onclick="OJ_STORE.openBookingModal('${OJ_APP.esc(it.id)}')">Book / Order</button>
              <button class="btn btn-ghost btn-sm" onclick="OJ_STORE.copyLink('#post/${OJ_APP.esc(it.id)}','${OJ_APP.esc(it.title)}')">↗</button>
            </div>
          </div>`).join('')}
      </div>`;
  },

  // ------------------------------------------------------------------
  // DEDICATED SHAREABLE POST & CAROUSEL PAGE (#post/<id>)
  // ------------------------------------------------------------------
  renderPostPage(main, postId) {
    const p = this._postMap && this._postMap[postId];
    if (!p) {
      main.innerHTML = `<div class="card empty-state"><h4>Post not found</h4><p>It may have been removed or unpublished.</p><button class="btn btn-primary btn-sm" onclick="OJ_STORE.go('explore')">Explore All</button></div>`;
      return;
    }
    main.innerHTML = `
      <div class="mb-2"><button class="btn btn-ghost btn-sm" onclick="history.back()">← Back</button></div>
      ${this.renderPostCard(p)}`;
  },

  // ------------------------------------------------------------------
  // BOOK / ORDER NOW MODAL -> GOOGLE SHEETS `Bookings`
  // ------------------------------------------------------------------
  openBookingModal(postId) {
    const p = this._postMap && this._postMap[postId];
    if (!p) return;
    const sel = this._selectedVariant[postId] || {};
    const shareLink = this.shareUrl('#post/' + p.id);
    const unitPrice = Number(p.sellingPrice) || 0;
    OJ_APP.openModal(`${p.inquiryOnly ? 'Request Quote' : 'Buy / Order'} — ${p.title}`, `
      <form id="oj-booking-form">
        <div class="notice mb-2">
          <strong>${OJ_APP.esc(p.title)}</strong>${unitPrice > 0 ? ` · ₹${unitPrice.toLocaleString('en-IN')} / ${OJ_APP.esc(p.unit || 'pcs')}` : ''}<br>
          <span class="text-muted">Direct order to @${OJ_APP.esc(p.handle)}. No account needed.</span>
        </div>
        <input type="text" name="_hp" style="display:none;" tabindex="-1" autocomplete="off">
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Your Name *</label><input class="form-control" name="customerName" required></div>
          <div class="form-group"><label class="form-label">Mobile / WhatsApp *</label><input class="form-control" name="customerPhone" required placeholder="10-digit number"></div>
          ${Array.isArray(p.colors) && p.colors.length ? `<div class="form-group"><label class="form-label">Color</label><select class="form-control" name="selectedColor">${p.colors.map(c => `<option ${sel.color === c ? 'selected' : ''}>${OJ_APP.esc(c)}</option>`).join('')}</select></div>` : ''}
          ${Array.isArray(p.sizes) && p.sizes.length ? `<div class="form-group"><label class="form-label">Size / Variant</label><select class="form-control" name="selectedSize">${p.sizes.map(s => `<option ${sel.size === s ? 'selected' : ''}>${OJ_APP.esc(s)}</option>`).join('')}</select></div>` : ''}
          <div class="form-group"><label class="form-label">Quantity</label><input class="form-control" type="number" name="quantity" min="1" value="1" oninput="const t=document.getElementById('bk-live-total');if(t){t.textContent=${unitPrice}>0?'Total: ₹'+(Math.max(1,Number(this.value)||1)*${unitPrice}).toLocaleString('en-IN'):'Price on Confirmation';}"></div>
          <div class="form-group"><label class="form-label">Payment Preference</label><select class="form-control" name="paymentPreference"><option>Cash on Delivery</option><option>UPI on Confirmation</option><option>Bank Transfer</option></select></div>
          <div class="form-group"><label class="form-label">Preferred Date (optional)</label><input class="form-control" type="date" name="preferredDate"></div>
          <div class="form-group"><label class="form-label">City / Delivery Address</label><input class="form-control" name="location" value="${OJ_APP.esc(this.state.userCity || (p.location !== 'All Locations' && p.location !== 'Global' ? p.location : ''))}" placeholder="Address / Landmark"></div>
          <div class="form-group full"><label class="form-label">Notes</label><textarea class="form-control" name="notes" placeholder="Extra instructions, delivery timing, etc."></textarea></div>
        </div>
        <div class="flex justify-between items-center mt-1" style="padding:0.65rem 0.9rem;background:#141416;border-radius:8px;border:1px solid #262626;">
          <span class="text-muted" style="font-size:0.82rem;">Order Estimate</span>
          <strong id="bk-live-total" style="font-size:1rem;">${unitPrice > 0 ? 'Total: ₹' + unitPrice.toLocaleString('en-IN') : 'Price on Confirmation'}</strong>
        </div>
      </form>`, [
      { label: 'Cancel', className: 'btn-ghost', onClick: () => OJ_APP.closeModal() },
      { label: 'Place Order', className: 'btn-primary', onClick: async () => {
        const f = document.getElementById('oj-booking-form');
        if (!f.reportValidity()) return;
        OJ_APP.setLoading(true);
        try {
          const res = await OJ_API.call('bookings.create', {
            _hp: f._hp.value,
            handle: p.handle, profileName: p.profileName, itemTitle: p.title,
            postId: p.id, sku: p.sku || '', shareLink, whatsappNumber: p.whatsappNumber,
            selectedColor: f.selectedColor ? f.selectedColor.value : (sel.color || ''),
            selectedSize: f.selectedSize ? f.selectedSize.value : (sel.size || ''),
            unitPrice, paymentPreference: f.paymentPreference.value,
            customerName: f.customerName.value, customerPhone: f.customerPhone.value,
            quantity: Number(f.quantity.value) || 1, preferredDate: f.preferredDate.value,
            location: f.location.value, notes: f.notes.value
          });
          if (!res.ok) return OJ_APP.toast(res.error || 'Order failed.', 'error');
          const mine = this.getLS('oj_my_bookings', []);
          mine.push(res.booking);
          this.setLS('oj_my_bookings', mine);
          OJ_APP.openModal('Order Received!', `
            <div class="notice notice-emerald"><strong>Order ID:</strong> <code>${OJ_APP.esc(res.booking['Booking ID'])}</code></div>
            <p class="text-muted">Saved directly to OJ Office Management System. Tap below to confirm instantaneously on WhatsApp.</p>
            <a class="btn btn-emerald w-full" href="${OJ_APP.esc(res.whatsappLink)}" target="_blank" rel="noopener">Confirm on WhatsApp →</a>`, [
            { label: 'View My Orders', className: 'btn-secondary', onClick: () => { OJ_APP.closeModal(); this.state.savedTab = 'bookings'; this.go('saved'); } },
            { label: 'Done', className: 'btn-ghost', onClick: () => OJ_APP.closeModal() }
          ], 'modal-sm');
        } catch (err) {
          OJ_APP.toast(err.message, 'error');
        } finally {
          OJ_APP.setLoading(false);
        }
      }}
    ]);
  },

  openPortalMenu() {
    const loggedIn = !!(OJ_APP.state.workspace && OJ_APP.state.workspace.user);
    OJ_APP.openModal('Menu', `
      <div class="ig-menu-list">
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_PWA.triggerInstall()"><span>Install OJ Android App</span><span>↓</span></button>
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_STORE.go('businesses')"><span>OJ Businesses</span><span>→</span></button>
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_STORE.go('user-profile',{handle:'oj'})"><span>About OJ</span><span>→</span></button>
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_STORE.go('profile')"><span>${loggedIn ? 'My Account & Dashboard' : 'Sign In'}</span><span>→</span></button>
      </div>`, [{ label: 'Close', className: 'btn-ghost', onClick: () => OJ_APP.closeModal() }], 'modal-sm');
  }
};
