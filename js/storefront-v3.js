/**
 * OJ — Orb Nexus JobNst v3.0 Storefront Commerce OS Extensions
 * Cleanly extends OJ_STORE with:
 * - Shopping Cart (#cart) + live badge count + single-click checkout
 * - Customer Sign Up + Profile Edit + auto-filled checkout
 * - Search Filters (Department, Min/Max Price, In Stock, Discounted, Sort)
 * - Related Products below every Product Detail page (#post/<id>)
 * - In-App Notifications Center (#notifications + unread badge)
 * - On-Website Customer <-> Retailer Messaging (#messages)
 */
(function () {
  const S = window.OJ_STORE;
  if (!S) return;

  S.state.filters = { dept: '', minPrice: '', maxPrice: '', inStock: false, discounted: false, sort: 'newest' };
  S.state.authMode = 'login'; // login | signup

  // ------------------------------------------------------------------
  // CART HELPERS
  // ------------------------------------------------------------------
  S.getCart = function () { return S.getLS('oj_cart_v3', []); };
  S.saveCart = function (items) { S.setLS('oj_cart_v3', items); };
  S.getCartCount = function () { return S.getCart().reduce((sum, i) => sum + (Number(i.qty) || 1), 0); };

  S.addToCart = function (postId) {
    const p = S._postMap && S._postMap[postId];
    if (!p) return;
    if (p.stockQty === 0) return OJ_APP.toast('Sorry, this product is out of stock.', 'error');
    const sel = (S._selectedVariant && S._selectedVariant[postId]) || {};
    const color = sel.color || (Array.isArray(p.colors) && p.colors[0]) || '';
    const size = sel.size || (Array.isArray(p.sizes) && p.sizes[0]) || '';
    const key = `${p.id}__${color}__${size}`;
    const cart = S.getCart();
    const existing = cart.find(x => x.key === key);
    if (existing) existing.qty += 1;
    else cart.push({
      key, postId: p.id, productId: p.productId || p.id, sku: p.sku || '',
      handle: p.handle, profileName: p.profileName, title: p.title,
      image: p.images[0] || '', color, size,
      mrp: Number(p.mrp) || 0, unitPrice: Number(p.sellingPrice) || 0,
      qty: 1, whatsappNumber: p.whatsappNumber || '6005753920',
      shareLink: S.shareUrl('#post/' + p.id)
    });
    S.saveCart(cart);
    OJ_APP.toast(`Added "${p.title}" to cart!`, 'success');
    if (S.state.route === 'cart') S.renderCurrent();
    else S.updateBadges();
  };

  S.updateCartQty = function (idx, delta) {
    const cart = S.getCart();
    if (!cart[idx]) return;
    cart[idx].qty = Math.max(0, (Number(cart[idx].qty) || 1) + delta);
    if (cart[idx].qty === 0) cart.splice(idx, 1);
    S.saveCart(cart);
    S.renderCurrent();
    S.updateBadges();
  };

  S.updateBadges = function () {
    const cc = S.getCartCount();
    document.querySelectorAll('[data-cart-badge]').forEach(el => {
      el.textContent = cc > 0 ? `(${cc})` : '';
    });
    const ws = OJ_APP.state.workspace;
    const unread = ws && Array.isArray(ws.notifications) ? ws.notifications.filter(n => String(n['Is Read']).toUpperCase() !== 'TRUE').length : 0;
    document.querySelectorAll('[data-notif-badge]').forEach(el => {
      el.textContent = unread > 0 ? `(${unread})` : '';
    });
  };

  // Extend route parser for #cart, #messages, #notifications
  const origParse = S.parseHashRoute.bind(S);
  S.parseHashRoute = function (h) {
    const clean = String(h || 'home').replace(/^#/, '');
    if (['cart', 'messages', 'notifications'].includes(clean)) {
      S.state.route = clean;
      return true;
    }
    return origParse(h);
  };

  // Extend renderCurrent for new routes + auto-refresh badges
  const origRenderCur = S.renderCurrent.bind(S);
  S.renderCurrent = function () {
    const main = document.getElementById('oj-store-main');
    if (!main) return;
    const r = S.state.route;
    if (r === 'cart') S.renderCart(main);
    else if (r === 'messages') S.renderMessagesPage(main);
    else if (r === 'notifications') S.renderNotificationsPage(main);
    else origRenderCur();
    S.updateBadges();
  };

  // Upgrade renderShell nav with Cart, Notifications, & Messages links cleanly
  const origShell = S.renderShell.bind(S);
  S.renderShell = function (root) {
    origShell(root);
    const nav = root.querySelector('.ig-rail-nav');
    if (nav) {
      const btn = (route, ico, label, badgeAttr) => {
        const b = document.createElement('button');
        b.className = 'ig-rail-item ' + (S.state.route === route ? 'active' : '');
        b.innerHTML = `<span class="ig-rail-ico">${ico}</span><span>${label} <strong ${badgeAttr || ''} style="color:#38bdf8;font-size:0.78rem;"></strong></span>`;
        b.onclick = () => S.go(route);
        return b;
      };
      nav.appendChild(btn('cart', '🛒', 'Cart', 'data-cart-badge'));
      nav.appendChild(btn('notifications', '🔔', 'Alerts', 'data-notif-badge'));
      nav.appendChild(btn('messages', '💬', 'Messages', ''));
    }
    S.updateBadges();
  };

  // Add Product ID, "Add to Cart", and "Message Seller" onto every Product Post Card
  const origPostCard = S.renderPostCard.bind(S);
  S.renderPostCard = function (p) {
    let html = origPostCard(p);
    // Insert Product ID pill neatly after title
    if (p.productId) {
      html = html.replace(
        `<span style="font-size:0.71rem;color:var(--text-muted);">${OJ_APP.esc(p.location)}</span>`,
        `<span style="font-size:0.71rem;color:var(--text-muted);">${OJ_APP.esc(p.location)} · ${OJ_APP.esc(p.productId)}</span>`
      );
    }
    // Insert Add to Cart + Message Seller buttons inside action row
    const extraBtns = `
      ${p.stockQty !== 0 && !p.inquiryOnly ? `<button class="btn btn-secondary btn-sm" onclick="OJ_STORE.addToCart('${OJ_APP.esc(p.id)}')">+ Cart</button>` : ''}
      <button class="btn btn-ghost btn-sm" onclick="OJ_STORE.openMessageSellerModal('${OJ_APP.esc(p.id)}')">Message</button>`;
    html = html.replace(
      `<button class="btn btn-primary btn-sm" ${p.stockQty === 0 ? 'disabled' : ''} onclick="OJ_STORE.openBookingModal('${OJ_APP.esc(p.id)}')">`,
      extraBtns + `<button class="btn btn-primary btn-sm" ${p.stockQty === 0 ? 'disabled' : ''} onclick="OJ_STORE.openBookingModal('${OJ_APP.esc(p.id)}')">`
    );
    return html;
  };

  // ------------------------------------------------------------------
  // RELATED PRODUCTS BELOW PRODUCT DETAIL PAGE (#post/<id>)
  // ------------------------------------------------------------------
  S.renderPostPage = function (main, postId) {
    const p = S._postMap && S._postMap[postId];
    if (!p) {
      main.innerHTML = `<div class="card empty-state"><h4>Product not found</h4><p>It may have been removed from the catalog.</p><button class="btn btn-primary btn-sm" onclick="OJ_STORE.go('explore')">Explore All</button></div>`;
      return;
    }
    const { posts } = S._dir;
    const related = posts.filter(x => {
      if (x.id === p.id) return false;
      if (p.department && x.department === p.department) return true;
      if (x.handle === p.handle) return true;
      return x.tags.some(t => p.tags.includes(t));
    }).slice(0, 6);

    main.innerHTML = `
      <div class="mb-2"><button class="btn btn-ghost btn-sm" onclick="history.back()">← Back</button></div>
      ${S.renderPostCard(p)}
      ${related.length ? `
        <div class="mt-3">
          <h3 class="mt-0 mb-2" style="font-size:1rem;">Related Products</h3>
          ${S.renderGridHtml(related)}
        </div>` : ''}`;
  };

  // ------------------------------------------------------------------
  // SEARCH FILTERS (Price Range, Dept, In Stock, Discounted, Sort)
  // ------------------------------------------------------------------
  const origSearch = S.renderSearch.bind(S);
  S.renderSearch = function (main) {
    origSearch(main);
    const { posts } = S._dir;
    const depts = Array.from(new Set(posts.map(p => p.department).filter(Boolean)));
    const f = S.state.filters;
    const filterBar = document.createElement('div');
    filterBar.className = 'card mb-2';
    filterBar.style.padding = '0.85rem';
    filterBar.innerHTML = `
      <div class="flex flex-wrap gap-1 items-center">
        <select class="form-control" style="width:auto;min-width:130px;padding:0.4rem 0.6rem;font-size:0.8rem;" onchange="OJ_STORE.state.filters.dept=this.value;OJ_STORE.renderSearchContent();">
          <option value="">All Departments</option>
          ${depts.map(d => `<option value="${OJ_APP.esc(d)}" ${f.dept === d ? 'selected' : ''}>${OJ_APP.esc(d)}</option>`).join('')}
        </select>
        <input type="number" class="form-control" style="width:92px;padding:0.4rem 0.6rem;font-size:0.8rem;" placeholder="Min ₹" value="${OJ_APP.esc(f.minPrice)}" oninput="OJ_STORE.state.filters.minPrice=this.value;OJ_STORE.renderSearchContent();">
        <input type="number" class="form-control" style="width:92px;padding:0.4rem 0.6rem;font-size:0.8rem;" placeholder="Max ₹" value="${OJ_APP.esc(f.maxPrice)}" oninput="OJ_STORE.state.filters.maxPrice=this.value;OJ_STORE.renderSearchContent();">
        <select class="form-control" style="width:auto;padding:0.4rem 0.6rem;font-size:0.8rem;" onchange="OJ_STORE.state.filters.sort=this.value;OJ_STORE.renderSearchContent();">
          <option value="newest" ${f.sort === 'newest' ? 'selected' : ''}>Newest</option>
          <option value="price_asc" ${f.sort === 'price_asc' ? 'selected' : ''}>Price: Low → High</option>
          <option value="price_desc" ${f.sort === 'price_desc' ? 'selected' : ''}>Price: High → Low</option>
          <option value="discount" ${f.sort === 'discount' ? 'selected' : ''}>Biggest Discount</option>
        </select>
        <label class="checkbox-label" style="font-size:0.78rem;"><input type="checkbox" ${f.inStock ? 'checked' : ''} onchange="OJ_STORE.state.filters.inStock=this.checked;OJ_STORE.renderSearchContent();"> In Stock</label>
        <label class="checkbox-label" style="font-size:0.78rem;"><input type="checkbox" ${f.discounted ? 'checked' : ''} onchange="OJ_STORE.state.filters.discounted=this.checked;OJ_STORE.renderSearchContent();"> On Offer</label>
      </div>`;
    const body = document.getElementById('oj-search-body');
    if (body && body.parentElement) body.parentElement.insertBefore(filterBar, body);
  };

  const origSearchContent = S.renderSearchContent.bind(S);
  S.renderSearchContent = function () {
    const f = S.state.filters;
    const origDir = S._dir;
    const filteredPosts = origDir.posts.filter(p => {
      if (f.dept && p.department !== f.dept) return false;
      if (f.minPrice !== '' && (Number(p.sellingPrice) || 0) < Number(f.minPrice)) return false;
      if (f.maxPrice !== '' && (Number(p.sellingPrice) || 0) > Number(f.maxPrice)) return false;
      if (f.inStock && p.stockQty === 0) return false;
      if (f.discounted && !(Number(p.discountPercent) > 0)) return false;
      return true;
    });
    if (f.sort === 'price_asc') filteredPosts.sort((a, b) => (a.sellingPrice || 9999999) - (b.sellingPrice || 9999999));
    else if (f.sort === 'price_desc') filteredPosts.sort((a, b) => (b.sellingPrice || 0) - (a.sellingPrice || 0));
    else if (f.sort === 'discount') filteredPosts.sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0));
    S._dir = { ...origDir, posts: filteredPosts };
    origSearchContent();
    S._dir = origDir;
  };

  // ------------------------------------------------------------------
  // SHOPPING CART & ONE-CLICK CHECKOUT (#cart)
  // ------------------------------------------------------------------
  S.renderCart = function (main) {
    const cart = S.getCart();
    const u = (OJ_APP.state.workspace && OJ_APP.state.workspace.user) || {};
    const subtotal = cart.reduce((s, i) => s + (Number(i.unitPrice) || 0) * (Number(i.qty) || 1), 0);
    const mrpTotal = cart.reduce((s, i) => s + (Number(i.mrp || i.unitPrice) || 0) * (Number(i.qty) || 1), 0);
    const savings = Math.max(0, mrpTotal - subtotal);

    main.innerHTML = `
      <div class="feed-topbar"><strong style="font-size:1.05rem;">Shopping Cart (${S.getCartCount()})</strong></div>
      ${!cart.length ? `<div class="card empty-state"><div class="empty-icon">🛒</div><h4>Your cart is empty</h4><p>Add products from Home, Search, or any business profile to order together.</p><button class="btn btn-primary btn-sm" onclick="OJ_STORE.go('explore')">Browse Products</button></div>`
      : `<div class="grid grid-2">
          <div class="flex" style="flex-direction:column;gap:0.75rem;">
            ${cart.map((it, idx) => `
              <div class="card flex gap-2 items-center" style="padding:0.85rem;">
                <div style="width:68px;height:68px;border-radius:8px;overflow:hidden;background:#1c1c1e;flex-shrink:0;">
                  ${it.image ? `<img src="${OJ_APP.esc(it.image)}" style="width:100%;height:100%;object-fit:cover;">` : ''}
                </div>
                <div style="flex:1;min-width:0;">
                  <strong style="font-size:0.88rem;display:block;">${OJ_APP.esc(it.title)}</strong>
                  <span class="text-muted" style="font-size:0.74rem;">@${OJ_APP.esc(it.handle)}${it.color ? ' · ' + OJ_APP.esc(it.color) : ''}${it.size ? ' · ' + OJ_APP.esc(it.size) : ''}</span>
                  <div class="mt-1"><strong>₹${((Number(it.unitPrice) || 0) * it.qty).toLocaleString('en-IN')}</strong></div>
                </div>
                <div class="flex items-center gap-1">
                  <button class="btn btn-secondary btn-sm" onclick="OJ_STORE.updateCartQty(${idx},-1)">−</button>
                  <strong style="min-width:20px;text-align:center;">${it.qty}</strong>
                  <button class="btn btn-secondary btn-sm" onclick="OJ_STORE.updateCartQty(${idx},1)">+</button>
                </div>
              </div>`).join('')}
          </div>
          <div class="card">
            <h3 class="mt-0 mb-2">Checkout</h3>
            <form id="oj-cart-checkout-form">
              <input type="text" name="_hp" style="display:none;" tabindex="-1" autocomplete="off">
              <div class="form-group"><label class="form-label">Full Name *</label><input class="form-control" name="customerName" value="${OJ_APP.esc(u.fullName || '')}" required></div>
              <div class="form-group"><label class="form-label">Mobile / WhatsApp *</label><input class="form-control" name="customerPhone" value="${OJ_APP.esc(u.mobile || '')}" required></div>
              <div class="form-group"><label class="form-label">Delivery Address *</label><textarea class="form-control" name="location" required>${OJ_APP.esc([u.address, u.city, u.state].filter(Boolean).join(', '))}</textarea></div>
              <div class="form-group"><label class="form-label">Payment Preference</label><select class="form-control" name="paymentPreference"><option>Cash on Delivery</option><option>UPI on Confirmation</option><option>Bank Transfer</option></select></div>
              <div style="border-top:1px solid #262626;padding-top:0.75rem;margin-top:0.75rem;font-size:0.86rem;">
                ${savings > 0 ? `<div class="flex justify-between text-emerald mb-1"><span>You Save</span><strong>₹${savings.toLocaleString('en-IN')}</strong></div>` : ''}
                <div class="flex justify-between" style="font-size:1.05rem;"><strong>Total</strong><strong>₹${subtotal.toLocaleString('en-IN')}</strong></div>
              </div>
              <button class="btn btn-primary w-full mt-2" type="button" onclick="OJ_STORE.submitCartCheckout()">Place Order</button>
            </form>
          </div>
        </div>`}`;
  };

  S.submitCartCheckout = async function () {
    const f = document.getElementById('oj-cart-checkout-form');
    if (!f || !f.reportValidity()) return;
    const cart = S.getCart();
    if (!cart.length) return;
    OJ_APP.setLoading(true);
    try {
      const res = await OJ_API.call('cart.checkout', {
        _hp: f._hp.value, items: cart,
        customerName: f.customerName.value, customerPhone: f.customerPhone.value,
        location: f.location.value, paymentPreference: f.paymentPreference.value
      });
      if (!res.ok) return OJ_APP.toast(res.error || 'Checkout failed.', 'error');
      const mine = S.getLS('oj_my_bookings', []);
      (res.orders || []).forEach(o => mine.push(o));
      S.setLS('oj_my_bookings', mine);
      S.saveCart([]);
      S.updateBadges();
      OJ_APP.openModal('Order Placed!', `
        <div class="notice notice-emerald"><strong>${res.orders.length} order item(s)</strong> saved & retailer notified!</div>
        <p class="text-muted">Total: <strong>₹${Number(res.total || 0).toLocaleString('en-IN')}</strong></p>
        <a class="btn btn-emerald w-full" href="${OJ_APP.esc(res.whatsappLink)}" target="_blank" rel="noopener">Confirm on WhatsApp →</a>`, [
        { label: 'View My Orders', className: 'btn-secondary', onClick: () => { OJ_APP.closeModal(); S.state.savedTab = 'bookings'; S.go('saved'); } },
        { label: 'Done', className: 'btn-ghost', onClick: () => { OJ_APP.closeModal(); S.go('home'); } }
      ], 'modal-sm');
    } finally { OJ_APP.setLoading(false); }
  };

  // Auto-fill Buy / Order modal from logged-in user profile!
  const origBookModal = S.openBookingModal.bind(S);
  S.openBookingModal = function (postId) {
    origBookModal(postId);
    const u = OJ_APP.state.workspace && OJ_APP.state.workspace.user;
    if (!u) return;
    setTimeout(() => {
      const f = document.getElementById('oj-booking-form');
      if (!f) return;
      if (f.customerName && !f.customerName.value) f.customerName.value = u.fullName || '';
      if (f.customerPhone && !f.customerPhone.value) f.customerPhone.value = u.mobile || '';
      if (f.location && (!f.location.value || f.location.value === 'Global')) f.location.value = [u.address, u.city, u.state].filter(Boolean).join(', ');
    }, 30);
  };

  // ------------------------------------------------------------------
  // CUSTOMER SIGN UP + PROFILE EDIT INSIDE #profile
  // ------------------------------------------------------------------
  const origAccountTab = S.renderAccountTab.bind(S);
  S.renderAccountTab = function (main) {
    const ws = OJ_APP.state.workspace;
    const u = ws && ws.user;
    if (!u) {
      const isSignup = S.state.authMode === 'signup';
      main.innerHTML = `
        <div class="card mb-2" style="padding:1.6rem 1.3rem;">
          <div class="text-center mb-2">
            <img src="./icons/logo.svg?v=4" alt="OJ" style="width:52px;height:52px;margin:0 auto 0.6rem;">
            <h2 class="mt-0 mb-1">${isSignup ? 'Create Customer Account' : 'Sign In to OJ'}</h2>
            <p class="text-muted mb-0" style="font-size:0.83rem;">${isSignup ? 'Sign up once for faster checkout, order tracking & direct seller messaging.' : 'One login for Customers, Staff & Founder — role detected automatically.'}</p>
          </div>
          <div class="ig-tabs" style="margin-bottom:1rem;">
            <button class="ig-tab ${!isSignup ? 'active' : ''}" onclick="OJ_STORE.state.authMode='login';OJ_STORE.renderCurrent()">Sign In</button>
            <button class="ig-tab ${isSignup ? 'active' : ''}" onclick="OJ_STORE.state.authMode='signup';OJ_STORE.renderCurrent()">Sign Up</button>
          </div>
          ${isSignup ? `
            <form onsubmit="OJ_STORE.handleCustomerSignup(event)" style="max-width:420px;margin:0 auto;">
              <div class="form-grid">
                <div class="form-group full"><label class="form-label">Full Name *</label><input class="form-control" name="fullName" required></div>
                <div class="form-group"><label class="form-label">Mobile / WhatsApp *</label><input class="form-control" name="mobile" required></div>
                <div class="form-group"><label class="form-label">Email</label><input class="form-control" type="email" name="email"></div>
                <div class="form-group"><label class="form-label">Username *</label><input class="form-control" name="username" required minlength="3"></div>
                <div class="form-group"><label class="form-label">Password (min 6) *</label><input class="form-control" type="password" name="password" required minlength="6"></div>
                <div class="form-group"><label class="form-label">City</label><input class="form-control" name="city"></div>
                <div class="form-group"><label class="form-label">State</label><input class="form-control" name="state"></div>
                <div class="form-group full"><label class="form-label">Delivery Address</label><input class="form-control" name="address" placeholder="Street / Area / Landmark"></div>
              </div>
              <button class="btn btn-primary w-full mt-1" type="submit">Create Account</button>
            </form>` : `
            <form onsubmit="OJ_APP.handleLogin(event, 'auto')" style="max-width:340px;margin:0 auto;">
              <div class="form-group"><label class="form-label">Username</label><input class="form-control" name="username" required autocomplete="username"></div>
              <div class="form-group"><label class="form-label">Password</label><input class="form-control" type="password" name="password" required autocomplete="current-password"></div>
              <button class="btn btn-primary w-full mt-1" type="submit">Sign In</button>
            </form>`}
        </div>
        <div class="ig-menu-list">
          <button class="ig-menu-item" onclick="OJ_STORE.go('cart')"><span>Shopping Cart (${S.getCartCount()})</span><span>→</span></button>
          <button class="ig-menu-item" onclick="OJ_STORE.go('user-profile',{handle:'oj'})"><span>About OJ (Orb Nexus JobNst)</span><span>→</span></button>
          <button class="ig-menu-item" onclick="OJ_PWA.triggerInstall()"><span>Install OJ Android App</span><span>↓</span></button>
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
          <h3 class="mt-0 mb-2">Saved Delivery Details (Auto-fills on Checkout)</h3>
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

    origAccountTab(main);
  };

  S.handleCustomerSignup = async function (e) {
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
      OJ_APP.toast('Welcome to OJ, ' + res.user.fullName + '!', 'success');
      S.go('home');
    } finally { OJ_APP.setLoading(false); }
  };

  S.handleSaveCustProfile = async function (e) {
    e.preventDefault();
    const f = e.target;
    const res = await OJ_API.call('auth.updateProfile', {
      fullName: f.fullName.value, mobile: f.mobile.value, email: f.email.value,
      city: f.city.value, state: f.state.value, address: f.address.value
    });
    if (!res.ok) return OJ_APP.toast(res.error, 'error');
    OJ_APP.state.workspace.user = res.user;
    OJ_APP.toast('Profile saved!', 'success');
  };

  // Redirect Customer away from internal Dashboard after login
  const origHandleLogin = OJ_APP.handleLogin.bind(OJ_APP);
  OJ_APP.handleLogin = async function (e, portal) {
    e.preventDefault();
    const f = e.target;
    OJ_APP.setLoading(true);
    try {
      const res = await OJ_API.call('auth.login', { username: f.username.value, password: f.password.value, portal: 'auto' });
      if (!res.ok) return OJ_APP.toast(res.error || 'Invalid credentials', 'error');
      OJ_API.setToken(res.token);
      if (res.user.roleCode === 'CUSTOMER') {
        OJ_APP.state.workspace = { ok: true, user: res.user, notifications: [], messages: [] };
        OJ_APP.toast('Welcome back, ' + res.user.fullName + '!', 'success');
        S.go('home');
      } else {
        await OJ_APP.refreshWorkspace();
        OJ_APP.toast('Welcome, ' + (res.user.fullName || res.user.username) + '!', 'success');
        OJ_APP.navigate('dashboard', { module: 'overview' });
      }
    } finally { OJ_APP.setLoading(false); }
  };

  // ------------------------------------------------------------------
  // IN-APP NOTIFICATIONS (#notifications)
  // ------------------------------------------------------------------
  S.renderNotificationsPage = async function (main) {
    const u = OJ_APP.state.workspace && OJ_APP.state.workspace.user;
    if (!u) {
      main.innerHTML = `<div class="card empty-state"><div class="empty-icon">🔔</div><h4>Sign in to view notifications</h4><p>Get instant updates on orders, confirmations, invoices, low stock & messages.</p><button class="btn btn-primary btn-sm" onclick="OJ_STORE.go('profile')">Sign In / Sign Up</button></div>`;
      return;
    }
    const res = await OJ_API.call('notifications.list', {});
    const list = (res && res.ok && res.notifications) || [];
    main.innerHTML = `
      <div class="feed-topbar">
        <strong style="font-size:1rem;">Notifications</strong>
        ${list.length ? `<button class="btn btn-ghost btn-sm" onclick="OJ_API.call('notifications.markRead',{all:true}).then(()=>{OJ_STORE.renderNotificationsPage(document.getElementById('oj-store-main'));})">Mark all read</button>` : ''}
      </div>
      ${list.length ? `<div class="flex" style="flex-direction:column;gap:0.65rem;">${list.map(n => `
        <div class="card" style="padding:0.85rem;border-left:3px solid ${String(n['Is Read']).toUpperCase() === 'TRUE' ? '#262626' : '#38bdf8'};">
          <div class="flex justify-between items-center mb-1"><strong style="font-size:0.88rem;">${OJ_APP.esc(n['Title'])}</strong><span class="text-dim" style="font-size:0.7rem;">${OJ_APP.esc(String(n['Timestamp'] || '').slice(0, 16).replace('T', ' '))}</span></div>
          <p class="text-muted mb-0" style="font-size:0.82rem;">${OJ_APP.esc(n['Message'])}</p>
        </div>`).join('')}</div>`
      : `<div class="card empty-state"><div class="empty-icon">🔔</div><h4>All caught up!</h4><p>No notifications yet.</p></div>`}`;
  };

  // ------------------------------------------------------------------
  // ON-WEBSITE MESSAGING (#messages + "Message Seller")
  // ------------------------------------------------------------------
  S.openMessageSellerModal = function (postId) {
    const p = S._postMap && S._postMap[postId];
    if (!p) return;
    const u = OJ_APP.state.workspace && OJ_APP.state.workspace.user;
    if (!u) {
      OJ_APP.toast('Please sign in (or create a free account) to message the seller.', 'info');
      S.state.authMode = 'signup';
      S.go('profile');
      return;
    }
    OJ_APP.openModal(`Message @${p.handle} — ${p.title}`, `
      <form id="oj-msg-form">
        <div class="form-group"><label class="form-label">Your Message</label><textarea class="form-control" name="body" required placeholder="Ask about availability, custom sizes, bulk discount…"></textarea></div>
      </form>`, [
      { label: 'Cancel', className: 'btn-ghost', onClick: () => OJ_APP.closeModal() },
      { label: 'Send Message', className: 'btn-primary', onClick: async () => {
        const f = document.getElementById('oj-msg-form');
        if (!f.reportValidity()) return;
        const res = await OJ_API.call('messages.send', {
          retailerHandle: p.handle, productId: p.productId || p.id, productTitle: p.title, body: f.body.value
        });
        if (!res.ok) return OJ_APP.toast(res.error, 'error');
        OJ_APP.closeModal();
        OJ_APP.toast('Message sent!', 'success');
      }}
    ], 'modal-sm');
  };

  S.renderMessagesPage = async function (main) {
    const u = OJ_APP.state.workspace && OJ_APP.state.workspace.user;
    if (!u) {
      main.innerHTML = `<div class="card empty-state"><div class="empty-icon">💬</div><h4>Sign in to message sellers</h4><p>Chat directly with OJ businesses right here on the website.</p><button class="btn btn-primary btn-sm" onclick="OJ_STORE.go('profile')">Sign In / Sign Up</button></div>`;
      return;
    }
    const res = await OJ_API.call('messages.list', {});
    const msgs = (res && res.ok && res.messages) || [];
    const threads = {};
    msgs.forEach(m => {
      const tid = m['Thread ID'] || 'general';
      if (!threads[tid]) threads[tid] = { threadId: tid, handle: m['Retailer Handle'], productTitle: m['Product Title'], productId: m['Product ID'], items: [] };
      threads[tid].items.push(m);
    });
    const list = Object.values(threads);
    main.innerHTML = `
      <div class="feed-topbar"><strong style="font-size:1rem;">Messages</strong></div>
      ${list.length ? `<div class="flex" style="flex-direction:column;gap:0.85rem;">${list.map(t => `
        <div class="card">
          <div class="flex justify-between items-center mb-1"><strong>@${OJ_APP.esc(t.handle)}</strong><span class="badge">${OJ_APP.esc(t.productTitle || 'General')}</span></div>
          <div style="max-height:220px;overflow-y:auto;padding:0.5rem 0;border-top:1px solid #262626;border-bottom:1px solid #262626;margin:0.5rem 0;">
            ${t.items.map(m => `<div style="margin-bottom:0.45rem;text-align:${m['Sender Username'] === u.username ? 'right' : 'left'};"><span style="display:inline-block;padding:0.42rem 0.72rem;border-radius:10px;background:${m['Sender Username'] === u.username ? '#16a34a' : '#1c1c1e'};color:#fff;font-size:0.84rem;max-width:85%;text-align:left;">${OJ_APP.esc(m['Body'])}</span></div>`).join('')}
          </div>
          <form class="flex gap-1" onsubmit="event.preventDefault();OJ_API.call('messages.send',{threadId:'${OJ_APP.esc(t.threadId)}',retailerHandle:'${OJ_APP.esc(t.handle)}',productId:'${OJ_APP.esc(t.productId)}',productTitle:'${OJ_APP.esc(t.productTitle)}',body:this.body.value}).then(()=>{this.reset();OJ_STORE.renderMessagesPage(document.getElementById('oj-store-main'));});">
            <input class="form-control" name="body" required placeholder="Write a message…">
            <button class="btn btn-primary btn-sm" type="submit">Send</button>
          </form>
        </div>`).join('')}</div>`
      : `<div class="card empty-state"><div class="empty-icon">💬</div><h4>No messages yet</h4><p>Tap <strong>Message</strong> on any product to ask the seller a question.</p></div>`}`;
  };

  // Update mobile menu to expose Cart, Notifications & Messages
  const origMenu = S.openPortalMenu.bind(S);
  S.openPortalMenu = function () {
    const loggedIn = !!(OJ_APP.state.workspace && OJ_APP.state.workspace.user);
    OJ_APP.openModal('Menu', `
      <div class="ig-menu-list">
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_STORE.go('cart')"><span>🛒 Shopping Cart (${S.getCartCount()})</span><span>→</span></button>
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_STORE.go('notifications')"><span>🔔 Notifications</span><span>→</span></button>
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_STORE.go('messages')"><span>💬 Messages</span><span>→</span></button>
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_STORE.go('businesses')"><span>OJ Businesses</span><span>→</span></button>
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_STORE.go('user-profile',{handle:'oj'})"><span>About OJ</span><span>→</span></button>
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_PWA.triggerInstall()"><span>Install OJ Android App</span><span>↓</span></button>
        <button class="ig-menu-item" onclick="OJ_APP.closeModal();OJ_STORE.go('profile')"><span>${loggedIn ? 'My Account & Dashboard' : 'Sign In / Sign Up'}</span><span>→</span></button>
      </div>`, [{ label: 'Close', className: 'btn-ghost', onClick: () => OJ_APP.closeModal() }], 'modal-sm');
  };
})();
