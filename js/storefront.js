/**
 * OJ — Orb Nexus JobNst v3.1 Unified Commerce Storefront
 * - Zero duplicate wrappers / zero string-replace hacks
 * - Crisp inline SVG icons (Cart with red badge, Bell with unread badge, Chat, Search, Home, Profile)
 * - No unnecessary department story circles below Home
 * - Preserves exact uploaded image aspect ratios
 * - Full Cart, Checkout, Buy Now (auto-filled from user profile), Variant Chips, Search Filters,
 *   Related Products, Customer Sign Up/Edit, On-Website Messaging & Notifications Center.
 */
window.OJ_STORE = {
  state: {
    route: 'home',       // home | search | explore | cart | messages | notifications | saved | profile | businesses | user-profile | catalog | post
    handle: '',
    postId: '',
    query: '',
    activeLocation: '',
    userCity: '',
    bizTab: 'customer',
    savedTab: 'posts',
    profileTab: 'posts',
    authMode: 'login',   // login | signup
    filters: { minPrice: '', maxPrice: '', inStock: false, discounted: false, sort: 'newest' },
    carouselIdx: {}
  },

  _selectedVariant: {},
  _paymentProofs: {},

  SVG: {
    home: '<svg viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1z"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    grid: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    cart: '<svg viewBox="0 0 24 24"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2.5 3h2.8l2.2 11.2a1.5 1.5 0 0 0 1.5 1.2h9.2a1.5 1.5 0 0 0 1.4-1l2.1-7.4H6.2"/></svg>',
    bell: '<svg viewBox="0 0 24 24"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    msg: '<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
    bookmark: '<svg viewBox="0 0 24 24"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
    user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>',
    menu: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    share: '<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>',
    store: '<svg viewBox="0 0 24 24"><path d="M3 9l2-5h14l2 5"/><path d="M4 9v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9"/><path d="M9 20v-6h6v6"/></svg>',
    download: '<svg viewBox="0 0 24 24"><path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>',
    phone: '<svg viewBox="0 0 24 24"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.7 2.7a2 2 0 0 1-.4 2.1L8.1 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.4 1.8.6 2.7.7A2 2 0 0 1 22 16.9z"/></svg>'
  },

  HIDDEN_INTERNAL_SUBS: [
    'marketing & advertising',
    'public relations & outreach',
    'sales & customer acquisition',
    'brand & creative promotion',
    'promotion analysis'
  ],

  slugHandle(name) { return String(name || 'oj').toLowerCase().replace(/[^a-z0-9]+/g, '') || 'oj'; },
  getLS(key, fb) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } },
  setLS(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} },

  getCart() { return this.getLS('oj_cart_v3', []); },
  saveCart(items) { this.setLS('oj_cart_v3', items); },
  getCartCount() { return this.getCart().reduce((s, i) => s + (Number(i.qty) || 1), 0); },
  getUnreadNotifCount() {
    const ws = OJ_APP.state.workspace;
    return (ws && Array.isArray(ws.notifications))
      ? ws.notifications.filter(n => String(n['Is Read']).toUpperCase() !== 'TRUE').length : 0;
  },

  updateBadges() {
    const cc = this.getCartCount();
    document.querySelectorAll('[data-cart-badge]').forEach(el => { el.textContent = cc > 0 ? String(cc) : ''; });
    const uc = this.getUnreadNotifCount();
    document.querySelectorAll('[data-notif-badge]').forEach(el => { el.textContent = uc > 0 ? String(uc) : ''; });
  },

  parseTags(raw, fb) {
    const stop = new Set(['oj', 'and', 'the', 'for', 'with', 'img', 'image', 'photo', 'department', 'dept', 'to', 'others', 'service', 'gallery', 'homepage']);
    const set = new Set();
    const add = (w) => { const c = String(w || '').toLowerCase().replace(/[^a-z0-9]/g, ''); if (c.length >= 2 && !stop.has(c) && !/^\d+$/.test(c)) set.add(c); };
    if (raw) String(raw).split(/[,#\s]+/).forEach(add);
    (fb || []).forEach(txt => String(txt || '').split(/[^a-zA-Z0-9]+/).forEach(add));
    return Array.from(set).slice(0, 8);
  },

  buildDirectory() {
    const pd = OJ_APP.state.publicData || { departments: [], subdepartments: [], services: [], images: [], posts: [] };
    const subMap = {};
    (pd.subdepartments || []).forEach(s => { subMap[s.id] = s; });

    const profilesMap = {
      oj: {
        handle: 'oj', name: OJ_APP.getContent('company_full_name', 'Orb Nexus JobNst'),
        bio: OJ_APP.getContent('company_concept', window.OJ_DATA.company.concept),
        location: 'Global', avatarUrl: './icons/logo.svg?v=4', isSvgAvatar: true,
        catalogueLink: OJ_APP.getContent('catalogue_main', ''),
        instagramLink: OJ_APP.getContent('instagram_main', ''),
        whatsappNumber: OJ_APP.getContent('whatsapp_number', '6005753920'),
        isVerified: true
      }
    };

    (pd.services || []).forEach(s => {
      if (this.HIDDEN_INTERNAL_SUBS.includes(String(s.name || '').toLowerCase().trim())) return;
      const sub = subMap[s.subdepartmentId] || {};
      const handle = String(s.handle || this.slugHandle(s.name)).toLowerCase().replace(/[^a-z0-9_]/g, '');
      profilesMap[handle] = {
        handle, name: s.name,
        bio: s.description || `Official OJ profile for ${s.name}.`,
        location: s.location || sub.area || 'All Locations',
        avatarUrl: OJ_APP.normalizeImgUrl(s.imageUrl || sub.imageUrl || ''),
        catalogueLink: s.catalogueLink || OJ_APP.getContent('catalogue_main', ''),
        instagramLink: s.instagramLink || OJ_APP.getContent('instagram_main', ''),
        whatsappNumber: OJ_APP.getContent('whatsapp_number', '6005753920'),
        isVerified: true
      };
    });

    const posts = [];
    // 1. REAL published products from Posts sheet
    (pd.posts || []).forEach(p => {
      const h = String(p.handle || 'oj').toLowerCase().replace(/^@/, '');
      const prof = profilesMap[h] || profilesMap.oj;
      const imgs = (Array.isArray(p.images) ? p.images : []).map(u => OJ_APP.normalizeImgUrl(u)).filter(Boolean);
      const tags = this.parseTags(p.tags, [p.title, p.caption, prof.name, p.department, p.category]);
      posts.push({
        id: String(p.id), productId: p.productId || String(p.id), sku: p.sku || '',
        source: 'post', handle: prof.handle, profileName: p.profileName || prof.name,
        department: p.department || '', category: p.category || '',
        profileAvatar: prof.avatarUrl || './icons/logo.svg?v=4',
        title: p.title, caption: p.caption || '', images: imgs, tags,
        location: p.location || prof.location || 'All Locations',
        mrp: Number(p.mrp) || 0, sellingPrice: Number(p.sellingPrice) || 0,
        discountPercent: Number(p.discountPercent) || 0,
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
        createdAt: p.createdAt || '',
        searchBlob: `${p.title} ${p.caption} ${prof.name} @${prof.handle} ${p.department || ''} ${p.location || ''} ${p.colors || ''} ${p.sizes || ''} ${tags.join(' ')}`.toLowerCase()
      });
    });

    // 2. Real Drive-synced images (excludes logo)
    (pd.images || [])
      .filter(i => String(i['Category'] || '').toLowerCase() !== 'logo' && String(i['Is Active'] || 'TRUE').toUpperCase() !== 'FALSE')
      .forEach(i => {
        const imgUrl = OJ_APP.normalizeImgUrl(i['Image URL'] || '');
        if (!imgUrl) return;
        const title = String(i['Title'] || 'OJ Update');
        const tags = this.parseTags(i['Tags'], [title, i['Alt Text'], i['Category']]);
        posts.push({
          id: String(i['Image ID'] || this.slugHandle(title)), productId: '', sku: '',
          source: 'media', handle: 'oj', profileName: 'OJ',
          department: '', category: String(i['Category'] || 'gallery'),
          profileAvatar: './icons/logo.svg?v=4',
          title, caption: (i['Alt Text'] && i['Alt Text'] !== title) ? i['Alt Text'] : '',
          images: [imgUrl], tags, location: i['Location'] || 'All Locations',
          mrp: 0, sellingPrice: 0, discountPercent: 0, stockQty: null, unit: 'pcs',
          colors: [], sizes: [], attributes: [], inquiryOnly: true,
          catalogueLink: OJ_APP.getContent('catalogue_main', ''),
          instagramLink: OJ_APP.getContent('instagram_main', ''),
          whatsappNumber: OJ_APP.getContent('whatsapp_number', '6005753920'),
          callNumber: OJ_APP.getContent('whatsapp_number', '6005753920'),
          createdAt: i['Created At'] || '',
          searchBlob: `${title} @oj ${i['Category'] || ''} ${tags.join(' ')}`.toLowerCase()
        });
      });

    return { profiles: Object.values(profilesMap), profilesMap, posts };
  },

  shareUrl(h) { return `${location.origin}${location.pathname}${h}`; },
  async copyLink(h, label) {
    const url = this.shareUrl(h);
    try {
      if (navigator.share) await navigator.share({ title: `OJ — ${label}`, url });
      else { await navigator.clipboard.writeText(url); OJ_APP.toast('Link copied!', 'success'); }
    } catch (e) { try { await navigator.clipboard.writeText(url); OJ_APP.toast('Link copied!', 'success'); } catch (e2) {} }
  },

  go(route, extra) {
    extra = extra || {};
    this.state.route = route;
    if (route === 'user-profile') { this.state.handle = String(extra.handle || 'oj').toLowerCase().replace(/^@/, ''); location.hash = '#/@' + this.state.handle; }
    else if (route === 'catalog') { this.state.handle = String(extra.handle || 'oj').toLowerCase().replace(/^@/, ''); location.hash = '#catalog/@' + this.state.handle; }
    else if (route === 'post') { this.state.postId = String(extra.postId || ''); location.hash = '#post/' + this.state.postId; }
    else location.hash = '#' + route;
    this.renderCurrent();
    window.scrollTo({ top: 0, behavior: 'instant' });
  },

  parseHashRoute(h) {
    const clean = String(h || 'home').replace(/^#/, '');
    if (clean.startsWith('/@')) { this.state.route = 'user-profile'; this.state.handle = clean.slice(2).toLowerCase(); return true; }
    if (clean.startsWith('catalog/@')) { this.state.route = 'catalog'; this.state.handle = clean.slice(9).toLowerCase(); return true; }
    if (clean.startsWith('post/')) { this.state.route = 'post'; this.state.postId = clean.slice(5); return true; }
    if (['home', 'search', 'explore', 'cart', 'messages', 'notifications', 'saved', 'profile', 'businesses'].includes(clean)) { this.state.route = clean; return true; }
    if (clean === 'about' || clean === 'contact') { this.state.route = 'user-profile'; this.state.handle = 'oj'; this.state.profileTab = 'about'; return true; }
    if (clean === 'departments' || clean === 'services') { this.state.route = 'businesses'; return true; }
    return false;
  },

  renderShell(root) {
    if (!root) return;
    this._dir = this.buildDirectory();
    this._postMap = {};
    this._dir.posts.forEach(p => { this._postMap[p.id] = p; });

    const r = this.state.route;
    const isWide = ['explore', 'cart', 'profile', 'user-profile', 'catalog', 'businesses', 'saved', 'messages', 'notifications'].includes(r);
    const mode = window.OJ_API.getMode();
    const banner = mode === 'local' ? `<div class="mode-banner">Local Preview Mode — Connect GAS URL in Settings for live sync.</div>` : '';

    const railNav = [
      { id: 'home', ico: this.SVG.home, label: 'Home' },
      { id: 'search', ico: this.SVG.search, label: 'Search' },
      { id: 'explore', ico: this.SVG.grid, label: 'Explore' },
      { id: 'cart', ico: this.SVG.cart, label: 'Cart', badge: 'data-cart-badge' },
      { id: 'notifications', ico: this.SVG.bell, label: 'Alerts', badge: 'data-notif-badge' },
      { id: 'messages', ico: this.SVG.msg, label: 'Messages' },
      { id: 'saved', ico: this.SVG.bookmark, label: 'Saved' },
      { id: 'profile', ico: this.SVG.user, label: 'Account' }
    ];

    root.innerHTML = `
      ${banner}
      <div class="ig-app">
        <aside class="ig-rail">
          <div>
            <div class="ig-rail-brand">
              <div class="brand" onclick="OJ_STORE.go('home')">
                <img class="brand-logo" src="./icons/logo.svg?v=4" alt="OJ">
                <div class="brand-text"><strong>OJ</strong><span>Orb Nexus JobNst</span></div>
              </div>
            </div>
            <nav class="ig-rail-nav">
              ${railNav.map(n => `
                <button class="ig-rail-item ${r === n.id ? 'active' : ''}" onclick="OJ_STORE.go('${n.id}')">
                  <span class="ig-rail-ico">${n.ico}${n.badge ? `<span class="oj-nav-badge" ${n.badge}></span>` : ''}</span>
                  <span>${n.label}</span>
                </button>`).join('')}
            </nav>
          </div>
          <div class="ig-rail-foot">
            <button class="ig-rail-item" data-pwa-install onclick="OJ_PWA.triggerInstall()">
              <span class="ig-rail-ico">${this.SVG.download}</span><span>Install App</span>
            </button>
            <button class="ig-rail-item" onclick="OJ_STORE.openPortalMenu()">
              <span class="ig-rail-ico">${this.SVG.menu}</span><span>Menu</span>
            </button>
          </div>
        </aside>

        <div style="flex:1;min-width:0;display:flex;flex-direction:column;">
          <header class="ig-mobile-top">
            <div class="brand" onclick="OJ_STORE.go('home')">
              <img class="brand-logo" style="width:32px;height:32px;" src="./icons/logo.svg?v=4" alt="OJ">
              <div class="brand-text"><strong style="font-size:1.05rem;">OJ</strong></div>
            </div>
            <div class="oj-hdr-icons">
              <button class="oj-ico-btn" onclick="OJ_STORE.go('notifications')" aria-label="Notifications">${this.SVG.bell}<span class="oj-nav-badge" data-notif-badge></span></button>
              <button class="oj-ico-btn" onclick="OJ_STORE.go('messages')" aria-label="Messages">${this.SVG.msg}</button>
              <button class="oj-ico-btn" onclick="OJ_STORE.go('cart')" aria-label="Cart">${this.SVG.cart}<span class="oj-nav-badge" data-cart-badge></span></button>
              <button class="oj-ico-btn" onclick="OJ_STORE.openPortalMenu()" aria-label="Menu">${this.SVG.menu}</button>
            </div>
          </header>

          <div class="ig-main-wrap">
            <main class="ig-center ${isWide ? 'wide' : ''}" id="oj-store-main"></main>
          </div>
        </div>

        <nav class="ig-bottom-nav" aria-label="Bottom navigation">
          <button class="ig-bnav-btn ${r === 'home' ? 'active' : ''}" onclick="OJ_STORE.go('home')"><span class="ico">${this.SVG.home}</span><span>Home</span></button>
          <button class="ig-bnav-btn ${r === 'search' ? 'active' : ''}" onclick="OJ_STORE.go('search')"><span class="ico">${this.SVG.search}</span><span>Search</span></button>
          <button class="ig-bnav-btn ${r === 'explore' ? 'active' : ''}" onclick="OJ_STORE.go('explore')"><span class="ico">${this.SVG.grid}</span><span>Explore</span></button>
          <button class="ig-bnav-btn ${r === 'saved' ? 'active' : ''}" onclick="OJ_STORE.go('saved')"><span class="ico">${this.SVG.bookmark}</span><span>Saved</span></button>
          <button class="ig-bnav-btn ${r === 'profile' ? 'active' : ''}" onclick="OJ_STORE.go('profile')"><span class="ico">${this.SVG.user}</span><span>Account</span></button>
        </nav>
      </div>`;

    this.renderCurrent();
    this.updateBadges();
    window.OJ_PWA.updateButtons();
  },

  renderCurrent() {
    const main = document.getElementById('oj-store-main');
    if (!main) return;
    const r = this.state.route;
    if (r === 'home') this.renderHome(main);
    else if (r === 'search') this.renderSearch(main);
    else if (r === 'explore') this.renderExplore(main);
    else if (r === 'cart') this.renderCart(main);
    else if (r === 'messages') this.renderMessagesPage(main);
    else if (r === 'notifications') this.renderNotificationsPage(main);
    else if (r === 'saved') this.renderSaved(main);
    else if (r === 'profile') this.renderAccountTab(main);
    else if (r === 'businesses') this.renderBusinesses(main);
    else if (r === 'user-profile') this.renderBusinessProfile(main, this.state.handle);
    else if (r === 'catalog') this.renderCatalog(main, this.state.handle);
    else if (r === 'post') this.renderPostPage(main, this.state.postId);
    else this.renderHome(main);
    this.updateBadges();
  },

  // ------------------------------------------------------------------
  // HOME: Clean Real Posts Feed (NO department circles, NO fake posts!)
  // ------------------------------------------------------------------
  renderHome(main) {
    const { posts } = this._dir;
    const ws = OJ_APP.state.workspace;
    const canPost = ws && (ws.user.roleCode === 'FOUNDER' || OJ_APP.can('website', 'add'));

    const topRow = `
      <div class="feed-topbar">
        <strong style="font-size:1.02rem;">Latest Products & Updates</strong>
        ${canPost ? `<button class="btn btn-primary btn-sm" onclick="OJ_MGMT.openPostStudioModal()">+ Post Product</button>` : ''}
      </div>`;

    if (!posts.length) {
      main.innerHTML = topRow + `
        <div class="card empty-state" style="padding:3rem 1.4rem;">
          <div style="width:56px;height:56px;margin:0 auto 0.85rem;color:#52525b;">${this.SVG.store}</div>
          <h4>No products posted yet</h4>
          <p>Real products, offers, and updates published by OJ staff appear right here — with full photos, prices, discounts, and instant ordering.</p>
          ${canPost ? `<button class="btn btn-primary btn-sm" onclick="OJ_MGMT.openPostStudioModal()">+ Post Your First Product</button>` : `<button class="btn btn-secondary btn-sm" onclick="OJ_STORE.go('businesses')">View OJ Businesses</button>`}
        </div>`;
      return;
    }

    main.innerHTML = topRow + `<div class="ig-feed">${posts.map(p => this.renderPostCard(p)).join('')}</div>`;
  },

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
    const outOfStock = p.stockQty === 0;
    const lowStock = p.stockQty !== null && p.stockQty > 0 && p.stockQty <= 5;
    const waNum = String(p.whatsappNumber || '6005753920').replace(/\D+/g, '');
    const waFull = waNum.length === 10 ? '91' + waNum : waNum;
    const callNum = String(p.callNumber || p.whatsappNumber || '6005753920').replace(/[^\d+]/g, '');
    const waMsg = `Hello OJ, interested in ${p.title}${p.productId ? ' [' + p.productId + ']' : ''}${sel.color ? ' | Color: ' + sel.color : ''}${sel.size ? ' | Size: ' + sel.size : ''}${p.sellingPrice > 0 ? ' | ₹' + p.sellingPrice : ''} (${this.shareUrl('#post/' + p.id)})`;

    return `
      <article class="ig-post">
        <div class="ig-post-head">
          <div class="ig-post-author" onclick="OJ_STORE.go('user-profile',{handle:'${OJ_APP.esc(p.handle)}'})">
            <div class="ig-mini-avatar"><img src="${OJ_APP.esc(p.profileAvatar)}" alt="${OJ_APP.esc(p.profileName)}" onerror="this.src='./icons/logo.svg?v=4'"></div>
            <div style="min-width:0;">
              <strong style="font-size:0.86rem;display:block;line-height:1.15;">@${OJ_APP.esc(p.handle)}</strong>
              <span style="font-size:0.71rem;color:var(--text-muted);">${OJ_APP.esc(p.location)}${p.productId ? ' · ' + OJ_APP.esc(p.productId) : ''}</span>
            </div>
          </div>
          <button class="oj-ico-btn" style="width:32px;height:32px;" onclick="OJ_STORE.copyLink('#post/${OJ_APP.esc(p.id)}','${OJ_APP.esc(p.title)}')" aria-label="Share">${this.SVG.share}</button>
        </div>

        <div class="ig-post-media" onclick="OJ_STORE.go('post',{postId:'${OJ_APP.esc(p.id)}'})">
          ${activeImg ? `<img id="car-img-${OJ_APP.esc(p.id)}" src="${OJ_APP.esc(activeImg)}" alt="${OJ_APP.esc(p.title)}" loading="lazy">`
            : `<div class="ig-post-placeholder"><strong>${OJ_APP.esc(p.title)}</strong></div>`}
          ${imgCount > 1 ? `
            <span class="ig-car-count" id="car-cnt-${OJ_APP.esc(p.id)}">${(idx % imgCount) + 1}/${imgCount}</span>
            <button class="ig-car-btn prev" onclick="event.stopPropagation();OJ_STORE.stepCarousel('${OJ_APP.esc(p.id)}',-1)">‹</button>
            <button class="ig-car-btn next" onclick="event.stopPropagation();OJ_STORE.stepCarousel('${OJ_APP.esc(p.id)}',1)">›</button>` : ''}
        </div>

        <div class="ig-post-actions">
          <div class="flex items-center gap-2">
            <button class="ig-act-btn ${liked ? 'is-liked' : ''}" onclick="OJ_STORE.toggleLike('${OJ_APP.esc(p.id)}',this)" aria-label="Like" style="color:${liked ? '#f43f5e' : '#f4f4f5'};width:26px;height:26px;display:inline-flex;">${this.SVG.heart}</button>
            <button class="ig-act-btn" onclick="OJ_STORE.openMessageSellerModal('${OJ_APP.esc(p.id)}')" aria-label="Message Seller" style="width:24px;height:24px;display:inline-flex;">${this.SVG.msg}</button>
            <button class="ig-act-btn" onclick="OJ_STORE.copyLink('#post/${OJ_APP.esc(p.id)}','${OJ_APP.esc(p.title)}')" aria-label="Share" style="width:24px;height:24px;display:inline-flex;">${this.SVG.share}</button>
          </div>
          <button class="ig-act-btn ${saved ? 'is-saved' : ''}" onclick="OJ_STORE.toggleSave('${OJ_APP.esc(p.id)}',this)" aria-label="Save" style="color:${saved ? '#facc15' : '#f4f4f5'};width:24px;height:24px;display:inline-flex;">${this.SVG.bookmark}</button>
        </div>

        <div class="ig-post-body">
          <div class="oj-prod-card-meta">
            <strong style="font-size:0.98rem;">${OJ_APP.esc(p.title)}</strong>
            ${outOfStock ? `<span class="badge badge-rose">Out of Stock</span>` : (lowStock ? `<span class="badge badge-amber">Only ${p.stockQty} left</span>` : (p.stockQty !== null ? `<span class="badge badge-emerald">In Stock</span>` : ''))}
          </div>

          ${p.inquiryOnly ? `<div class="text-muted" style="font-size:0.84rem;font-weight:600;margin-bottom:0.35rem;">Price on Request</div>`
            : (p.sellingPrice > 0 ? `<div class="oj-price-row">
                <span class="oj-price-now">₹${Number(p.sellingPrice).toLocaleString('en-IN')}</span>
                <span class="text-muted" style="font-size:0.78rem;">/ ${OJ_APP.esc(p.unit || 'pcs')}</span>
                ${p.mrp > p.sellingPrice ? `<span class="oj-price-mrp">₹${Number(p.mrp).toLocaleString('en-IN')}</span>` : ''}
                ${p.discountPercent > 0 ? `<span class="badge badge-emerald">${p.discountPercent}% OFF</span>` : ''}
              </div>` : '')}

          ${p.caption ? `<p class="ig-post-caption">${OJ_APP.esc(p.caption)}</p>` : ''}
          ${p.colors.length ? `<div class="attr-grid"><span style="font-size:0.74rem;color:#737373;align-self:center;">Color:</span>${p.colors.map(c => `<button type="button" class="ig-tag-chip ${sel.color === c ? 'active' : ''}" onclick="OJ_STORE.pickVariant('${OJ_APP.esc(p.id)}','color','${OJ_APP.esc(c)}',this)">${OJ_APP.esc(c)}</button>`).join('')}</div>` : ''}
          ${p.sizes.length ? `<div class="attr-grid"><span style="font-size:0.74rem;color:#737373;align-self:center;">Size:</span>${p.sizes.map(s => `<button type="button" class="ig-tag-chip ${sel.size === s ? 'active' : ''}" onclick="OJ_STORE.pickVariant('${OJ_APP.esc(p.id)}','size','${OJ_APP.esc(s)}',this)">${OJ_APP.esc(s)}</button>`).join('')}</div>` : ''}
          ${p.attributes.length ? `<div class="attr-grid">${p.attributes.map(a => `<span class="attr-pill"><span>${OJ_APP.esc(a.key)}:</span> ${OJ_APP.esc(a.value)}</span>`).join('')}</div>` : ''}

          <div class="oj-buy-bar">
            <button class="btn btn-primary btn-sm" ${outOfStock ? 'disabled' : ''} onclick="OJ_STORE.openBookingModal('${OJ_APP.esc(p.id)}')">${p.inquiryOnly ? 'Request Quote' : (outOfStock ? 'Out of Stock' : 'Buy Now')}</button>
            <button class="btn btn-secondary btn-sm" ${outOfStock || p.inquiryOnly ? 'disabled' : ''} onclick="OJ_STORE.addToCart('${OJ_APP.esc(p.id)}')">Add to Cart</button>
          </div>
          <div class="oj-buy-secondary">
            <a class="btn btn-emerald btn-sm" href="https://wa.me/${waFull}?text=${encodeURIComponent(waMsg)}" target="_blank" rel="noopener">WhatsApp</a>
            <button class="btn btn-ghost btn-sm" onclick="OJ_STORE.openMessageSellerModal('${OJ_APP.esc(p.id)}')">Message</button>
            <a class="btn btn-ghost btn-sm" href="tel:${OJ_APP.esc(callNum)}">Call</a>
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
    btn.classList.toggle('is-liked', on);
    btn.style.color = on ? '#f43f5e' : '#f4f4f5';
  },

  toggleSave(id, btn) {
    const set = new Set(this.getLS('oj_saved_posts', []));
    const on = !set.has(id);
    if (on) set.add(id); else set.delete(id);
    this.setLS('oj_saved_posts', Array.from(set));
    btn.classList.toggle('is-saved', on);
    btn.style.color = on ? '#facc15' : '#f4f4f5';
    OJ_APP.toast(on ? 'Saved!' : 'Removed from Saved.', 'info');
  },

  // ------------------------------------------------------------------
  // CART (#cart)
  // ------------------------------------------------------------------
  addToCart(postId) {
    const p = this._postMap && this._postMap[postId];
    if (!p) return;
    if (p.stockQty === 0) return OJ_APP.toast('Out of stock.', 'error');
    const sel = this._selectedVariant[postId] || {};
    const color = sel.color || p.colors[0] || '';
    const size = sel.size || p.sizes[0] || '';
    const key = `${p.id}__${color}__${size}`;
    const cart = this.getCart();
    const hit = cart.find(x => x.key === key);
    if (hit) hit.qty += 1;
    else cart.push({
      key, postId: p.id, productId: p.productId || p.id, sku: p.sku || '',
      handle: p.handle, profileName: p.profileName, title: p.title,
      image: p.images[0] || '', color, size,
      mrp: p.mrp, unitPrice: p.sellingPrice, qty: 1,
      whatsappNumber: p.whatsappNumber || '6005753920',
      shareLink: this.shareUrl('#post/' + p.id)
    });
    this.saveCart(cart);
    this.updateBadges();
    OJ_APP.toast(`Added "${p.title}" to cart!`, 'success');
  },

  updateCartQty(idx, delta) {
    const cart = this.getCart();
    if (!cart[idx]) return;
    cart[idx].qty = Math.max(0, (Number(cart[idx].qty) || 1) + delta);
    if (cart[idx].qty === 0) cart.splice(idx, 1);
    this.saveCart(cart);
    this.renderCurrent();
  },

  // ------------------------------------------------------------------
  // REUSABLE UPI / BANK TRANSFER + PAYMENT SCREENSHOT UPLOAD HELPER
  // ------------------------------------------------------------------
  getPaymentConfig() {
    return (OJ_APP.state.publicData && OJ_APP.state.publicData.paymentConfig) || {};
  },

  async copyText(val, label) {
    try { await navigator.clipboard.writeText(val); OJ_APP.toast(`${label || 'Copied'}!`, 'success'); }
    catch (e) { OJ_APP.toast('Could not copy.', 'error'); }
  },

  renderPaymentBlock(prefix, initialMethod) {
    this._paymentProofs[prefix] = null;
    const isDigital = /upi|bank/i.test(initialMethod || '');
    const pc = this.getPaymentConfig();
    const hasUpi = !!pc.upiId;
    const hasBank = !!(pc.bankAccountNo || pc.bankName);
    const detailsHtml = `
      <div id="${prefix}-pay-details" class="${isDigital ? '' : 'hidden'}" style="margin-top:0.55rem;padding:0.8rem;border-radius:11px;background:#111114;border:1px solid #2a2a30;font-size:0.82rem;">
        <div id="${prefix}-pay-upi" class="${/upi/i.test(initialMethod || '') ? '' : 'hidden'}">
          ${hasUpi
            ? `<div class="flex justify-between items-center gap-1 mb-1"><div><span class="text-muted" style="font-size:0.72rem;display:block;">UPI ID</span><strong>${OJ_APP.esc(pc.upiId)}</strong></div><button type="button" class="btn btn-secondary btn-sm" onclick="OJ_STORE.copyText('${OJ_APP.esc(pc.upiId)}','UPI ID copied')">Copy</button></div>`
            : `<div class="notice mb-1" style="font-size:0.76rem;">UPI ID is not added yet. Message or WhatsApp the seller to confirm payment details before transferring.</div>`}
        </div>
        <div id="${prefix}-pay-bank" class="${/bank/i.test(initialMethod || '') ? '' : 'hidden'}">
          ${hasBank
            ? `<div style="display:grid;gap:0.25rem;margin-bottom:0.45rem;">
                ${pc.bankAccountName ? `<div><span class="text-muted">Account Name:</span> <strong>${OJ_APP.esc(pc.bankAccountName)}</strong></div>` : ''}
                ${pc.bankName ? `<div><span class="text-muted">Bank:</span> <strong>${OJ_APP.esc(pc.bankName)}</strong></div>` : ''}
                ${pc.bankAccountNo ? `<div class="flex justify-between items-center"><span><span class="text-muted">A/C No:</span> <strong>${OJ_APP.esc(pc.bankAccountNo)}</strong></span><button type="button" class="btn btn-ghost btn-sm" onclick="OJ_STORE.copyText('${OJ_APP.esc(pc.bankAccountNo)}','Account No copied')">Copy</button></div>` : ''}
                ${pc.bankIfsc ? `<div class="flex justify-between items-center"><span><span class="text-muted">IFSC:</span> <strong>${OJ_APP.esc(pc.bankIfsc)}</strong></span><button type="button" class="btn btn-ghost btn-sm" onclick="OJ_STORE.copyText('${OJ_APP.esc(pc.bankIfsc)}','IFSC copied')">Copy</button></div>` : ''}
              </div>`
            : `<div class="notice mb-1" style="font-size:0.76rem;">Bank account details are not added yet. Message or WhatsApp the seller before transferring.</div>`}
        </div>
        ${pc.instructions ? `<p class="text-muted mb-1" style="font-size:0.75rem;">${OJ_APP.esc(pc.instructions)}</p>` : ''}
        <div class="form-group mb-1"><label class="form-label">UTR / Transaction Reference No.</label><input class="form-control" name="paymentRef" placeholder="e.g., 432198765432 (after paying)"></div>
        <div class="form-group mb-0">
          <label class="form-label">Upload Payment Screenshot (Private — verified by seller)</label>
          <input class="form-control" type="file" accept="image/*" id="${prefix}-proof-input" onchange="OJ_STORE.handlePaymentProofPick('${prefix}',this)" style="font-size:0.78rem;">
          <div id="${prefix}-proof-preview" class="mt-1"></div>
        </div>
      </div>`;
    return `
      <div class="form-group full">
        <label class="form-label">Payment Method</label>
        <select class="form-control" name="paymentPreference" onchange="OJ_STORE.togglePaymentDetails('${prefix}',this.value)">
          <option ${!isDigital ? 'selected' : ''}>Cash on Delivery</option>
          <option ${/upi/i.test(initialMethod || '') ? 'selected' : ''}>UPI on Confirmation</option>
          <option ${/bank/i.test(initialMethod || '') ? 'selected' : ''}>Bank Transfer</option>
        </select>
        ${detailsHtml}
      </div>`;
  },

  togglePaymentDetails(prefix, method) {
    const isDigital = /upi|bank/i.test(method || '');
    const wrap = document.getElementById(prefix + '-pay-details');
    const upi = document.getElementById(prefix + '-pay-upi');
    const bank = document.getElementById(prefix + '-pay-bank');
    if (wrap) wrap.classList.toggle('hidden', !isDigital);
    if (upi) upi.classList.toggle('hidden', !/upi/i.test(method || ''));
    if (bank) bank.classList.toggle('hidden', !/bank/i.test(method || ''));
  },

  async handlePaymentProofPick(prefix, input) {
    const file = input && input.files && input.files[0];
    if (!file) return;
    try {
      const comp = await OJ_APP.compressImageFile(file, 1280, 0.8);
      this._paymentProofs[prefix] = comp;
      const box = document.getElementById(prefix + '-proof-preview');
      if (box) {
        box.innerHTML = `<div class="flex items-center gap-1" style="padding:0.4rem;background:#09090b;border:1px solid #26262a;border-radius:8px;">
          <img src="${comp.base64}" style="width:54px;height:54px;object-fit:cover;border-radius:6px;">
          <div style="flex:1;min-width:0;font-size:0.74rem;"><strong style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${OJ_APP.esc(comp.name)}</strong><span class="text-emerald">Ready to upload privately</span></div>
          <button type="button" class="btn btn-ghost btn-sm" onclick="OJ_STORE.clearPaymentProof('${prefix}')">×</button>
        </div>`;
      }
    } catch (e) { OJ_APP.toast('Could not read screenshot.', 'error'); }
  },

  clearPaymentProof(prefix) {
    this._paymentProofs[prefix] = null;
    const inp = document.getElementById(prefix + '-proof-input');
    const box = document.getElementById(prefix + '-proof-preview');
    if (inp) inp.value = '';
    if (box) box.innerHTML = '';
  },

  renderCart(main) {
    const cart = this.getCart();
    const u = (OJ_APP.state.workspace && OJ_APP.state.workspace.user) || {};
    const sub = cart.reduce((s, i) => s + (Number(i.unitPrice) || 0) * (Number(i.qty) || 1), 0);
    const mrpT = cart.reduce((s, i) => s + (Number(i.mrp || i.unitPrice) || 0) * (Number(i.qty) || 1), 0);
    const save = Math.max(0, mrpT - sub);

    main.innerHTML = `
      <div class="feed-topbar"><strong style="font-size:1.1rem;">Shopping Cart (${this.getCartCount()})</strong></div>
      ${!cart.length ? `<div class="card empty-state"><div style="width:48px;height:48px;margin:0 auto 0.7rem;color:#52525b;">${this.SVG.cart}</div><h4>Your cart is empty</h4><p>Add products from Home or Search to order together.</p><button class="btn btn-primary btn-sm" onclick="OJ_STORE.go('home')">Browse Products</button></div>`
      : `<div class="grid grid-2">
          <div class="flex" style="flex-direction:column;gap:0.75rem;">
            ${cart.map((it, i) => `
              <div class="oj-cart-item">
                <div class="oj-cart-thumb">${it.image ? `<img src="${OJ_APP.esc(it.image)}">` : ''}</div>
                <div style="flex:1;min-width:0;">
                  <strong style="font-size:0.9rem;display:block;">${OJ_APP.esc(it.title)}</strong>
                  <span class="text-muted" style="font-size:0.74rem;">@${OJ_APP.esc(it.handle)}${it.color ? ' · ' + OJ_APP.esc(it.color) : ''}${it.size ? ' · ' + OJ_APP.esc(it.size) : ''}</span>
                  <div style="margin-top:0.35rem;"><strong>₹${((Number(it.unitPrice) || 0) * it.qty).toLocaleString('en-IN')}</strong></div>
                </div>
                <div class="oj-qty-pill">
                  <button onclick="OJ_STORE.updateCartQty(${i},-1)">−</button>
                  <span>${it.qty}</span>
                  <button onclick="OJ_STORE.updateCartQty(${i},1)">+</button>
                </div>
              </div>`).join('')}
          </div>
          <div class="card">
            <h3 class="mt-0 mb-2">Order Summary & Checkout</h3>
            <form id="oj-cart-form">
              <input type="text" name="_hp" style="display:none;" tabindex="-1" autocomplete="off">
              <div class="form-group"><label class="form-label">Full Name *</label><input class="form-control" name="customerName" value="${OJ_APP.esc(u.fullName || '')}" required></div>
              <div class="form-group"><label class="form-label">Mobile / WhatsApp *</label><input class="form-control" name="customerPhone" value="${OJ_APP.esc(u.mobile || '')}" required></div>
              <div class="form-group"><label class="form-label">Delivery Address *</label><textarea class="form-control" name="location" required>${OJ_APP.esc([u.address, u.city, u.state].filter(Boolean).join(', '))}</textarea></div>
              ${this.renderPaymentBlock('cart', 'Cash on Delivery')}
              <div style="border-top:1px solid #242427;padding-top:0.75rem;margin-top:0.75rem;font-size:0.86rem;">
                ${save > 0 ? `<div class="flex justify-between text-emerald mb-1"><span>Discount Savings</span><strong>−₹${save.toLocaleString('en-IN')}</strong></div>` : ''}
                <div class="flex justify-between" style="font-size:1.1rem;"><strong>Total</strong><strong>₹${sub.toLocaleString('en-IN')}</strong></div>
              </div>
              <button class="btn btn-primary w-full mt-2" type="button" onclick="OJ_STORE.submitCartCheckout()">Place Order</button>
            </form>
          </div>
        </div>`}`;
  },

  async submitCartCheckout() {
    const f = document.getElementById('oj-cart-form');
    if (!f || !f.reportValidity()) return;
    const cart = this.getCart();
    if (!cart.length) return;
    OJ_APP.setLoading(true);
    try {
      const res = await OJ_API.call('cart.checkout', {
        _hp: f._hp.value, items: cart,
        customerName: f.customerName.value, customerPhone: f.customerPhone.value,
        location: f.location.value, paymentPreference: f.paymentPreference.value,
        paymentRef: f.paymentRef ? f.paymentRef.value.trim() : '',
        paymentProof: this._paymentProofs.cart || null
      });
      if (!res.ok) return OJ_APP.toast(res.error || 'Checkout failed.', 'error');
      this._paymentProofs.cart = null;
      const mine = this.getLS('oj_my_bookings', []);
      (res.orders || []).forEach(o => mine.push(o));
      this.setLS('oj_my_bookings', mine);
      this.saveCart([]);
      this.updateBadges();
      OJ_APP.openModal('Order Placed!', `
        <div class="notice notice-emerald"><strong>${res.orders.length} item(s)</strong> saved & retailer notified!</div>
        <p class="text-muted">Total: <strong>₹${Number(res.total || 0).toLocaleString('en-IN')}</strong></p>
        <a class="btn btn-emerald w-full" href="${OJ_APP.esc(res.whatsappLink)}" target="_blank" rel="noopener">Confirm on WhatsApp →</a>`, [
        { label: 'View My Orders', className: 'btn-secondary', onClick: () => { OJ_APP.closeModal(); this.state.savedTab = 'bookings'; this.go('saved'); } },
        { label: 'Done', className: 'btn-ghost', onClick: () => { OJ_APP.closeModal(); this.go('home'); } }
      ], 'modal-sm');
    } catch (e) { OJ_APP.toast(e.message, 'error'); }
    finally { OJ_APP.setLoading(false); }
  },

  // ------------------------------------------------------------------
  // SEARCH & FILTERS (#search) — Clean, no department dropdown
  // ------------------------------------------------------------------
  renderSearch(main) {
    const f = this.state.filters;
    main.innerHTML = `
      <div class="search-box-wrap">
        <span class="search-ico-l">${this.SVG.search}</span>
        <input id="oj-ig-search" class="search-input-lg" type="search" value="${OJ_APP.esc(this.state.query)}"
          placeholder="Search products, #tags, @seller…" autocomplete="off"
          oninput="OJ_STORE.state.query=this.value;document.getElementById('oj-search-clr').classList.toggle('hidden',!this.value);OJ_STORE.renderSearchContent();">
        <button id="oj-search-clr" class="search-clr-r ${this.state.query ? '' : 'hidden'}" onclick="OJ_STORE.state.query='';document.getElementById('oj-ig-search').value='';this.classList.add('hidden');OJ_STORE.renderSearchContent();">×</button>
      </div>
      <div class="card mb-2" style="padding:0.75rem;">
        <div class="flex flex-wrap gap-1 items-center">
          <input type="number" class="form-control" style="width:92px;padding:0.38rem 0.6rem;font-size:0.78rem;" placeholder="Min ₹" value="${OJ_APP.esc(f.minPrice)}" oninput="OJ_STORE.state.filters.minPrice=this.value;OJ_STORE.renderSearchContent();">
          <input type="number" class="form-control" style="width:92px;padding:0.38rem 0.6rem;font-size:0.78rem;" placeholder="Max ₹" value="${OJ_APP.esc(f.maxPrice)}" oninput="OJ_STORE.state.filters.maxPrice=this.value;OJ_STORE.renderSearchContent();">
          <select class="form-control" style="width:auto;padding:0.38rem 0.6rem;font-size:0.78rem;" onchange="OJ_STORE.state.filters.sort=this.value;OJ_STORE.renderSearchContent();">
            <option value="newest" ${f.sort === 'newest' ? 'selected' : ''}>Newest</option>
            <option value="price_asc" ${f.sort === 'price_asc' ? 'selected' : ''}>Price: Low → High</option>
            <option value="price_desc" ${f.sort === 'price_desc' ? 'selected' : ''}>Price: High → Low</option>
            <option value="discount" ${f.sort === 'discount' ? 'selected' : ''}>Biggest Discount</option>
          </select>
          <label class="checkbox-label" style="font-size:0.76rem;"><input type="checkbox" ${f.inStock ? 'checked' : ''} onchange="OJ_STORE.state.filters.inStock=this.checked;OJ_STORE.renderSearchContent();"> In Stock</label>
          <label class="checkbox-label" style="font-size:0.76rem;"><input type="checkbox" ${f.discounted ? 'checked' : ''} onchange="OJ_STORE.state.filters.discounted=this.checked;OJ_STORE.renderSearchContent();"> Offers</label>
        </div>
      </div>
      <div id="oj-search-body"></div>`;
    this.renderSearchContent();
  },

  renderSearchContent() {
    const box = document.getElementById('oj-search-body');
    if (!box) return;
    const f = this.state.filters;
    const q = this.state.query.trim().toLowerCase().replace(/^[@#]/, '');
    let list = this._dir.posts.filter(p => {
      if (q && !p.searchBlob.includes(q)) return false;
      if (f.minPrice !== '' && (p.sellingPrice || 0) < Number(f.minPrice)) return false;
      if (f.maxPrice !== '' && (p.sellingPrice || 0) > Number(f.maxPrice)) return false;
      if (f.inStock && p.stockQty === 0) return false;
      if (f.discounted && !(p.discountPercent > 0)) return false;
      return true;
    });
    if (f.sort === 'price_asc') list.sort((a, b) => (a.sellingPrice || 9999999) - (b.sellingPrice || 9999999));
    else if (f.sort === 'price_desc') list.sort((a, b) => (b.sellingPrice || 0) - (a.sellingPrice || 0));
    else if (f.sort === 'discount') list.sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0));

    box.innerHTML = this.renderGridHtml(list);
  },

  renderExplore(main) {
    main.innerHTML = `<div class="feed-topbar"><strong style="font-size:1.05rem;">Explore</strong></div>${this.renderGridHtml(this._dir.posts)}`;
  },

  renderGridHtml(list) {
    if (!list.length) return `<div class="card empty-state"><h4>No products found</h4><p>Try adjusting your search or filters.</p></div>`;
    return `<div class="ig-grid">${list.map(p => `
      <div class="ig-tile" onclick="OJ_STORE.go('post',{postId:'${OJ_APP.esc(p.id)}'})">
        ${p.images[0] ? `<img src="${OJ_APP.esc(p.images[0])}" alt="${OJ_APP.esc(p.title)}" loading="lazy">` : `<span class="text-dim" style="font-size:0.8rem;padding:0.5rem;text-align:center;">${OJ_APP.esc(p.title)}</span>`}
        ${p.images.length > 1 ? `<span class="ig-tile-badge">${p.images.length} photos</span>` : (p.discountPercent > 0 ? `<span class="ig-tile-badge" style="background:#16a34a;">-${p.discountPercent}%</span>` : '')}
        <div class="ig-tile-overlay">
          <div class="ig-tile-title">${OJ_APP.esc(p.title)}</div>
          <div class="ig-tile-sub">${p.sellingPrice > 0 ? '₹' + p.sellingPrice.toLocaleString('en-IN') : '@' + OJ_APP.esc(p.handle)}</div>
        </div>
      </div>`).join('')}</div>`;
  },

  // ------------------------------------------------------------------
  // PRODUCT DETAIL + RELATED PRODUCTS (#post/<id>)
  // ------------------------------------------------------------------
  renderPostPage(main, postId) {
    const p = this._postMap && this._postMap[postId];
    if (!p) { main.innerHTML = `<div class="card empty-state"><h4>Product not found</h4><button class="btn btn-primary btn-sm" onclick="OJ_STORE.go('home')">Back to Home</button></div>`; return; }
    const related = this._dir.posts.filter(x => x.id !== p.id && ((p.department && x.department === p.department) || x.handle === p.handle || x.tags.some(t => p.tags.includes(t)))).slice(0, 6);
    main.innerHTML = `
      <div class="mb-2"><button class="btn btn-ghost btn-sm" onclick="history.back()">← Back</button></div>
      ${this.renderPostCard(p)}
      ${related.length ? `<div class="mt-3"><h3 class="mt-0 mb-2" style="font-size:1rem;">Related Products</h3>${this.renderGridHtml(related)}</div>` : ''}`;
  },

  // ------------------------------------------------------------------
  // BUY / ORDER NOW MODAL (Auto-fills from logged-in user profile!)
  // ------------------------------------------------------------------
  openBookingModal(postId) {
    const p = this._postMap && this._postMap[postId];
    if (!p) return;
    const u = (OJ_APP.state.workspace && OJ_APP.state.workspace.user) || {};
    const sel = this._selectedVariant[postId] || {};
    const shareLink = this.shareUrl('#post/' + p.id);
    const unitPrice = Number(p.sellingPrice) || 0;
    OJ_APP.openModal(`${p.inquiryOnly ? 'Request Quote' : 'Buy Now'} — ${p.title}`, `
      <form id="oj-booking-form">
        <input type="text" name="_hp" style="display:none;" tabindex="-1" autocomplete="off">
        <div class="notice mb-2"><strong>${OJ_APP.esc(p.title)}</strong>${p.productId ? ` <code>${OJ_APP.esc(p.productId)}</code>` : ''}${unitPrice > 0 ? `<br>₹${unitPrice.toLocaleString('en-IN')} / ${OJ_APP.esc(p.unit)}` : ''}</div>
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Full Name *</label><input class="form-control" name="customerName" value="${OJ_APP.esc(u.fullName || '')}" required></div>
          <div class="form-group"><label class="form-label">Mobile / WhatsApp *</label><input class="form-control" name="customerPhone" value="${OJ_APP.esc(u.mobile || '')}" required></div>
          ${p.colors.length ? `<div class="form-group"><label class="form-label">Color</label><select class="form-control" name="selectedColor">${p.colors.map(c => `<option ${sel.color === c ? 'selected' : ''}>${OJ_APP.esc(c)}</option>`).join('')}</select></div>` : ''}
          ${p.sizes.length ? `<div class="form-group"><label class="form-label">Size / Variant</label><select class="form-control" name="selectedSize">${p.sizes.map(s => `<option ${sel.size === s ? 'selected' : ''}>${OJ_APP.esc(s)}</option>`).join('')}</select></div>` : ''}
          <div class="form-group"><label class="form-label">Quantity</label><input class="form-control" type="number" name="quantity" min="1" value="1" oninput="const t=document.getElementById('bk-live-total');if(t){t.textContent=${unitPrice}>0?'Total: ₹'+(Math.max(1,Number(this.value)||1)*${unitPrice}).toLocaleString('en-IN'):'Price on Confirmation';}"></div>
          <div class="form-group full"><label class="form-label">Delivery Address</label><input class="form-control" name="location" value="${OJ_APP.esc([u.address, u.city, u.state].filter(Boolean).join(', '))}" placeholder="House / Area / City"></div>
          ${this.renderPaymentBlock('bk', 'Cash on Delivery')}
          <div class="form-group full"><label class="form-label">Notes</label><textarea class="form-control" name="notes" placeholder="Timing or custom instructions"></textarea></div>
        </div>
        <div class="flex justify-between items-center mt-1" style="padding:0.65rem 0.9rem;background:#141417;border-radius:10px;border:1px solid #242427;">
          <span class="text-muted" style="font-size:0.82rem;">Order Total</span>
          <strong id="bk-live-total">${unitPrice > 0 ? 'Total: ₹' + unitPrice.toLocaleString('en-IN') : 'Price on Confirmation'}</strong>
        </div>
      </form>`, [
      { label: 'Cancel', className: 'btn-ghost', onClick: () => OJ_APP.closeModal() },
      { label: 'Confirm Order', className: 'btn-primary', onClick: async () => {
        const f = document.getElementById('oj-booking-form');
        if (!f.reportValidity()) return;
        OJ_APP.setLoading(true);
        try {
          const res = await OJ_API.call('bookings.create', {
            _hp: f._hp.value, handle: p.handle, profileName: p.profileName,
            itemTitle: p.title, postId: p.id, productId: p.productId || p.id, sku: p.sku || '',
            shareLink, whatsappNumber: p.whatsappNumber,
            selectedColor: f.selectedColor ? f.selectedColor.value : (sel.color || ''),
            selectedSize: f.selectedSize ? f.selectedSize.value : (sel.size || ''),
            unitPrice, paymentPreference: f.paymentPreference.value,
            paymentRef: f.paymentRef ? f.paymentRef.value.trim() : '',
            paymentProof: this._paymentProofs.bk || null,
            customerName: f.customerName.value, customerPhone: f.customerPhone.value,
            quantity: Number(f.quantity.value) || 1, location: f.location.value, notes: f.notes.value
          });
          if (!res.ok) return OJ_APP.toast(res.error || 'Order failed.', 'error');
          this._paymentProofs.bk = null;
          const mine = this.getLS('oj_my_bookings', []);
          mine.push(res.booking);
          this.setLS('oj_my_bookings', mine);
          OJ_APP.openModal('Order Confirmed!', `
            <div class="notice notice-emerald"><strong>Order ID:</strong> <code>${OJ_APP.esc(res.booking['Booking ID'])}</code></div>
            <p class="text-muted">Saved & sent to the retailer. Confirm on WhatsApp for fast processing!</p>
            <a class="btn btn-emerald w-full" href="${OJ_APP.esc(res.whatsappLink)}" target="_blank" rel="noopener">Confirm on WhatsApp →</a>`, [
            { label: 'View My Orders', className: 'btn-secondary', onClick: () => { OJ_APP.closeModal(); this.state.savedTab = 'bookings'; this.go('saved'); } },
            { label: 'Done', className: 'btn-ghost', onClick: () => OJ_APP.closeModal() }
          ], 'modal-sm');
        } catch (e) { OJ_APP.toast(e.message, 'error'); }
        finally { OJ_APP.setLoading(false); }
      }}
    ]);
  },

  // ------------------------------------------------------------------
  // SAVED & MY ORDERS (#saved)
  // ------------------------------------------------------------------
  async renderSaved(main) {
    const savedIds = new Set(this.getLS('oj_saved_posts', []));
    const savedPosts = this._dir.posts.filter(p => savedIds.has(p.id));
    let myBk = this.getLS('oj_my_bookings', []);
    const u = OJ_APP.state.workspace && OJ_APP.state.workspace.user;
    if (this.state.savedTab === 'bookings' && u) {
      try {
        const res = await OJ_API.call('orders.mine', {});
        if (res && res.ok && Array.isArray(res.orders) && res.orders.length) {
          const map = {};
          myBk.forEach(b => { map[b['Booking ID']] = b; });
          res.orders.forEach(b => { map[b['Booking ID']] = b; });
          myBk = Object.values(map);
          this._myOrdersCache = myBk;
        }
      } catch (e) {}
    }
    this._myOrdersCache = myBk;
    main.innerHTML = `
      <div class="feed-topbar"><strong style="font-size:1.05rem;">Saved & My Orders</strong></div>
      <div class="ig-tabs">
        <button class="ig-tab ${this.state.savedTab === 'posts' ? 'active' : ''}" onclick="OJ_STORE.state.savedTab='posts';OJ_STORE.renderCurrent()">Saved (${savedPosts.length})</button>
        <button class="ig-tab ${this.state.savedTab === 'bookings' ? 'active' : ''}" onclick="OJ_STORE.state.savedTab='bookings';OJ_STORE.renderCurrent()">Orders (${myBk.length})</button>
      </div>
      ${this.state.savedTab === 'posts'
        ? (savedPosts.length ? this.renderGridHtml(savedPosts) : `<div class="card empty-state"><h4>No saved products</h4><p>Tap the bookmark icon on any product to save it here.</p></div>`)
        : (myBk.length ? `<div class="flex" style="flex-direction:column;gap:0.75rem;">${myBk.slice().reverse().map(b => {
            const pv = b['Payment Verification'] || '';
            const pvBadge = pv === 'Verified' ? 'badge-emerald' : (pv === 'Rejected' ? 'badge-rose' : (pv === 'Pending Verification' ? 'badge-amber' : ''));
            return `<div class="card">
              <div class="flex justify-between items-center flex-wrap gap-1 mb-1">
                <code>${OJ_APP.esc(b['Booking ID'])}</code>
                <div class="flex gap-1">${pv && pv !== 'Not Required' ? `<span class="badge ${pvBadge}">${OJ_APP.esc(pv)}</span>` : ''}<span class="badge badge-emerald">${OJ_APP.esc(b['Status'] || 'New')}</span></div>
              </div>
              <strong>${OJ_APP.esc(b['Item Title'])}</strong> <span class="text-muted">×${OJ_APP.esc(b['Quantity'])}</span>
              <div class="text-muted" style="font-size:0.76rem;margin-top:0.25rem;">${OJ_APP.esc(b['Booking Date'])}${b['Total Amount'] ? ' · ₹' + Number(b['Total Amount']).toLocaleString('en-IN') : ''} · ${OJ_APP.esc(b['Payment Preference'] || 'COD')}${b['Payment Ref'] ? ' · Ref: ' + OJ_APP.esc(b['Payment Ref']) : ''}${b['Invoice ID'] ? ' · Inv: ' + OJ_APP.esc(b['Invoice ID']) : ''}</div>
              <div class="flex gap-1 mt-2 flex-wrap">
                <button class="btn btn-secondary btn-sm" onclick="OJ_STORE.openMessageOrderModal('${OJ_APP.esc(b['Booking ID'])}')">Message About Order</button>
                ${b['Post ID'] ? `<button class="btn btn-ghost btn-sm" onclick="OJ_STORE.go('post',{postId:'${OJ_APP.esc(b['Post ID'])}'})">View Product</button>` : ''}
              </div>
            </div>`;
          }).join('')}</div>`
          : `<div class="card empty-state"><h4>No orders yet</h4><p>Your orders and bookings appear here.</p></div>`)}`;
  },

  // ------------------------------------------------------------------
  // NOTIFICATIONS (#notifications) & MESSAGES (#messages)
  // ------------------------------------------------------------------
  async renderNotificationsPage(main) {
    const u = OJ_APP.state.workspace && OJ_APP.state.workspace.user;
    if (!u) { main.innerHTML = `<div class="card empty-state"><div style="width:44px;height:44px;margin:0 auto 0.6rem;color:#52525b;">${this.SVG.bell}</div><h4>Sign in for alerts</h4><p>Get notified about your orders, invoices, replies, and low stock.</p><button class="btn btn-primary btn-sm" onclick="OJ_STORE.go('profile')">Sign In / Sign Up</button></div>`; return; }
    const res = await OJ_API.call('notifications.list', {});
    const list = (res && res.ok && res.notifications) || [];
    main.innerHTML = `
      <div class="feed-topbar"><strong style="font-size:1.05rem;">Notifications</strong>${list.length ? `<button class="btn btn-ghost btn-sm" onclick="OJ_API.call('notifications.markRead',{all:true}).then(()=>OJ_STORE.renderNotificationsPage(document.getElementById('oj-store-main')))">Mark all read</button>` : ''}</div>
      ${list.length ? `<div class="flex" style="flex-direction:column;gap:0.65rem;">${list.map(n => `
        <div class="card" style="padding:0.9rem;border-left:3px solid ${String(n['Is Read']).toUpperCase() === 'TRUE' ? '#242427' : '#38bdf8'};">
          <div class="flex justify-between items-center mb-1"><strong style="font-size:0.88rem;">${OJ_APP.esc(n['Title'])}</strong><span class="text-dim" style="font-size:0.7rem;">${OJ_APP.esc(String(n['Timestamp'] || '').slice(0, 16).replace('T', ' '))}</span></div>
          <p class="text-muted mb-0" style="font-size:0.82rem;">${OJ_APP.esc(n['Message'])}</p>
        </div>`).join('')}</div>` : `<div class="card empty-state"><h4>All caught up!</h4></div>`}`;
  },

  openMessageSellerModal(postId) {
    const p = this._postMap && this._postMap[postId];
    if (!p) return;
    const u = OJ_APP.state.workspace && OJ_APP.state.workspace.user;
    if (!u) { OJ_APP.toast('Sign in or create a free account to message sellers.', 'info'); this.state.authMode = 'signup'; this.go('profile'); return; }
    const sel = this._selectedVariant[postId] || {};
    const summary = [
      p.productId ? `ID: ${p.productId}` : '',
      p.sellingPrice > 0 ? `₹${Number(p.sellingPrice).toLocaleString('en-IN')}` : '',
      sel.color ? `Color: ${sel.color}` : '',
      sel.size ? `Size: ${sel.size}` : ''
    ].filter(Boolean).join(' · ');
    OJ_APP.openModal(`Message @${p.handle}`, `
      <form id="oj-msg-form">
        <div class="notice mb-2" style="font-size:0.78rem;">
          <span class="badge badge-gold" style="margin-bottom:0.25rem;">Product Context Attached</span><br>
          <strong>${OJ_APP.esc(p.title)}</strong>${p.productId ? ` <code>${OJ_APP.esc(p.productId)}</code>` : ''}
          ${summary ? `<div class="text-muted" style="margin-top:0.2rem;">${OJ_APP.esc(summary)}</div>` : ''}
        </div>
        <div class="form-group"><textarea class="form-control" name="body" required placeholder="Ask about size, price, delivery, bulk order…"></textarea></div>
      </form>`, [
      { label: 'Cancel', className: 'btn-ghost', onClick: () => OJ_APP.closeModal() },
      { label: 'Send Message', className: 'btn-primary', onClick: async () => {
        const f = document.getElementById('oj-msg-form');
        if (!f.reportValidity()) return;
        const res = await OJ_API.call('messages.send', {
          contextType: 'Product', referenceId: p.productId || p.id, postId: p.id,
          contextLink: '#post/' + p.id, contextSummary: summary,
          retailerHandle: p.handle, productId: p.productId || p.id, productTitle: p.title, body: f.body.value
        });
        if (!res.ok) return OJ_APP.toast(res.error, 'error');
        OJ_APP.closeModal();
        OJ_APP.toast('Message sent with product details!', 'success');
      }}
    ], 'modal-sm');
  },

  openMessageOrderModal(bookingId) {
    const list = this._myOrdersCache || this.getLS('oj_my_bookings', []);
    const b = list.find(x => x['Booking ID'] === bookingId);
    if (!b) return;
    const u = OJ_APP.state.workspace && OJ_APP.state.workspace.user;
    if (!u) { OJ_APP.toast('Sign in to message about your order.', 'info'); this.go('profile'); return; }
    const summary = [`Qty: ${b['Quantity'] || 1}`, b['Total Amount'] ? `₹${b['Total Amount']}` : '', b['Payment Preference'] || '', b['Payment Verification'] && b['Payment Verification'] !== 'Not Required' ? b['Payment Verification'] : '', b['Status'] || 'New'].filter(Boolean).join(' · ');
    OJ_APP.openModal(`Message About ${bookingId}`, `
      <form id="oj-msg-ord-form">
        <div class="notice mb-2" style="font-size:0.78rem;">
          <span class="badge badge-emerald" style="margin-bottom:0.25rem;">Order Context Attached</span><br>
          <code>${OJ_APP.esc(bookingId)}</code> <strong>${OJ_APP.esc(b['Item Title'])}</strong>
          <div class="text-muted" style="margin-top:0.2rem;">${OJ_APP.esc(summary)}</div>
        </div>
        <div class="form-group"><textarea class="form-control" name="body" required placeholder="Ask about payment verification, dispatch, delivery time, changes…"></textarea></div>
      </form>`, [
      { label: 'Cancel', className: 'btn-ghost', onClick: () => OJ_APP.closeModal() },
      { label: 'Send Message', className: 'btn-primary', onClick: async () => {
        const f = document.getElementById('oj-msg-ord-form');
        if (!f.reportValidity()) return;
        const res = await OJ_API.call('messages.send', {
          contextType: 'Order', referenceId: bookingId, bookingId, postId: b['Post ID'] || '',
          contextLink: b['Post ID'] ? ('#post/' + b['Post ID']) : '#saved',
          contextSummary: summary, retailerHandle: b['Handle'] || 'oj',
          productId: b['Product ID'] || '', productTitle: b['Item Title'] || '', body: f.body.value
        });
        if (!res.ok) return OJ_APP.toast(res.error, 'error');
        OJ_APP.closeModal();
        OJ_APP.toast('Message sent with order details!', 'success');
      }}
    ], 'modal-sm');
  },

  async renderMessagesPage(main) {
    const u = OJ_APP.state.workspace && OJ_APP.state.workspace.user;
    if (!u) { main.innerHTML = `<div class="card empty-state"><div style="width:44px;height:44px;margin:0 auto 0.6rem;color:#52525b;">${this.SVG.msg}</div><h4>Sign in to message sellers</h4><p>Chat directly with OJ retailers inside the platform.</p><button class="btn btn-primary btn-sm" onclick="OJ_STORE.go('profile')">Sign In / Sign Up</button></div>`; return; }
    const res = await OJ_API.call('messages.list', {});
    const msgs = (res && res.ok && res.messages) || [];
    const threads = {};
    msgs.forEach(m => {
      const tid = m['Thread ID'] || 'general';
      if (!threads[tid]) threads[tid] = {
        threadId: tid, handle: m['Retailer Handle'],
        contextType: m['Context Type'] || (String(m['Reference ID'] || '').startsWith('OJ-BK-') ? 'Order' : 'Product'),
        referenceId: m['Reference ID'] || m['Product ID'] || '',
        contextLink: m['Context Link'] || '',
        contextSummary: m['Context Summary'] || '',
        productTitle: m['Product Title'], productId: m['Product ID'], items: []
      };
      threads[tid].items.push(m);
    });
    const list = Object.values(threads);
    main.innerHTML = `<div class="feed-topbar"><strong style="font-size:1.05rem;">Messages</strong></div>
      ${list.length ? `<div class="flex" style="flex-direction:column;gap:0.85rem;">${list.map(t => `
        <div class="card">
          <div class="flex justify-between items-center flex-wrap gap-1 mb-1">
            <strong>@${OJ_APP.esc(t.handle)}</strong>
            <div class="flex gap-1 items-center"><span class="badge ${t.contextType === 'Order' ? 'badge-emerald' : 'badge-gold'}">${OJ_APP.esc(t.contextType)}</span>${t.referenceId ? `<code>${OJ_APP.esc(t.referenceId)}</code>` : ''}</div>
          </div>
          ${t.productTitle || t.contextSummary ? `<div class="notice mb-1" style="padding:0.45rem 0.7rem;font-size:0.75rem;display:flex;justify-content:space-between;align-items:center;gap:0.5rem;"><span><strong>${OJ_APP.esc(t.productTitle || '')}</strong>${t.contextSummary ? ' — ' + OJ_APP.esc(t.contextSummary) : ''}</span>${t.contextLink && t.contextLink.startsWith('#post/') ? `<button class="btn btn-ghost btn-sm" onclick="location.hash='${OJ_APP.esc(t.contextLink)}'">View ↗</button>` : ''}</div>` : ''}
          <div style="max-height:220px;overflow-y:auto;padding:0.5rem 0;border-top:1px solid #242427;border-bottom:1px solid #242427;margin:0.5rem 0;">
            ${t.items.map(m => `<div style="margin-bottom:0.45rem;text-align:${m['Sender Username'] === u.username ? 'right' : 'left'};"><span style="display:inline-block;padding:0.42rem 0.72rem;border-radius:10px;background:${m['Sender Username'] === u.username ? '#16a34a' : '#1c1c1f'};color:#fff;font-size:0.84rem;max-width:85%;text-align:left;">${OJ_APP.esc(m['Body'])}</span></div>`).join('')}
          </div>
          <form class="flex gap-1" onsubmit="event.preventDefault();OJ_API.call('messages.send',{threadId:'${OJ_APP.esc(t.threadId)}',contextType:'${OJ_APP.esc(t.contextType)}',referenceId:'${OJ_APP.esc(t.referenceId)}',contextLink:'${OJ_APP.esc(t.contextLink)}',contextSummary:'${OJ_APP.esc(t.contextSummary)}',retailerHandle:'${OJ_APP.esc(t.handle)}',productId:'${OJ_APP.esc(t.productId)}',productTitle:'${OJ_APP.esc(t.productTitle)}',body:this.body.value}).then(()=>{this.reset();OJ_STORE.renderMessagesPage(document.getElementById('oj-store-main'));});">
            <input class="form-control" name="body" required placeholder="Write a message…"><button class="btn btn-primary btn-sm" type="submit">Send</button>
          </form>
        </div>`).join('')}</div>` : `<div class="card empty-state"><h4>No messages yet</h4><p>Tap <strong>Message</strong> on any product or order to start a chat.</p></div>`}`;
  },

  // ------------------------------------------------------------------
  // ACCOUNT / SIGN IN / SIGN UP (#profile)
  // ------------------------------------------------------------------
  renderAccountTab(main) {
    const ws = OJ_APP.state.workspace;
    const u = ws && ws.user;
    if (!u) {
      const isSignup = this.state.authMode === 'signup';
      main.innerHTML = `
        <div class="card mb-2" style="padding:1.7rem 1.35rem;max-width:460px;margin:0 auto 1rem;">
          <div class="text-center mb-2">
            <img src="./icons/logo.svg?v=4" alt="OJ" style="width:52px;height:52px;margin:0 auto 0.65rem;">
            <h2 class="mt-0 mb-1">${isSignup ? 'Create Account' : 'Sign In'}</h2>
            <p class="text-muted mb-0" style="font-size:0.82rem;">${isSignup ? 'Free buyer account for fast checkout & messaging.' : 'One login for Customers, Staff & Founder.'}</p>
          </div>
          <div class="ig-tabs" style="margin-bottom:1rem;">
            <button class="ig-tab ${!isSignup ? 'active' : ''}" onclick="OJ_STORE.state.authMode='login';OJ_STORE.renderCurrent()">Sign In</button>
            <button class="ig-tab ${isSignup ? 'active' : ''}" onclick="OJ_STORE.state.authMode='signup';OJ_STORE.renderCurrent()">Sign Up</button>
          </div>
          ${isSignup ? `
            <form onsubmit="OJ_STORE.handleCustomerSignup(event)">
              <div class="form-grid">
                <div class="form-group full"><label class="form-label">Full Name *</label><input class="form-control" name="fullName" required></div>
                <div class="form-group"><label class="form-label">Mobile / WhatsApp *</label><input class="form-control" name="mobile" required></div>
                <div class="form-group"><label class="form-label">Email</label><input class="form-control" type="email" name="email"></div>
                <div class="form-group"><label class="form-label">Username *</label><input class="form-control" name="username" required minlength="3"></div>
                <div class="form-group"><label class="form-label">Password (min 6) *</label><input class="form-control" type="password" name="password" required minlength="6"></div>
                <div class="form-group"><label class="form-label">City</label><input class="form-control" name="city"></div>
                <div class="form-group"><label class="form-label">State</label><input class="form-control" name="state"></div>
                <div class="form-group full"><label class="form-label">Delivery Address</label><input class="form-control" name="address"></div>
              </div>
              <button class="btn btn-primary w-full mt-1" type="submit">Create Account</button>
            </form>` : `
            <form onsubmit="OJ_APP.handleLogin(event, 'auto')">
              <div class="form-group"><label class="form-label">Username</label><input class="form-control" name="username" required autocomplete="username"></div>
              <div class="form-group"><label class="form-label">Password</label><input class="form-control" type="password" name="password" required autocomplete="current-password"></div>
              <button class="btn btn-primary w-full mt-1" type="submit">Sign In</button>
            </form>`}
        </div>`;
      return;
    }

    if (u.roleCode === 'CUSTOMER') {
      main.innerHTML = `
        <section class="ig-profile">
          <div class="ig-avatar-ring"><div class="ig-avatar-inner" style="font-size:1.7rem;font-weight:800;">${OJ_APP.esc(String(u.fullName || u.username).slice(0, 1).toUpperCase())}</div></div>
          <div style="flex:1;">
            <h1 class="ig-handle">${OJ_APP.esc(u.fullName || u.username)}</h1>
            <div class="text-muted" style="font-size:0.82rem;">@${OJ_APP.esc(u.username)} · Customer</div>
            <div class="ig-profile-actions mt-1">
              <button class="btn btn-primary btn-sm" onclick="OJ_STORE.go('saved')">My Orders</button>
              <button class="btn btn-secondary btn-sm" onclick="OJ_STORE.go('messages')">Messages</button>
              <button class="btn btn-danger btn-sm" onclick="OJ_APP.logout()">Logout</button>
            </div>
          </div>
        </section>
        <div class="card">
          <h3 class="mt-0 mb-2">Delivery Details</h3>
          <form onsubmit="OJ_STORE.handleSaveCustProfile(event)">
            <div class="form-grid">
              <div class="form-group"><label class="form-label">Full Name</label><input class="form-control" name="fullName" value="${OJ_APP.esc(u.fullName || '')}"></div>
              <div class="form-group"><label class="form-label">Mobile</label><input class="form-control" name="mobile" value="${OJ_APP.esc(u.mobile || '')}"></div>
              <div class="form-group"><label class="form-label">Email</label><input class="form-control" name="email" value="${OJ_APP.esc(u.email || '')}"></div>
              <div class="form-group"><label class="form-label">City</label><input class="form-control" name="city" value="${OJ_APP.esc(u.city || '')}"></div>
              <div class="form-group"><label class="form-label">State</label><input class="form-control" name="state" value="${OJ_APP.esc(u.state || '')}"></div>
              <div class="form-group"><label class="form-label">Address</label><input class="form-control" name="address" value="${OJ_APP.esc(u.address || '')}"></div>
            </div>
            <button class="btn btn-primary btn-sm mt-1" type="submit">Save Profile</button>
          </form>
        </div>`;
      return;
    }

    const isFounder = u.roleCode === 'FOUNDER';
    main.innerHTML = `
      <section class="ig-profile">
        <div class="ig-avatar-ring"><div class="ig-avatar-inner" style="font-size:1.8rem;font-weight:800;">${OJ_APP.esc(String(u.fullName || u.username).slice(0, 1).toUpperCase())}</div></div>
        <div style="flex:1;">
          <div class="ig-handle-row"><h1 class="ig-handle">${OJ_APP.esc(u.fullName || u.username)}</h1><span class="badge badge-emerald">${OJ_APP.esc(u.roleName || u.roleCode)}</span></div>
          <div class="text-muted" style="font-size:0.82rem;">@${OJ_APP.esc(u.username)}${u.department ? ' · ' + OJ_APP.esc(u.department) : ''}</div>
          <div class="ig-profile-actions mt-1">
            <button class="btn btn-primary btn-sm" onclick="OJ_APP.navigate('dashboard',{module:'overview'})">Open Dashboard</button>
            ${isFounder || OJ_APP.can('website', 'add') ? `<button class="btn btn-emerald btn-sm" onclick="OJ_APP.navigate('dashboard',{module:'website'});setTimeout(()=>OJ_MGMT.openPostStudioModal(),150);">+ Post Product</button>` : ''}
            <button class="btn btn-danger btn-sm" onclick="OJ_APP.logout()">Logout</button>
          </div>
        </div>
      </section>
      <div class="ig-menu-list">
        <button class="ig-menu-item" onclick="OJ_APP.navigate('dashboard',{module:'bookings'})"><span class="ig-menu-left">${this.SVG.cart}<span>Manage Orders & Auto-Invoice</span></span><span>→</span></button>
        <button class="ig-menu-item" onclick="OJ_APP.navigate('dashboard',{module:'stock_movements'})"><span class="ig-menu-left">${this.SVG.grid}<span>Stock Movement Portal</span></span><span>→</span></button>
        <button class="ig-menu-item" onclick="OJ_APP.navigate('dashboard',{module:'messages'})"><span class="ig-menu-left">${this.SVG.msg}<span>Customer Messages Inbox</span></span><span>→</span></button>
        <button class="ig-menu-item" onclick="OJ_APP.navigate('dashboard',{module:'departments'})"><span class="ig-menu-left">${this.SVG.store}<span>Manage Departments</span></span><span>→</span></button>
      </div>`;
  },

  async handleCustomerSignup(e) {
    e.preventDefault();
    const f = e.target;
    OJ_APP.setLoading(true);
    try {
      const res = await OJ_API.call('auth.registerCustomer', {
        fullName: f.fullName.value, mobile: f.mobile.value, email: f.email.value,
        username: f.username.value, password: f.password.value,
        city: f.city.value, state: f.state.value, address: f.address.value
      });
      if (!res.ok) return OJ_APP.toast(res.error || 'Sign up failed.', 'error');
      OJ_API.setToken(res.token);
      OJ_APP.state.workspace = { ok: true, user: res.user, notifications: [], messages: [] };
      OJ_APP.toast('Account created!', 'success');
      this.go('home');
    } finally { OJ_APP.setLoading(false); }
  },

  async handleSaveCustProfile(e) {
    e.preventDefault();
    const f = e.target;
    const res = await OJ_API.call('auth.updateProfile', { fullName: f.fullName.value, mobile: f.mobile.value, email: f.email.value, city: f.city.value, state: f.state.value, address: f.address.value });
    if (!res.ok) return OJ_APP.toast(res.error, 'error');
    OJ_APP.state.workspace.user = res.user;
    OJ_APP.toast('Profile saved!', 'success');
  },

  // ------------------------------------------------------------------
  // BUSINESS DIRECTORY & PROFILES
  // ------------------------------------------------------------------
  renderBusinesses(main) {
    const list = this._dir.profiles.filter(p => p.handle !== 'oj');
    main.innerHTML = `<div class="feed-topbar"><strong style="font-size:1.05rem;">OJ Businesses</strong><span class="badge">${list.length}</span></div>
      <div class="card">${list.map(p => `<div class="prof-row" onclick="OJ_STORE.go('user-profile',{handle:'${OJ_APP.esc(p.handle)}'})"><div class="prof-row-main"><div class="ig-mini-avatar"><img src="${OJ_APP.esc(p.avatarUrl || './icons/logo.svg?v=4')}" onerror="this.src='./icons/logo.svg?v=4'"></div><div><span class="prof-row-title">${OJ_APP.esc(p.name)}</span><span class="prof-row-sub">@${OJ_APP.esc(p.handle)} · ${OJ_APP.esc(p.location)}</span></div></div><span class="text-dim">→</span></div>`).join('')}</div>`;
  },

  renderBusinessProfile(main, handle) {
    const p = this._dir.profilesMap[handle] || this._dir.profilesMap.oj;
    const items = p.handle === 'oj' ? this._dir.posts : this._dir.posts.filter(x => x.handle === p.handle);
    main.innerHTML = `
      <section class="ig-profile">
        <div class="ig-avatar-ring"><div class="ig-avatar-inner"><img class="${p.isSvgAvatar ? '' : 'cover'}" src="${OJ_APP.esc(p.avatarUrl || './icons/logo.svg?v=4')}" onerror="this.src='./icons/logo.svg?v=4'"></div></div>
        <div style="flex:1;">
          <div class="ig-handle-row"><h1 class="ig-handle">${OJ_APP.esc(p.name)}</h1><span class="ig-verified">✓</span></div>
          <div class="text-muted" style="font-size:0.8rem;">@${OJ_APP.esc(p.handle)} · ${OJ_APP.esc(p.location)}</div>
          <p class="ig-bio mt-1">${OJ_APP.esc(p.bio)}</p>
          <div class="ig-profile-actions">
            <button class="btn btn-primary btn-sm" onclick="OJ_STORE.go('catalog',{handle:'${OJ_APP.esc(p.handle)}'})">Catalog</button>
            <a class="btn btn-emerald btn-sm" href="${OJ_APP.waLink(`Hello OJ, enquiry for ${p.name}.`)}" target="_blank" rel="noopener">WhatsApp</a>
            <button class="btn btn-ghost btn-sm" onclick="OJ_STORE.copyLink('#/@${OJ_APP.esc(p.handle)}','${OJ_APP.esc(p.name)}')">Share</button>
          </div>
        </div>
      </section>
      ${this.renderGridHtml(items)}`;
  },

  renderCatalog(main, handle) {
    const p = this._dir.profilesMap[handle] || this._dir.profilesMap.oj;
    const items = p.handle === 'oj' ? this._dir.posts : this._dir.posts.filter(x => x.handle === p.handle);
    main.innerHTML = `
      <div class="flex justify-between items-center flex-wrap gap-2 mb-2">
        <div><button class="btn btn-ghost btn-sm mb-1" onclick="OJ_STORE.go('user-profile',{handle:'${OJ_APP.esc(p.handle)}'})">← @${OJ_APP.esc(p.handle)}</button><h2 class="mt-0 mb-0">${OJ_APP.esc(p.name)} — Catalog</h2></div>
        <div class="flex gap-1">${p.catalogueLink ? `<a class="btn btn-primary btn-sm" href="${OJ_APP.esc(p.catalogueLink)}" target="_blank" rel="noopener">PDF Catalog</a>` : ''}<button class="btn btn-secondary btn-sm" onclick="OJ_STORE.copyLink('#catalog/@${OJ_APP.esc(p.handle)}','${OJ_APP.esc(p.name)} Catalog')">Share Catalog</button></div>
      </div>
      ${this.renderGridHtml(items)}`;
  },

  // ------------------------------------------------------------------
  // MODERN MENU SHEET (Single clean list — zero duplicates!)
  // ------------------------------------------------------------------
  openPortalMenu() {
    const loggedIn = !!(OJ_APP.state.workspace && OJ_APP.state.workspace.user);
    OJ_APP.openModal('Menu', `
      <div class="ig-menu-list">
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_STORE.go('businesses')"><span class="ig-menu-left">${this.SVG.store}<span>OJ Businesses</span></span><span class="text-dim">→</span></button>
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_STORE.go('user-profile',{handle:'oj'})"><span class="ig-menu-left">${this.SVG.user}<span>About OJ (Orb Nexus JobNst)</span></span><span class="text-dim">→</span></button>
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_PWA.triggerInstall()"><span class="ig-menu-left">${this.SVG.download}<span>Install Android App</span></span><span class="text-dim">↓</span></button>
        <a class="ig-menu-item" href="${OJ_APP.waLink()}" target="_blank" rel="noopener"><span class="ig-menu-left">${this.SVG.phone}<span>WhatsApp Support (6005753920)</span></span><span class="text-dim">↗</span></a>
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_STORE.go('profile')"><span class="ig-menu-left">${this.SVG.user}<span>${loggedIn ? 'My Account & Dashboard' : 'Sign In / Sign Up'}</span></span><span class="text-dim">→</span></button>
      </div>`, [{ label: 'Close', className: 'btn-ghost', onClick: () => OJ_APP.closeModal() }], 'modal-sm');
  }
};
