/**
 * OJ — Orb Nexus JobNst
 * Unified Dual-Mode API Adapter
 *
 * Modes:
 * 1. "gas-internal": Running inside Google Apps Script Web App (google.script.run)
 * 2. "gas-remote":   Standalone HTTPS PWA connected to a deployed GAS /exec URL
 * 3. "local":        Local Preview Mode (localStorage sandbox, zero fake records)
 */
window.OJ_API = {
  STORAGE_KEY_DB: 'oj_local_db_v1',
  STORAGE_KEY_TOKEN: 'oj_session_token',
  STORAGE_KEY_GAS_URL: 'oj_gas_webapp_url',

  getMode() {
    if (typeof window.google !== 'undefined' && window.google.script && window.google.script.run) {
      return 'gas-internal';
    }
    const url = this.getGasUrl();
    if (url && /^https:\/\/script\.google\.com\//i.test(url)) {
      return 'gas-remote';
    }
    return 'local';
  },

  getGasUrl() {
    return (window.OJ_CONFIG_GAS_URL || localStorage.getItem(this.STORAGE_KEY_GAS_URL) || '').trim();
  },

  setGasUrl(url) {
    const clean = String(url || '').trim();
    if (clean) localStorage.setItem(this.STORAGE_KEY_GAS_URL, clean);
    else localStorage.removeItem(this.STORAGE_KEY_GAS_URL);
  },

  getToken() {
    return sessionStorage.getItem(this.STORAGE_KEY_TOKEN) || '';
  },

  setToken(token) {
    if (token) sessionStorage.setItem(this.STORAGE_KEY_TOKEN, token);
    else sessionStorage.removeItem(this.STORAGE_KEY_TOKEN);
  },

  async call(action, payload) {
    payload = payload || {};
    const token = this.getToken();
    const mode = this.getMode();

    if (mode === 'gas-internal') {
      return new Promise((resolve, reject) => {
        window.google.script.run
          .withSuccessHandler((res) => resolve(res))
          .withFailureHandler((err) => reject(new Error(err && err.message ? err.message : String(err))))
          .apiDispatch(action, payload, token);
      });
    }

    if (mode === 'gas-remote') {
      const res = await fetch(this.getGasUrl(), {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action, payload, token }),
        redirect: 'follow'
      });
      if (!res.ok) throw new Error('Backend HTTP error ' + res.status);
      return res.json();
    }

    return this.localDispatch(action, payload, token);
  },

  // ------------------------------------------------------------------
  // LOCAL PREVIEW SANDBOX (Real logic, salted SHA-256, zero fake data)
  // ------------------------------------------------------------------
  loadLocalDB() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY_DB);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    const now = new Date().toISOString();
    const db = {
      employees: [],
      accounts: [],
      roles: window.OJ_DATA.hierarchy.map(h => ({
        'Role Code': h.code, 'Role Name': h.name, 'Hierarchy Level': h.level, 'Scope': h.scope, 'Description': '', 'Is System': 'TRUE'
      })),
      permissions: [],
      modules: window.OJ_DATA.defaultModules.map(m => ({ ...m })),
      departments: window.OJ_DATA.defaultDepartments.map((d, i) => ({
        'Department ID': d.id, 'Department Name': d.name, 'Group': d.group, 'Description': d.description,
        'HOD Responsibilities': d.hodResponsibilities, 'HOD Employee ID': '', 'Status': 'Active', 'Sort Order': i + 1, 'Image URL': '', 'Created At': now, 'Updated At': now
      })),
      subdepartments: window.OJ_DATA.defaultSubdepartments.map(s => ({
        'Subdepartment ID': s.id, 'Department ID': s.departmentId, 'Department Name': s.departmentName,
        'Subdepartment Name': s.name, 'Area': s.area || '', 'Description': s.description || '',
        'Details JSON': '{}', 'Manager Employee ID': '', 'Status': 'Active',
        'Is Featured': s.isFeatured ? 'TRUE' : 'FALSE', 'Featured Order': s.featuredOrder || 99, 'Image URL': '', 'Created At': now, 'Updated At': now
      })),
      services: window.OJ_DATA.defaultSubdepartments.map((s, idx) => ({
        'Service ID': 'SVC-' + String(idx + 1).padStart(3, '0'),
        'Department ID': s.departmentId,
        'Subdepartment ID': s.id,
        'Service Name': s.name,
        'Slug': s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        'Description': s.description || '',
        'Image URL': '',
        'Gallery JSON': '[]',
        'Catalogue Link': '',
        'Instagram Link': '',
        'WhatsApp Message': 'Hello OJ, I would like to enquire about ' + s.name + '.',
        'Is Featured': s.isFeatured ? 'TRUE' : 'FALSE',
        'Sort Order': s.isFeatured ? s.featuredOrder : idx + 10,
        'Status': 'Active', 'Created At': now, 'Updated At': now
      })),
      websiteContent: [
        { 'Content Key': 'company_name', 'Section': 'brand', 'Label': 'Company Name', 'Value': 'OJ' },
        { 'Content Key': 'company_full_name', 'Section': 'brand', 'Label': 'Full Name', 'Value': 'Orb Nexus JobNst' },
        { 'Content Key': 'company_concept', 'Section': 'brand', 'Label': 'Concept', 'Value': window.OJ_DATA.company.concept },
        { 'Content Key': 'company_vision', 'Section': 'brand', 'Label': 'Company Vision', 'Value': window.OJ_DATA.company.vision },
        { 'Content Key': 'hero_headline', 'Section': 'hero', 'Label': 'Hero Headline', 'Value': 'Orb Nexus JobNst' },
        { 'Content Key': 'hero_subheadline', 'Section': 'hero', 'Label': 'Hero Subheadline', 'Value': window.OJ_DATA.company.concept },
        { 'Content Key': 'logo_url', 'Section': 'brand', 'Label': 'Company Logo URL', 'Value': '' },
        { 'Content Key': 'whatsapp_number', 'Section': 'contact', 'Label': 'WhatsApp Number', 'Value': '6005753920' },
        { 'Content Key': 'contact_email', 'Section': 'contact', 'Label': 'Contact Email', 'Value': '' },
        { 'Content Key': 'contact_address', 'Section': 'contact', 'Label': 'Head Office Address', 'Value': '' },
        { 'Content Key': 'instagram_main', 'Section': 'social', 'Label': 'Instagram Profile Link', 'Value': '' },
        { 'Content Key': 'catalogue_main', 'Section': 'social', 'Label': 'Main Catalogue Link', 'Value': '' },
        { 'Content Key': 'about_overview', 'Section': 'about', 'Label': 'About OJ', 'Value': 'OJ aims to establish a connected network of business units, employment opportunities, business services, products and regional operations.' },
        { 'Content Key': 'wear_categories', 'Section': 'departments', 'Label': 'Wear Department Categories', 'Value': 'Shoes,Socks,Clothing,Other apparel and related products' }
      ],
      websiteImages: [],
      posts: [],
      bookings: [],
      customers: [],
      stockMovements: [],
      notifications: [],
      messages: [],
      assets: [],
      assetCategories: window.OJ_DATA.defaultAssetCategories.map(c => ({ ...c })),
      expenses: [],
      invoices: [],
      invoiceItems: [],
      financeEntries: [],
      meetings: [],
      meetingAttendance: [],
      meetingMinutes: [],
      coordination: [],
      reports: [],
      auditLogs: [],
      settings: [
        { 'Setting Key': 'whatsapp_number', 'Category': 'Communication', 'Label': 'WhatsApp Enquiry Number', 'Value': '6005753920' },
        { 'Setting Key': 'currency_symbol', 'Category': 'Finance', 'Label': 'Currency Symbol', 'Value': '₹' },
        { 'Setting Key': 'invoice_prefix', 'Category': 'Invoice', 'Label': 'Invoice Number Prefix', 'Value': 'OJ-INV' },
        { 'Setting Key': 'invoice_template_code', 'Category': 'Invoice', 'Label': 'Active Invoice Template', 'Value': 'STANDARD_CONFIGURABLE' },
        { 'Setting Key': 'invoice_template_sheet_id', 'Category': 'Invoice', 'Label': 'Excel/Google Sheet Template ID', 'Value': '' },
        { 'Setting Key': 'invoice_default_tax_label', 'Category': 'Finance', 'Label': 'Default Tax Label', 'Value': '' },
        { 'Setting Key': 'invoice_default_tax_rate', 'Category': 'Finance', 'Label': 'Default Tax Rate (%)', 'Value': '0' },
        { 'Setting Key': 'wear_categories', 'Category': 'Departments', 'Label': 'Wear Department Categories', 'Value': 'Shoes,Socks,Clothing,Other apparel and related products' },
        { 'Setting Key': 'google_forms_url_expense', 'Category': 'Forms', 'Label': 'Google Form URL (Expense Entry)', 'Value': '' },
        { 'Setting Key': 'google_forms_url_asset', 'Category': 'Forms', 'Label': 'Google Form URL (Asset Entry)', 'Value': '' },
        { 'Setting Key': 'google_forms_url_employee', 'Category': 'Forms', 'Label': 'Google Form URL (Employee Entry)', 'Value': '' },
        { 'Setting Key': 'google_forms_url_invoice', 'Category': 'Forms', 'Label': 'Google Form URL (Invoice Entry)', 'Value': '' }
      ],
      sessions: [],
      driveFolders: window.OJ_DATA.driveFolders.map(p => ({ path: p, exists: true, fileCount: 0, url: '' }))
    };
    this.saveLocalDB(db);
    return db;
  },

  saveLocalDB(db) {
    localStorage.setItem(this.STORAGE_KEY_DB, JSON.stringify(db));
  },

  async sha256(str) {
    if (window.crypto && window.crypto.subtle) {
      const buf = new TextEncoder().encode(str);
      const hash = await window.crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    // Minimal deterministic fallback only for insecure non-crypto preview contexts
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ('00000000' + (h >>> 0).toString(16)).slice(-8);
  },

  async hashPassword(password, salt) {
    let acc = salt + ':' + password;
    for (let i = 0; i < 8; i++) acc = await this.sha256(acc + ':' + salt + ':' + i);
    return acc;
  },

  uid(prefix) {
    return prefix + '-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  },

  addAudit(db, sess, action, mod, recId, summary) {
    db.auditLogs.push({
      'Log ID': this.uid('LOG'),
      'Timestamp': new Date().toISOString(),
      'User ID': sess ? sess.employeeId : 'PUBLIC',
      'Username': sess ? sess.username : 'anonymous',
      'Role Code': sess ? sess.roleCode : 'PUBLIC',
      'Action': action, 'Module': mod, 'Record ID': recId || '', 'Summary': summary || ''
    });
  },

  getLocalPerms(db, sess) {
    const perms = {};
    db.modules.filter(m => String(m['Is Active']) !== 'FALSE').forEach(m => {
      perms[m['Module Key']] = sess.roleCode === 'FOUNDER'
        ? { view: true, add: true, edit: true, delete: true, approve: true, export: true }
        : { view: false, add: false, edit: false, delete: false, approve: false, export: false };
    });
    if (sess.roleCode === 'FOUNDER') return perms;
    db.permissions.forEach(p => {
      if ((p['Subject Type'] === 'ROLE' && p['Subject ID'] === sess.roleCode) ||
          ((p['Subject Type'] === 'USER' || p['Subject Type'] === 'EMPLOYEE') &&
           (p['Subject ID'] === sess.employeeId || p['Subject ID'] === sess.accountId))) {
        perms[p['Module Key']] = {
          view: p['Can View'] === 'TRUE', add: p['Can Add'] === 'TRUE',
          edit: p['Can Edit'] === 'TRUE', delete: p['Can Delete'] === 'TRUE',
          approve: p['Can Approve'] === 'TRUE', export: p['Can Export'] === 'TRUE'
        };
      }
    });
    return perms;
  },

  localCan(db, sess, mod, act) {
    if (!sess) return false;
    if (sess.roleCode === 'FOUNDER') return true;
    const p = this.getLocalPerms(db, sess)[mod];
    return !!(p && p[act || 'view']);
  },

  buildOverview(db, filters) {
    filters = filters || {};
    const mf = (r) => {
      if (filters.department && r['Department'] && r['Department'] !== filters.department) return false;
      if (filters.month) {
        const d = String(r['Date'] || r['Invoice Date'] || '');
        if (d && d.slice(0, 7) !== filters.month) return false;
      }
      return true;
    };
    const assets = db.assets.filter(mf);
    const expenses = db.expenses.filter(mf);
    const invoices = db.invoices.filter(mf);
    const mMap = {};
    const expDept = {};
    expenses.forEach(e => {
      const m = String(e['Date'] || '').slice(0, 7);
      if (m) { mMap[m] = mMap[m] || { month: m, expenses: 0, invoices: 0, assets: 0 }; mMap[m].expenses += Number(e['Amount']) || 0; }
      const d = e['Department'] || 'Unassigned';
      expDept[d] = (expDept[d] || 0) + (Number(e['Amount']) || 0);
    });
    invoices.forEach(i => {
      const m = String(i['Invoice Date'] || '').slice(0, 7);
      if (m) { mMap[m] = mMap[m] || { month: m, expenses: 0, invoices: 0, assets: 0 }; mMap[m].invoices += Number(i['Grand Total']) || 0; }
    });
    assets.forEach(a => {
      const m = String(a['Date'] || '').slice(0, 7);
      if (m) { mMap[m] = mMap[m] || { month: m, expenses: 0, invoices: 0, assets: 0 }; mMap[m].assets += Number(a['Total Cost']) || 0; }
    });
    return {
      ok: true,
      metrics: {
        totalEmployees: db.employees.length,
        activeEmployees: db.employees.filter(e => e['Employment Status'] === 'Active').length,
        totalDepartments: db.departments.length,
        totalSubdepartments: db.subdepartments.length,
        assetCount: assets.length,
        assetTotal: assets.reduce((s, a) => s + (Number(a['Total Cost']) || 0), 0),
        expenseCount: expenses.length,
        expenseTotal: expenses.reduce((s, e) => s + (Number(e['Amount']) || 0), 0),
        invoiceCount: invoices.length,
        invoiceTotal: invoices.reduce((s, i) => s + (Number(i['Grand Total']) || 0), 0),
        meetingCount: db.meetings.length,
        pendingTasks: db.coordination.filter(c => !['resolved', 'closed', 'completed'].includes(String(c['Status'] || '').toLowerCase())).length,
        bookingCount: (db.bookings || []).length,
        pendingBookings: (db.bookings || []).filter(b => ['new', 'pending', 'confirmed'].includes(String(b['Status'] || '').toLowerCase())).length
      },
      monthlyActivity: Object.keys(mMap).sort().map(k => mMap[k]),
      expenseByDepartment: expDept,
      recentActivities: db.auditLogs.slice(-15).reverse()
    };
  },

  async localDispatch(action, p, token) {
    const db = this.loadLocalDB();
    const now = new Date().toISOString();

    if (action === 'public.bootstrap') {
      const content = {};
      db.websiteContent.forEach(c => { content[c['Content Key']] = c['Value']; });
      return {
        ok: true,
        hasFounder: db.accounts.some(a => a['Role Code'] === 'FOUNDER'),
        content,
        images: db.websiteImages.filter(i => i['Is Active'] !== 'FALSE'),
        posts: (db.posts || []).filter(x => x['Status'] !== 'Draft').map(x => {
          const mrp = Number(x['MRP']) || 0;
          const sell = Number(x['Selling Price']) || 0;
          const disc = Number(x['Discount Percent']) || (mrp > sell && sell > 0 ? Math.round(((mrp - sell) / mrp) * 100) : 0);
          return {
            id: x['Post ID'], productId: x['Product ID'] || x['Post ID'], sku: x['SKU'] || x['Post ID'],
            handle: x['Handle'], profileName: x['Profile Name'],
            department: x['Department'] || '', category: x['Category'] || '',
            title: x['Title'], caption: x['Caption'],
            images: (() => { try { return JSON.parse(x['Images JSON'] || '[]'); } catch (e) { return []; } })(),
            tags: x['Tags'] || '', location: x['Location'] || '',
            mrp, sellingPrice: sell, discountPercent: disc,
            priceLabel: x['Price Label'] || (sell > 0 ? ('₹' + sell) : ''),
            stockQty: x['Stock Qty'] !== '' && x['Stock Qty'] !== undefined ? Number(x['Stock Qty']) : null,
            unit: x['Unit'] || 'pcs', colors: x['Colors'] || '', sizes: x['Sizes'] || '',
            attributes: (() => { try { return JSON.parse(x['Attributes JSON'] || '[]'); } catch (e) { return []; } })(),
            inquiryOnly: x['Inquiry Only'] === 'TRUE',
            catalogueLink: x['Catalogue Link'] || '', instagramLink: x['Instagram Link'] || '',
            whatsappNumber: x['WhatsApp Number'] || '', callNumber: x['Call Number'] || x['WhatsApp Number'] || '',
            driveFolderPath: x['Drive Folder Path'] || '',
            isFeatured: x['Is Featured'] === 'TRUE', createdAt: x['Created At'] || ''
          };
        }).reverse(),
        departments: db.departments.filter(d => d['Status'] !== 'Inactive').map(d => ({
          id: d['Department ID'], name: d['Department Name'], group: d['Group'],
          description: d['Description'], hodResponsibilities: d['HOD Responsibilities'], imageUrl: d['Image URL']
        })),
        subdepartments: db.subdepartments.filter(s => s['Status'] !== 'Inactive').map(s => ({
          id: s['Subdepartment ID'], departmentId: s['Department ID'], departmentName: s['Department Name'],
          name: s['Subdepartment Name'], area: s['Area'], description: s['Description'],
          isFeatured: s['Is Featured'] === 'TRUE', featuredOrder: Number(s['Featured Order']) || 99, imageUrl: s['Image URL']
        })),
        services: db.services.filter(s => s['Status'] !== 'Inactive').map(s => ({
          id: s['Service ID'], departmentId: s['Department ID'], subdepartmentId: s['Subdepartment ID'],
          name: s['Service Name'], slug: s['Slug'], description: s['Description'], imageUrl: s['Image URL'],
          gallery: (() => { try { return JSON.parse(s['Gallery JSON'] || '[]'); } catch (e) { return []; } })(),
          catalogueLink: s['Catalogue Link'], instagramLink: s['Instagram Link'], whatsappMessage: s['WhatsApp Message'],
          tags: s['Tags'] || '', location: s['Location'] || '', handle: s['Handle'] || s['Service Name'].toLowerCase().replace(/[^a-z0-9]+/g, ''),
          isFeatured: s['Is Featured'] === 'TRUE', sortOrder: Number(s['Sort Order']) || 99
        })).sort((a, b) => a.sortOrder - b.sortOrder),
        paymentConfig: (() => {
          const m = {};
          (db.settings || []).forEach(s => { m[s['Setting Key']] = s['Value']; });
          return {
            upiId: String(m.payment_upi_id || ''),
            bankName: String(m.payment_bank_name || ''),
            bankAccountName: String(m.payment_account_name || ''),
            bankAccountNo: String(m.payment_account_no || ''),
            bankIfsc: String(m.payment_ifsc || ''),
            instructions: String(m.payment_instructions || '')
          };
        })(),
        whatsappNumber: content.whatsapp_number || '6005753920'
      };
    }

    if (action === 'auth.status') {
      return { ok: true, hasFounder: db.accounts.some(a => a['Role Code'] === 'FOUNDER') };
    }

    if (action === 'auth.setupFounder') {
      if (db.accounts.some(a => a['Role Code'] === 'FOUNDER')) {
        return { ok: false, error: 'A Founder account already exists.' };
      }
      const username = String(p.username || '').trim().toLowerCase();
      if (username.length < 3 || !/^[a-z0-9._-]+$/.test(username)) return { ok: false, error: 'Username must be at least 3 valid characters.' };
      if (String(p.password || '').length < 8) return { ok: false, error: 'Password must be at least 8 characters.' };
      const salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
      const hash = await this.hashPassword(p.password, salt);
      const empId = 'OJ-FND-001';
      const accId = this.uid('ACC');
      db.employees.push({
        'Employee ID': empId, 'Employee Name': p.fullName || 'Founder', 'Mobile Number': p.mobile || '',
        'Email': p.email || '', 'Designation': 'Founder', 'Employment Status': 'Active',
        'Login Username': username, 'Login Access': 'Enabled', 'Joining Date': now.slice(0, 10),
        'Department': '', 'Subdepartment': '', 'District': '', 'State': '', 'Created At': now, 'Updated At': now
      });
      db.accounts.push({
        'Account ID': accId, 'Employee ID': empId, 'Username': username, 'Password Hash': hash,
        'Password Salt': salt, 'Role Code': 'FOUNDER', 'Is Active': 'TRUE', 'Last Login At': now, 'Created At': now
      });
      const rawTok = this.uid('TOK');
      const sess = { token: rawTok, accountId: accId, employeeId: empId, username, roleCode: 'FOUNDER', expiresAt: new Date(Date.now() + 21600000).toISOString() };
      db.sessions.push(sess);
      this.addAudit(db, sess, 'BOOTSTRAP_FOUNDER', 'auth', accId, 'Founder account created (local preview)');
      this.saveLocalDB(db);
      return { ok: true, token: rawTok, user: { ...sess, fullName: p.fullName || 'Founder', roleName: 'Founder', permissions: this.getLocalPerms(db, sess) } };
    }

    if (action === 'auth.login') {
      const username = String(p.username || '').trim().toLowerCase();
      const acc = db.accounts.find(a => a['Username'].toLowerCase() === username);
      if (!acc) return { ok: false, error: 'Invalid username or password.' };
      if (acc['Is Active'] !== 'TRUE') return { ok: false, error: 'Account deactivated. Contact the Founder.' };
      if (p.portal === 'founder' && acc['Role Code'] !== 'FOUNDER') return { ok: false, error: 'Restricted to Founder account. Use Staff Login.' };
      const computed = await this.hashPassword(p.password || '', acc['Password Salt']);
      if (computed !== acc['Password Hash']) return { ok: false, error: 'Invalid username or password.' };
      acc['Last Login At'] = now;
      const rawTok = this.uid('TOK');
      const sess = { token: rawTok, accountId: acc['Account ID'], employeeId: acc['Employee ID'], username: acc['Username'], roleCode: acc['Role Code'], expiresAt: new Date(Date.now() + 21600000).toISOString() };
      db.sessions.push(sess);
      const emp = db.employees.find(e => e['Employee ID'] === acc['Employee ID']);
      const role = db.roles.find(r => r['Role Code'] === acc['Role Code']);
      this.addAudit(db, sess, 'LOGIN', 'auth', acc['Account ID'], 'User logged in');
      this.saveLocalDB(db);
      return { ok: true, token: rawTok, user: { ...sess, fullName: emp ? emp['Employee Name'] : username, roleName: role ? role['Role Name'] : acc['Role Code'], department: emp ? emp['Department'] : '', permissions: this.getLocalPerms(db, sess) } };
    }

    if (action === 'bookings.create') {
      if (p._hp) return { ok: false, error: 'Invalid submission.' };
      if (!p.customerName || !p.customerPhone || !p.itemTitle) return { ok: false, error: 'Name, phone, and item are required.' };
      db.bookings = db.bookings || [];
      const bookingId = 'OJ-BK-' + new Date().getFullYear() + '-' + String(db.bookings.length + 1).padStart(4, '0');
      const handle = String(p.handle || 'oj').toLowerCase().replace(/^@/, '');
      const qty = Math.max(1, parseInt(p.quantity, 10) || 1);
      const unitPrice = Number(p.unitPrice) || 0;
      const totalAmt = unitPrice > 0 ? Math.round(unitPrice * qty * 100) / 100 : 0;
      const payMethod = String(p.paymentPreference || 'Cash on Delivery').trim();
      const isDigital = /upi|bank/i.test(payMethod);
      const proofUrl = p.paymentProofUrl || (p.paymentProof && p.paymentProof.base64) || '';
      const payVerification = !isDigital ? 'Not Required' : ((proofUrl || p.paymentRef) ? 'Pending Verification' : 'Awaiting Payment');
      const rec = {
        'Booking ID': bookingId, 'Booking Date': now.slice(0, 10), 'Handle': handle, 'Profile Name': p.profileName || '@' + handle,
        'Item Title': p.itemTitle, 'Post ID': p.postId || '', 'Product ID': p.productId || '', 'SKU': p.sku || '', 'Share Link': p.shareLink || '',
        'Selected Color': p.selectedColor || '', 'Selected Size': p.selectedSize || '',
        'Unit Price': unitPrice || '', 'Quantity': qty, 'Total Amount': totalAmt || '',
        'Payment Preference': payMethod, 'Payment Ref': p.paymentRef || '',
        'Payment Proof URL': proofUrl, 'Payment Proof File ID': proofUrl ? 'LOCAL-PROOF' : '',
        'Payment Verification': payVerification,
        'Customer Name': p.customerName, 'Customer Phone': p.customerPhone,
        'Preferred Date': p.preferredDate || '', 'Location': p.location || '', 'Notes': p.notes || '',
        'Status': 'New', 'Invoice ID': '', 'Assigned To': '', 'Created At': now, 'Updated At': now
      };
      db.bookings.push(rec);
      db.notifications = db.notifications || [];
      db.notifications.push({ 'Notification ID': this.uid('NTF'), 'Timestamp': now, 'Recipient': 'FOUNDER', 'Role Target': 'FOUNDER', 'Type': 'NEW_ORDER', 'Title': 'New Order ' + bookingId, 'Message': `${p.customerName} ordered ${qty}x ${p.itemTitle} · ${payMethod}` + (payVerification === 'Pending Verification' ? ' (Proof attached)' : ''), 'Link Hash': '#dashboard/bookings', 'Is Read': 'FALSE' });
      this.addAudit(db, null, 'PUBLIC_BOOKING', 'bookings', bookingId, p.itemTitle + ' by ' + p.customerName);
      this.saveLocalDB(db);
      const wa = String(p.whatsappNumber || '6005753920').replace(/\D+/g, '');
      const phone = wa.length === 10 ? '91' + wa : wa;
      const msg = `OJ Booking Request\nBooking ID: ${bookingId}\nBusiness: ${rec['Profile Name']}\nItem: ${rec['Item Title']} (Qty: ${rec['Quantity']})\n${rec['Preferred Date'] ? 'Date: ' + rec['Preferred Date'] + '\n' : ''}${rec['Location'] ? 'Location: ' + rec['Location'] + '\n' : ''}Customer: ${rec['Customer Name']} (${rec['Customer Phone']})\n${rec['Notes'] ? 'Note: ' + rec['Notes'] + '\n' : ''}${rec['Share Link'] ? 'Link: ' + rec['Share Link'] : ''}`;
      return { ok: true, booking: rec, whatsappLink: `https://wa.me/${phone}?text=${encodeURIComponent(msg)}` };
    }

    if (action === 'auth.registerCustomer') {
      db.customers = db.customers || [];
      const uname = String(p.username || '').trim().toLowerCase();
      if (db.accounts.some(a => a['Username'].toLowerCase() === uname)) return { ok: false, error: 'Username already taken.' };
      if (String(p.password || '').length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };
      const s = Math.random().toString(36).slice(2) + Date.now().toString(36);
      const accId = this.uid('ACC');
      const custId = 'OJ-CUST-' + String(db.customers.length + 1).padStart(4, '0');
      db.accounts.push({ 'Account ID': accId, 'Employee ID': '', 'Username': uname, 'Password Hash': await this.hashPassword(p.password, s), 'Password Salt': s, 'Role Code': 'CUSTOMER', 'Is Active': 'TRUE', 'Last Login At': now, 'Created At': now });
      db.customers.push({ 'Customer ID': custId, 'Account ID': accId, 'Full Name': p.fullName, 'Username': uname, 'Mobile': p.mobile || '', 'Email': p.email || '', 'Address': p.address || '', 'City': p.city || '', 'State': p.state || '', 'Created At': now });
      const rawTok = this.uid('TOK');
      const sess = { token: rawTok, accountId: accId, employeeId: '', username: uname, roleCode: 'CUSTOMER', expiresAt: new Date(Date.now() + 21600000).toISOString() };
      db.sessions.push(sess);
      this.saveLocalDB(db);
      return { ok: true, token: rawTok, user: { ...sess, customerId: custId, fullName: p.fullName, mobile: p.mobile || '', email: p.email || '', address: p.address || '', city: p.city || '', state: p.state || '', roleName: 'Customer', permissions: {} } };
    }

    if (action === 'cart.checkout') {
      const items = Array.isArray(p.items) ? p.items : [];
      if (!items.length) return { ok: false, error: 'Cart is empty.' };
      db.bookings = db.bookings || [];
      const orders = [];
      let total = 0;
      const sharedProofUrl = (p.paymentProof && p.paymentProof.base64) || '';
      for (const it of items) {
        const res = await this.localDispatch('bookings.create', {
          handle: it.handle, profileName: it.profileName, itemTitle: it.title,
          postId: it.postId, productId: it.productId, sku: it.sku, shareLink: it.shareLink,
          selectedColor: it.color, selectedSize: it.size, unitPrice: it.unitPrice, quantity: it.qty,
          paymentPreference: p.paymentPreference, paymentRef: p.paymentRef || '',
          paymentProofUrl: sharedProofUrl,
          customerName: p.customerName, customerPhone: p.customerPhone,
          location: p.location, notes: p.notes
        }, token);
        if (!res.ok) return res;
        orders.push(res.booking);
        total += Number(res.booking['Total Amount']) || 0;
      }
      return { ok: true, orders, total, whatsappLink: `https://wa.me/916005753920?text=${encodeURIComponent('OJ Cart Order Total: ₹' + total)}` };
    }

    // Verify session
    const sess = db.sessions.find(s => s.token === token && new Date(s.expiresAt).getTime() > Date.now());
    if (!sess) return { ok: false, error: 'Session expired. Please sign in again.', code: 'UNAUTHORIZED' };
    const accCheck = db.accounts.find(a => a['Account ID'] === sess.accountId);
    if (!accCheck || accCheck['Is Active'] !== 'TRUE') return { ok: false, error: 'Account inactive.', code: 'UNAUTHORIZED' };
    sess.roleCode = accCheck['Role Code'];

    if (action === 'auth.logout') {
      db.sessions = db.sessions.filter(s => s.token !== token);
      this.addAudit(db, sess, 'LOGOUT', 'auth', sess.accountId, 'User logged out');
      this.saveLocalDB(db);
      return { ok: true };
    }

    if (action === 'workspace.load') {
      const emp = db.employees.find(e => e['Employee ID'] === sess.employeeId);
      const role = db.roles.find(r => r['Role Code'] === sess.roleCode);
      const perms = this.getLocalPerms(db, sess);
      const isF = sess.roleCode === 'FOUNDER';
      const cv = (k) => isF || (perms[k] && perms[k].view);
      return {
        ok: true,
        user: { ...sess, fullName: emp ? emp['Employee Name'] : sess.username, roleName: role ? role['Role Name'] : sess.roleCode, permissions: perms },
        roles: db.roles,
        modules: db.modules.slice().sort((a, b) => (Number(a['Sort Order']) || 99) - (Number(b['Sort Order']) || 99)),
        departments: db.departments,
        subdepartments: db.subdepartments,
        services: db.services,
        assetCategories: db.assetCategories,
        settings: db.settings,
        websiteContent: db.websiteContent,
        employees: (cv('employees') || cv('employees_records') || cv('employee_access')) ? db.employees : [],
        accounts: (isF || cv('employee_access')) ? db.accounts.map(a => ({ 'Account ID': a['Account ID'], 'Employee ID': a['Employee ID'], 'Username': a['Username'], 'Role Code': a['Role Code'], 'Is Active': a['Is Active'], 'Last Login At': a['Last Login At'] })) : [],
        permissions: (isF || cv('employee_access')) ? db.permissions : [],
        assets: cv('assets') ? db.assets : [],
        expenses: cv('expenses') ? db.expenses : [],
        invoices: cv('invoices') ? db.invoices : [],
        invoiceItems: cv('invoices') ? db.invoiceItems : [],
        financeEntries: cv('finance') ? db.financeEntries : [],
        meetings: cv('meetings') ? db.meetings : [],
        meetingAttendance: cv('meetings') ? db.meetingAttendance : [],
        meetingMinutes: cv('meetings') ? db.meetingMinutes : [],
        coordination: cv('coordination') ? db.coordination : [],
        websiteImages: cv('website') ? db.websiteImages : [],
        posts: cv('website') ? (db.posts || []).slice().reverse() : [],
        bookings: cv('bookings') ? (db.bookings || []).slice().reverse() : [],
        stockMovements: (isF || cv('stock_movements')) ? (db.stockMovements || []).slice().reverse() : [],
        messages: (isF || cv('messages')) ? (db.messages || []) : [],
        notifications: (db.notifications || []).slice().reverse(),
        auditLogs: (isF || cv('audit_logs')) ? db.auditLogs.slice().reverse() : [],
        drive: { rootFolderName: 'OJ MANAGEMENT SYSTEM', rootFolderUrl: '', folders: db.driveFolders },
        overview: this.buildOverview(db, {})
      };
    }

    if (action === 'dashboard.overview') return this.buildOverview(db, p.filters);

    if (action === 'employees.save') {
      const idx = db.employees.findIndex(e => e['Employee ID'] === p.employeeId);
      if (!this.localCan(db, sess, 'employees', idx >= 0 ? 'edit' : 'add')) return { ok: false, error: 'Permission denied.' };
      const id = idx >= 0 ? p.employeeId : this.uid('OJ-EMP');
      const rec = {
        'Employee ID': id, 'Employee Name': p.name, 'Photograph URL': p.photoUrl || '',
        'Mobile Number': p.mobile || '', 'Email': p.email || '', 'Address': p.address || '',
        'Department ID': p.departmentId || '', 'Department': p.department || '',
        'Subdepartment ID': p.subdepartmentId || '', 'Subdepartment': p.subdepartment || '',
        'Designation': p.designation || 'General Staff', 'Reporting Manager ID': p.reportingManagerId || '',
        'Reporting Manager': p.reportingManager || '', 'District': p.district || '', 'State': p.state || '',
        'Joining Date': p.joiningDate || now.slice(0, 10), 'Employment Status': p.status || 'Active',
        'Login Username': p.username || '', 'Login Access': p.loginAccess || 'Disabled', 'Remarks': p.remarks || '', 'Updated At': now
      };
      if (idx >= 0) db.employees[idx] = { ...db.employees[idx], ...rec };
      else db.employees.push({ ...rec, 'Created At': now });
      this.addAudit(db, sess, idx >= 0 ? 'UPDATE' : 'CREATE', 'employees', id, rec['Employee Name']);
      this.saveLocalDB(db);
      return { ok: true, employee: rec };
    }

    if (action === 'employees.status') {
      if (!this.localCan(db, sess, 'employees', 'edit')) return { ok: false, error: 'Permission denied.' };
      const emp = db.employees.find(e => e['Employee ID'] === p.employeeId);
      if (!emp) return { ok: false, error: 'Employee not found.' };
      emp['Employment Status'] = p.status;
      if (p.status === 'Inactive' || p.status === 'Deactivated') {
        emp['Login Access'] = 'Disabled';
        db.accounts.forEach(a => { if (a['Employee ID'] === p.employeeId && a['Role Code'] !== 'FOUNDER') a['Is Active'] = 'FALSE'; });
      }
      this.addAudit(db, sess, 'STATUS_CHANGE', 'employees', p.employeeId, 'Status -> ' + p.status);
      this.saveLocalDB(db);
      return { ok: true };
    }

    if (action === 'accounts.save') {
      if (sess.roleCode !== 'FOUNDER' && !this.localCan(db, sess, 'employee_access', 'edit')) return { ok: false, error: 'Permission denied.' };
      const uname = String(p.username || '').trim().toLowerCase();
      if (db.accounts.some(a => a['Username'].toLowerCase() === uname && a['Account ID'] !== p.accountId)) return { ok: false, error: 'Username already in use.' };
      const idx = db.accounts.findIndex(a => a['Account ID'] === p.accountId);
      if (idx >= 0) {
        db.accounts[idx]['Username'] = uname;
        db.accounts[idx]['Role Code'] = p.roleCode || db.accounts[idx]['Role Code'];
        db.accounts[idx]['Is Active'] = p.isActive === false ? 'FALSE' : 'TRUE';
        if (p.password && p.password.length >= 6) {
          const s = Math.random().toString(36).slice(2);
          db.accounts[idx]['Password Salt'] = s;
          db.accounts[idx]['Password Hash'] = await this.hashPassword(p.password, s);
        }
        this.addAudit(db, sess, 'UPDATE_ACCOUNT', 'employee_access', p.accountId, uname);
      } else {
        if (!p.password || p.password.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };
        const s = Math.random().toString(36).slice(2);
        const id = this.uid('ACC');
        db.accounts.push({ 'Account ID': id, 'Employee ID': p.employeeId || '', 'Username': uname, 'Password Hash': await this.hashPassword(p.password, s), 'Password Salt': s, 'Role Code': p.roleCode || 'STAFF', 'Is Active': p.isActive === false ? 'FALSE' : 'TRUE', 'Last Login At': '', 'Created At': now });
        const emp = db.employees.find(e => e['Employee ID'] === p.employeeId);
        if (emp) { emp['Login Username'] = uname; emp['Login Access'] = p.isActive === false ? 'Disabled' : 'Enabled'; }
        this.addAudit(db, sess, 'CREATE_ACCOUNT', 'employee_access', id, uname);
      }
      this.saveLocalDB(db);
      return { ok: true };
    }

    if (action === 'permissions.save') {
      if (sess.roleCode !== 'FOUNDER') return { ok: false, error: 'Only Founder can update permissions.' };
      (p.entries || []).forEach(ent => {
        const idx = db.permissions.findIndex(x => x['Subject Type'] === p.subjectType && x['Subject ID'] === p.subjectId && x['Module Key'] === ent.moduleKey);
        const rec = {
          'Permission ID': idx >= 0 ? db.permissions[idx]['Permission ID'] : this.uid('PERM'),
          'Subject Type': p.subjectType, 'Subject ID': p.subjectId, 'Module Key': ent.moduleKey,
          'Can View': ent.view ? 'TRUE' : 'FALSE', 'Can Add': ent.add ? 'TRUE' : 'FALSE',
          'Can Edit': ent.edit ? 'TRUE' : 'FALSE', 'Can Delete': ent.delete ? 'TRUE' : 'FALSE',
          'Can Approve': ent.approve ? 'TRUE' : 'FALSE', 'Can Export': ent.export ? 'TRUE' : 'FALSE', 'Updated At': now
        };
        if (idx >= 0) db.permissions[idx] = rec; else db.permissions.push(rec);
      });
      this.addAudit(db, sess, 'UPDATE_PERMISSIONS', 'employee_access', p.subjectId, p.subjectType + ' permissions updated');
      this.saveLocalDB(db);
      return { ok: true };
    }

    if (action === 'departments.save') {
      const idx = db.departments.findIndex(d => d['Department ID'] === p.id);
      if (!this.localCan(db, sess, 'departments', idx >= 0 ? 'edit' : 'add')) return { ok: false, error: 'Permission denied.' };
      const id = idx >= 0 ? p.id : this.uid('DEPT');
      const rec = { 'Department ID': id, 'Department Name': p.name, 'Group': p.group || 'Business Operations', 'Description': p.description || '', 'HOD Responsibilities': p.hodResponsibilities || '', 'HOD Employee ID': p.hodEmployeeId || '', 'Status': p.status || 'Active', 'Sort Order': Number(p.sortOrder) || 99, 'Image URL': p.imageUrl || '', 'Updated At': now };
      if (idx >= 0) db.departments[idx] = { ...db.departments[idx], ...rec }; else db.departments.push({ ...rec, 'Created At': now });
      this.addAudit(db, sess, idx >= 0 ? 'UPDATE' : 'CREATE', 'departments', id, p.name);
      this.saveLocalDB(db);
      return { ok: true };
    }

    if (action === 'subdepartments.save') {
      const idx = db.subdepartments.findIndex(s => s['Subdepartment ID'] === p.id);
      if (!this.localCan(db, sess, 'subdepartments', idx >= 0 ? 'edit' : 'add')) return { ok: false, error: 'Permission denied.' };
      const dept = db.departments.find(d => d['Department ID'] === p.departmentId);
      const id = idx >= 0 ? p.id : this.uid('SUB');
      const rec = { 'Subdepartment ID': id, 'Department ID': p.departmentId, 'Department Name': dept ? dept['Department Name'] : '', 'Subdepartment Name': p.name, 'Area': p.area || '', 'Description': p.description || '', 'Status': p.status || 'Active', 'Is Featured': p.isFeatured ? 'TRUE' : 'FALSE', 'Featured Order': Number(p.featuredOrder) || 99, 'Image URL': p.imageUrl || '', 'Updated At': now };
      if (idx >= 0) db.subdepartments[idx] = { ...db.subdepartments[idx], ...rec }; else db.subdepartments.push({ ...rec, 'Created At': now });
      this.addAudit(db, sess, idx >= 0 ? 'UPDATE' : 'CREATE', 'subdepartments', id, p.name);
      this.saveLocalDB(db);
      return { ok: true };
    }

    if (action === 'services.save') {
      const idx = db.services.findIndex(s => s['Service ID'] === p.id);
      if (!this.localCan(db, sess, 'website', idx >= 0 ? 'edit' : 'add')) return { ok: false, error: 'Permission denied.' };
      const id = idx >= 0 ? p.id : this.uid('SVC');
      const rec = {
        'Service ID': id, 'Department ID': p.departmentId || '', 'Subdepartment ID': p.subdepartmentId || '',
        'Service Name': p.name, 'Slug': String(p.slug || p.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        'Description': p.description || '', 'Image URL': p.imageUrl || '', 'Gallery JSON': typeof p.gallery === 'string' ? p.gallery : JSON.stringify(p.gallery || []),
        'Catalogue Link': p.catalogueLink || '', 'Instagram Link': p.instagramLink || '',
        'WhatsApp Message': p.whatsappMessage || ('Hello OJ, I would like to enquire about ' + p.name + '.'),
        'Is Featured': p.isFeatured ? 'TRUE' : 'FALSE', 'Sort Order': Number(p.sortOrder) || 99, 'Status': p.status || 'Active', 'Updated At': now
      };
      if (idx >= 0) db.services[idx] = { ...db.services[idx], ...rec }; else db.services.push({ ...rec, 'Created At': now });
      this.addAudit(db, sess, idx >= 0 ? 'UPDATE' : 'CREATE', 'website', id, p.name);
      this.saveLocalDB(db);
      return { ok: true };
    }

    if (action === 'assets.save') {
      const idx = db.assets.findIndex(a => a['Record ID'] === p.recordId);
      if (!this.localCan(db, sess, 'assets', idx >= 0 ? 'edit' : 'add')) return { ok: false, error: 'Permission denied.' };
      const catCode = String(p.categoryCode || 'GEN').toUpperCase();
      let cat = db.assetCategories.find(c => c['Category Code'] === catCode);
      if (!cat) { cat = { 'Category Code': catCode, 'Category Name': catCode, 'ID Prefix': 'OJ-' + catCode, 'Next Serial': 1, 'Status': 'Active' }; db.assetCategories.push(cat); }
      const id = idx >= 0 ? p.recordId : this.uid('ASTREC');
      const assetId = idx >= 0 ? db.assets[idx]['Asset ID'] : (p.assetId || `${cat['ID Prefix']}-${String(cat['Next Serial']).padStart(4, '0')}`);
      if (idx < 0 && !p.assetId) cat['Next Serial'] = (Number(cat['Next Serial']) || 1) + 1;
      const qty = Number(p.qty) || 1;
      const unitCost = Number(p.unitCost) || 0;
      const history = idx >= 0 ? JSON.parse(db.assets[idx]['History JSON'] || '[]') : [];
      if (idx >= 0 && db.assets[idx]['Location of Asset'] !== p.location) {
        history.push({ date: now, event: 'Location Transfer', from: db.assets[idx]['Location of Asset'], to: p.location, by: sess.username });
      } else if (idx < 0) {
        history.push({ date: now, event: 'Created', location: p.location || '', by: sess.username });
      }
      const rec = {
        'Record ID': id, 'S.No.': idx >= 0 ? db.assets[idx]['S.No.'] : db.assets.length + 1,
        'Date': p.date || now.slice(0, 10), 'Particulars of Asset': p.particulars, 'Asset ID': assetId,
        'Category Code': catCode, 'Qty': qty, 'Unit Cost': unitCost, 'Total Cost': Math.round(qty * unitCost * 100) / 100,
        'Supplier Name': p.supplierName || '', 'Supplier Address': p.supplierAddress || '',
        'Bill No': p.billNo || '', 'Bill Date': p.billDate || '', 'Location of Asset': p.location || '',
        'Department': p.department || '', 'Subdepartment': p.subdepartment || '',
        'Status': p.status || 'Active', 'Remarks': p.remarks || '', 'History JSON': JSON.stringify(history), 'Updated At': now
      };
      if (idx >= 0) db.assets[idx] = { ...db.assets[idx], ...rec }; else db.assets.push({ ...rec, 'Created By': sess.username, 'Created At': now });
      this.addAudit(db, sess, idx >= 0 ? 'UPDATE' : 'CREATE', 'assets', id, assetId + ' ' + p.particulars);
      this.saveLocalDB(db);
      return { ok: true, asset: rec };
    }

    if (action === 'assetCategories.save') {
      if (!this.localCan(db, sess, 'assets', 'edit') && sess.roleCode !== 'FOUNDER') return { ok: false, error: 'Permission denied.' };
      const code = String(p.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const idx = db.assetCategories.findIndex(c => c['Category Code'] === code);
      const rec = { 'Category Code': code, 'Category Name': p.name, 'ID Prefix': p.prefix || 'OJ-' + code, 'Next Serial': Number(p.nextSerial) || 1, 'Description': p.description || '', 'Status': 'Active' };
      if (idx >= 0) db.assetCategories[idx] = rec; else db.assetCategories.push(rec);
      this.saveLocalDB(db);
      return { ok: true };
    }

    if (action === 'expenses.save') {
      const idx = db.expenses.findIndex(e => e['Expense ID'] === p.expenseId);
      if (!this.localCan(db, sess, 'expenses', idx >= 0 ? 'edit' : 'add')) return { ok: false, error: 'Permission denied.' };
      const id = idx >= 0 ? p.expenseId : this.uid('OJ-EXP');
      const rec = {
        'Expense ID': id, 'Date': p.date || now.slice(0, 10), 'Department': p.department || '',
        'Subdepartment': p.subdepartment || '', 'Expense Category': p.category || '', 'Particulars': p.particulars,
        'Amount': Math.round((Number(p.amount) || 0) * 100) / 100, 'Payment Method': p.paymentMethod || '',
        'Paid By': p.paidBy || sess.username, 'Supplier/Receiver': p.supplier || '',
        'Bill Number': p.billNumber || '', 'Bill Date': p.billDate || '',
        'Receipt Drive ID': p.receiptName ? 'LOCAL_PREVIEW' : (idx >= 0 ? db.expenses[idx]['Receipt Drive ID'] : ''),
        'Receipt URL': idx >= 0 ? db.expenses[idx]['Receipt URL'] : '',
        'Remarks': p.remarks || '', 'Approval Status': 'Recorded', 'Updated At': now
      };
      if (idx >= 0) db.expenses[idx] = { ...db.expenses[idx], ...rec }; else db.expenses.push({ ...rec, 'Created By': sess.username, 'Created At': now });
      this.addAudit(db, sess, idx >= 0 ? 'UPDATE' : 'CREATE', 'expenses', id, p.particulars);
      this.saveLocalDB(db);
      return { ok: true, expense: rec };
    }

    if (action === 'invoices.save') {
      const idx = db.invoices.findIndex(i => i['Invoice ID'] === p.invoiceId);
      if (!this.localCan(db, sess, 'invoices', idx >= 0 ? 'edit' : 'add')) return { ok: false, error: 'Permission denied.' };
      const id = idx >= 0 ? p.invoiceId : this.uid('OJ-INV');
      const invDate = p.invoiceDate || now.slice(0, 10);
      const dt = new Date(invDate);
      const monthName = p.invoiceMonth || window.OJ_DATA.months[isNaN(dt.getTime()) ? new Date().getMonth() : dt.getMonth()];
      const yearNum = isNaN(dt.getTime()) ? new Date().getFullYear() : dt.getFullYear();
      const invNo = String(p.invoiceNo || `OJ-${yearNum}-${String(db.invoices.length + 1).padStart(4, '0')}`).trim();
      if (idx < 0 && db.invoices.some(x => x['Invoice No'] === invNo)) return { ok: false, error: 'Invoice No already exists.' };

      let subtotal = 0;
      const items = (p.items || []).map((it, i) => {
        const qty = Number(it.qty) || 0;
        const rate = Number(it.rate) || 0;
        const amt = Math.round(qty * rate * 100) / 100;
        subtotal += amt;
        return { 'Item ID': this.uid('ITM'), 'Invoice ID': id, 'Line No': i + 1, 'Description': it.description || '', 'HSN/Code': it.hsn || '', 'Qty': qty, 'Unit': it.unit || 'Nos', 'Rate': rate, 'Amount': amt };
      });
      const discount = Number(p.discount) || 0;
      const taxAmount = Number(p.taxAmount) || 0;
      const grandTotal = Math.round(Math.max(0, subtotal - discount + taxAmount) * 100) / 100;
      const fileName = String(p.fileName || `${invNo}_${p.customerName}`).replace(/[\\/:*?"<>|]+/g, '_');

      // Simulate monthly Drive folder auto-creation in local preview
      if (p.savePdfToDrive) {
        const fp = 'Invoices/' + monthName;
        const existingF = db.driveFolders.find(f => f.path === fp);
        if (existingF) existingF.fileCount += 1;
        else db.driveFolders.push({ path: fp, exists: true, fileCount: 1, url: '' });
      }

      const rec = {
        'Invoice ID': id, 'Invoice No': invNo, 'Invoice Date': invDate, 'Invoice Month': monthName,
        'Invoice Year': yearNum, 'File Name': fileName, 'Customer Name': p.customerName,
        'Contact Number': p.contactNumber || '', 'Customer Address': p.customerAddress || '',
        'Customer Email': p.customerEmail || '', 'Department': p.department || '', 'Subdepartment': p.subdepartment || '',
        'Subtotal': subtotal, 'Discount': discount, 'Tax Label': p.taxLabel || '', 'Tax Amount': taxAmount,
        'Grand Total': grandTotal, 'Payment Status': p.paymentStatus || 'Pending', 'Notes': p.notes || '',
        'Template Code': p.templateCode || 'STANDARD_CONFIGURABLE',
        'Drive File ID': p.savePdfToDrive ? 'LOCAL_PREVIEW_ONLY' : '',
        'Drive File URL': '', 'Folder Name': monthName, 'Updated At': now
      };
      if (idx >= 0) {
        db.invoices[idx] = { ...db.invoices[idx], ...rec };
        db.invoiceItems = db.invoiceItems.filter(it => it['Invoice ID'] !== id);
      } else {
        db.invoices.push({ ...rec, 'Created By': sess.username, 'Created At': now });
      }
      items.forEach(it => db.invoiceItems.push(it));

      const digits = String(rec['Contact Number']).replace(/\D+/g, '');
      const waPhone = digits.length === 10 ? '91' + digits : digits;
      const msg = `OJ (Orb Nexus JobNst) Invoice Reference\nInvoice No: ${invNo}\nDate: ${invDate}\nCustomer: ${rec['Customer Name']}\nTotal: ₹${grandTotal.toFixed(2)}\n(Note: Standard WhatsApp click-to-chat cannot auto-attach PDFs. Attach PDF manually if needed.)`;
      this.addAudit(db, sess, idx >= 0 ? 'UPDATE' : 'CREATE', 'invoices', id, `Invoice ${invNo} -> Invoices/${monthName}/`);
      this.saveLocalDB(db);
      return {
        ok: true, invoice: rec, items,
        pdf: p.savePdfToDrive ? { fileName: fileName + '.pdf', folderPath: 'Invoices/' + monthName, localSimulated: true } : null,
        whatsappLink: `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`
      };
    }

    if (action === 'invoices.markShared') {
      const inv = db.invoices.find(i => i['Invoice ID'] === p.invoiceId);
      if (inv) inv['Shared At'] = now;
      this.addAudit(db, sess, 'SHARE', 'invoices', p.invoiceId, 'Opened WhatsApp share link');
      this.saveLocalDB(db);
      return { ok: true };
    }

    if (action === 'finance.save') {
      if (!this.localCan(db, sess, 'finance', p.entryId ? 'edit' : 'add')) return { ok: false, error: 'Permission denied.' };
      const id = p.entryId || this.uid('FIN');
      const rec = { 'Entry ID': id, 'Date': p.date || now.slice(0, 10), 'Type': p.type, 'Category': p.category || '', 'Department': p.department || '', 'Reference ID': p.referenceId || '', 'Particulars': p.particulars || '', 'Amount': Number(p.amount) || 0, 'Period': p.period || '', 'Tax Tag': p.taxTag || '', 'Status': p.status || 'Recorded', 'Remarks': p.remarks || '', 'Updated At': now };
      const idx = db.financeEntries.findIndex(x => x['Entry ID'] === id);
      if (idx >= 0) db.financeEntries[idx] = rec; else db.financeEntries.push(rec);
      this.addAudit(db, sess, idx >= 0 ? 'UPDATE' : 'CREATE', 'finance', id, p.type + ': ' + p.particulars);
      this.saveLocalDB(db);
      return { ok: true };
    }

    if (action === 'meetings.save') {
      if (!this.localCan(db, sess, 'meetings', p.meetingId ? 'edit' : 'add')) return { ok: false, error: 'Permission denied.' };
      const id = p.meetingId || this.uid('MTG');
      const rec = {
        'Meeting ID': id, 'Meeting Type': p.meetingType, 'Frequency': p.frequency, 'Title': p.title,
        'Meeting Date': p.meetingDate || now.slice(0, 10), 'Time': p.time || '', 'Location': p.location || '',
        'Department': p.department || '', 'State': p.state || '', 'District': p.district || '',
        'Chair Person': p.chairPerson || '', 'Participants': p.participants || '',
        'Agenda JSON': typeof p.agenda === 'string' ? p.agenda : JSON.stringify(p.agenda || []),
        'Status': p.status || 'Scheduled', 'Record Drive URL': p.recordDriveUrl || '', 'Updated At': now
      };
      const idx = db.meetings.findIndex(m => m['Meeting ID'] === id);
      if (idx >= 0) db.meetings[idx] = rec; else db.meetings.push(rec);
      if (p.minutes) {
        const midx = db.meetingMinutes.findIndex(m => m['Meeting ID'] === id);
        const minRec = { 'Minute ID': midx >= 0 ? db.meetingMinutes[midx]['Minute ID'] : this.uid('MIN'), 'Meeting ID': id, 'Previous Decisions Review': p.minutes.previousReview || '', 'Discussion Summary': p.minutes.summary || '', 'Decisions JSON': JSON.stringify(p.minutes.decisions || []), 'Action Items JSON': JSON.stringify(p.minutes.actionItems || []), 'Action Taken Report': p.minutes.actionTaken || '', 'Recorded By': sess.username, 'Updated At': now };
        if (midx >= 0) db.meetingMinutes[midx] = minRec; else db.meetingMinutes.push(minRec);
      }
      this.addAudit(db, sess, idx >= 0 ? 'UPDATE' : 'CREATE', 'meetings', id, p.meetingType + ' - ' + p.title);
      this.saveLocalDB(db);
      return { ok: true };
    }

    if (action === 'coordination.save') {
      if (!this.localCan(db, sess, 'coordination', p.coordId ? 'edit' : 'add')) return { ok: false, error: 'Permission denied.' };
      const id = p.coordId || this.uid('CRD');
      const rec = { 'Coord ID': id, 'Date': p.date || now.slice(0, 10), 'From Department': p.fromDepartment || '', 'To Department': p.toDepartment || '', 'Subject': p.subject || '', 'Request Type': p.requestType || 'Update', 'Details': p.details || '', 'Priority': p.priority || 'Normal', 'Assigned To': p.assignedTo || '', 'Due Date': p.dueDate || '', 'Status': p.status || 'Open', 'Resolution': p.resolution || '', 'Updated At': now };
      const idx = db.coordination.findIndex(x => x['Coord ID'] === id);
      if (idx >= 0) db.coordination[idx] = rec; else db.coordination.push(rec);
      this.addAudit(db, sess, idx >= 0 ? 'UPDATE' : 'CREATE', 'coordination', id, p.subject);
      this.saveLocalDB(db);
      return { ok: true };
    }

    if (action === 'website.saveContent') {
      if (!this.localCan(db, sess, 'website', 'edit')) return { ok: false, error: 'Permission denied.' };
      Object.entries(p.updates || {}).forEach(([k, v]) => {
        const item = db.websiteContent.find(c => c['Content Key'] === k);
        if (item) item['Value'] = String(v);
        else db.websiteContent.push({ 'Content Key': k, 'Section': 'custom', 'Label': k, 'Value': String(v) });
      });
      this.addAudit(db, sess, 'UPDATE_WEBSITE_CONTENT', 'website', 'CONTENT', 'Updated website content');
      this.saveLocalDB(db);
      return { ok: true };
    }

    if (action === 'website.uploadImage') {
      if (!this.localCan(db, sess, 'website', 'add')) return { ok: false, error: 'Permission denied.' };
      const id = this.uid('IMG');
      const img = { 'Image ID': id, 'Category': p.category || 'gallery', 'Title': p.title || '', 'Alt Text': p.altText || p.title || '', 'Image URL': p.imageUrl || p.base64 || '', 'Link Target': p.linkTarget || '', 'Sort Order': Number(p.sortOrder) || 10, 'Is Active': 'TRUE', 'Created At': now };
      db.websiteImages.push(img);
      if (p.category === 'logo') {
        const lc = db.websiteContent.find(c => c['Content Key'] === 'logo_url');
        if (lc) lc['Value'] = img['Image URL'];
      }
      this.addAudit(db, sess, 'UPLOAD_IMAGE', 'website', id, p.category + ' image added');
      this.saveLocalDB(db);
      return { ok: true, image: img };
    }

    if (action === 'website.deleteImage') {
      if (!this.localCan(db, sess, 'website', 'delete')) return { ok: false, error: 'Permission denied.' };
      const img = db.websiteImages.find(i => i['Image ID'] === p.imageId);
      if (img) img['Is Active'] = 'FALSE';
      this.saveLocalDB(db);
      return { ok: true };
    }

    if (action === 'website.syncFromDrive') {
      return { ok: false, error: 'Drive folder auto-sync requires live Google Apps Script mode (connected automatically on your Netlify / GAS URL).' };
    }

    if (action === 'posts.save') {
      if (!this.localCan(db, sess, 'website', p.postId ? 'edit' : 'add')) return { ok: false, error: 'Permission denied.' };
      db.posts = db.posts || [];
      const postId = p.postId || ('POST-' + new Date().getFullYear() + '-' + Math.random().toString(36).slice(2, 7).toUpperCase());
      const handle = String(p.handle || 'oj').toLowerCase().replace(/^@/, '').replace(/[^a-z0-9_]/g, '') || 'oj';
      const imgs = Array.isArray(p.imageUrls) ? p.imageUrls.filter(Boolean) : [];
      if (Array.isArray(p.files)) p.files.forEach(f => { if (f && f.base64) imgs.push(f.base64); });
      const dept = String(p.department || 'General').replace(/[\\/:*?"<>|]+/g, '_');
      const cat = String(p.category || p.profileName || handle).replace(/[\\/:*?"<>|]+/g, '_');
      const slug = String(p.title || 'product').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 48);
      const folderPath = `Product Media/${dept}/${cat}/${now.slice(0, 10)}_${slug}_${postId}`;
      const mrp = Number(p.mrp) || 0;
      const sell = Number(p.sellingPrice) || 0;
      const disc = (mrp > sell && sell > 0) ? Math.round(((mrp - sell) / mrp) * 100) : (Number(p.discountPercent) || 0);
      const idx = db.posts.findIndex(x => x['Post ID'] === postId);
      const rec = {
        'Post ID': postId, 'SKU': p.sku || `OJ-${handle.toUpperCase().slice(0, 4)}-${postId.split('-').pop()}`,
        'Handle': handle, 'Profile Name': p.profileName || '@' + handle,
        'Department': p.department || 'General', 'Category': p.category || '',
        'Title': p.title, 'Caption': p.caption || '', 'Images JSON': JSON.stringify(imgs),
        'Tags': p.tags || '', 'Location': p.location || '',
        'MRP': mrp || '', 'Selling Price': sell || '', 'Discount Percent': disc || 0,
        'Price Label': p.priceLabel || (sell > 0 ? ('₹' + sell) : ''),
        'Stock Qty': p.stockQty === '' || p.stockQty === undefined ? '' : Math.max(0, parseInt(p.stockQty, 10) || 0),
        'Unit': p.unit || 'pcs', 'Colors': p.colors || '', 'Sizes': p.sizes || '',
        'Attributes JSON': typeof p.attributes === 'string' ? p.attributes : JSON.stringify(p.attributes || []),
        'Inquiry Only': p.inquiryOnly ? 'TRUE' : 'FALSE',
        'Catalogue Link': p.catalogueLink || '', 'Instagram Link': p.instagramLink || '',
        'WhatsApp Number': p.whatsappNumber || '', 'Call Number': p.callNumber || p.whatsappNumber || '',
        'Drive Folder Path': folderPath, 'Drive Folder URL': '',
        'Status': p.status || 'Published', 'Is Featured': p.isFeatured ? 'TRUE' : 'FALSE', 'Updated At': now
      };
      if (idx >= 0) db.posts[idx] = { ...db.posts[idx], ...rec };
      else db.posts.push({ ...rec, 'Created By': sess.username, 'Created At': now });
      this.addAudit(db, sess, 'PUBLISH_POST', 'website', postId, '@' + handle + ': ' + p.title);
      this.saveLocalDB(db);
      return { ok: true, post: rec, sharePath: '#post/' + postId, driveFolderPath: folderPath };
    }

    if (action === 'bookings.update') {
      if (!this.localCan(db, sess, 'bookings', 'edit')) return { ok: false, error: 'Permission denied.' };
      db.bookings = db.bookings || [];
      const b = db.bookings.find(x => x['Booking ID'] === p.bookingId);
      if (!b) return { ok: false, error: 'Booking not found.' };
      if (p.status) b['Status'] = p.status;
      if (p.assignedTo !== undefined) b['Assigned To'] = p.assignedTo;
      if (p.invoiceId !== undefined) b['Invoice ID'] = p.invoiceId;
      if (p.notes !== undefined) b['Notes'] = p.notes;
      b['Updated At'] = now;
      this.addAudit(db, sess, 'UPDATE_BOOKING', 'bookings', p.bookingId, 'Status -> ' + (p.status || b['Status']));
      this.saveLocalDB(db);
      return { ok: true };
    }

    if (action === 'posts.deleteWithDrive') {
      if (!this.localCan(db, sess, 'website', 'delete') && sess.roleCode !== 'FOUNDER') return { ok: false, error: 'Permission denied.' };
      db.posts = (db.posts || []).filter(x => x['Post ID'] !== p.postId);
      this.saveLocalDB(db);
      return { ok: true, drive: { trashed: true } };
    }

    if (action === 'posts.bulkUpload') {
      let c = 0;
      for (const r of (p.rows || [])) {
        if (!r.title) continue;
        await this.localDispatch('posts.save', r, token);
        c++;
      }
      return { ok: true, createdCount: c, errors: [] };
    }

    if (action === 'stock.adjust') {
      db.stockMovements = db.stockMovements || [];
      const post = (db.posts || []).find(x => x['Post ID'] === p.postId || x['Product ID'] === p.productId);
      if (!post) return { ok: false, error: 'Product not found.' };
      const cur = Number(post['Stock Qty']) || 0;
      let delta = parseInt(p.qtyChange, 10) || 0;
      if (/^OUT/i.test(p.movementType || '') && delta > 0) delta = -delta;
      const next = Math.max(0, cur + delta);
      post['Stock Qty'] = next;
      db.stockMovements.push({ 'Movement ID': this.uid('STK'), 'Timestamp': now, 'Product ID': post['Product ID'] || post['Post ID'], 'Post ID': post['Post ID'], 'SKU': post['SKU'], 'Product Title': post['Title'], 'Department': post['Department'], 'Movement Type': p.movementType || 'ADJUST', 'Qty Change': delta, 'Balance After': next, 'Reference ID': p.referenceId || '', 'Performed By': sess.username, 'Remarks': p.remarks || '' });
      this.saveLocalDB(db);
      return { ok: true, balanceAfter: next };
    }

    if (action === 'bookings.verifyPayment') {
      const bk = (db.bookings || []).find(x => x['Booking ID'] === p.bookingId);
      if (!bk) return { ok: false, error: 'Order not found.' };
      bk['Payment Verification'] = p.decision || 'Verified';
      bk['Updated At'] = now;
      this.saveLocalDB(db);
      return { ok: true, decision: bk['Payment Verification'] };
    }

    if (action === 'bookings.confirmAndInvoice') {
      const bk = (db.bookings || []).find(x => x['Booking ID'] === p.bookingId);
      if (!bk) return { ok: false, error: 'Order not found.' };
      const invRes = await this.localDispatch('invoices.save', {
        customerName: bk['Customer Name'], contactNumber: bk['Customer Phone'],
        customerAddress: bk['Location'], savePdfToDrive: true,
        items: [{ description: bk['Item Title'], qty: Number(bk['Quantity']) || 1, rate: Number(bk['Unit Price']) || 0 }]
      }, token);
      if (invRes.ok) { bk['Status'] = 'Confirmed'; bk['Invoice ID'] = invRes.invoice['Invoice No']; this.saveLocalDB(db); }
      return invRes;
    }

    if (action === 'notifications.list') return { ok: true, notifications: (db.notifications || []).slice().reverse() };
    if (action === 'notifications.markRead') {
      (db.notifications || []).forEach(n => { if (p.all || n['Notification ID'] === p.notificationId) n['Is Read'] = 'TRUE'; });
      this.saveLocalDB(db);
      return { ok: true };
    }
    if (action === 'messages.send') {
      db.messages = db.messages || [];
      const refId = p.referenceId || p.bookingId || p.productId || '';
      const ctxType = p.contextType || (String(refId).startsWith('OJ-BK-') ? 'Order' : (p.productId ? 'Product' : 'General'));
      const m = {
        'Message ID': this.uid('MSG'),
        'Thread ID': p.threadId || (sess.username + '__' + (p.retailerHandle || 'oj') + '__' + (refId || 'general')),
        'Timestamp': now,
        'Context Type': ctxType, 'Reference ID': refId,
        'Product ID': p.productId || '', 'Product Title': p.productTitle || '',
        'Context Link': p.contextLink || (p.postId ? '#post/' + p.postId : ''),
        'Context Summary': p.contextSummary || '',
        'Customer Username': sess.roleCode === 'CUSTOMER' ? sess.username : (p.customerUsername || ''),
        'Customer Name': p.customerName || sess.username, 'Retailer Handle': p.retailerHandle || 'oj',
        'Sender Username': sess.username, 'Sender Role': sess.roleCode, 'Body': p.body, 'Is Read': 'FALSE'
      };
      db.messages.push(m);
      this.saveLocalDB(db);
      return { ok: true, message: m };
    }
    if (action === 'messages.list') return { ok: true, messages: db.messages || [] };
    if (action === 'orders.mine') return { ok: true, orders: (db.bookings || []).filter(b => b['Customer Account ID'] === sess.accountId).reverse() };
    if (action === 'auth.updateProfile') {
      const c = (db.customers || []).find(x => x['Account ID'] === sess.accountId);
      if (c) Object.assign(c, { 'Full Name': p.fullName, 'Mobile': p.mobile, 'Email': p.email, 'Address': p.address, 'City': p.city, 'State': p.state });
      this.saveLocalDB(db);
      return { ok: true, user: { ...sess, ...p, roleName: 'Customer' } };
    }

    if (action === 'modules.save') {
      if (sess.roleCode !== 'FOUNDER') return { ok: false, error: 'Only Founder can add dashboard modules.' };
      const key = String(p.key || p.label || '').toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_|_$/g, '');
      const rec = { 'Module Key': key, 'Label': p.label, 'Icon': p.icon || '📌', 'Group': p.group || 'Custom', 'Route Type': p.routeType || 'link', 'Target URL': p.targetUrl || '', 'Description': p.description || '', 'Sort Order': Number(p.sortOrder) || 90, 'Is System': 'FALSE', 'Is Active': 'TRUE' };
      const idx = db.modules.findIndex(m => m['Module Key'] === key);
      if (idx >= 0) db.modules[idx] = rec; else db.modules.push(rec);
      this.addAudit(db, sess, 'SAVE_MODULE', 'settings', key, p.label);
      this.saveLocalDB(db);
      return { ok: true };
    }

    if (action === 'settings.save') {
      if (sess.roleCode !== 'FOUNDER') return { ok: false, error: 'Only Founder can change settings.' };
      Object.entries(p.updates || {}).forEach(([k, v]) => {
        const s = db.settings.find(x => x['Setting Key'] === k);
        if (s) s['Value'] = String(v);
        else db.settings.push({ 'Setting Key': k, 'Category': 'Custom', 'Label': k, 'Value': String(v) });
      });
      this.addAudit(db, sess, 'UPDATE_SETTINGS', 'settings', 'SETTINGS', 'Updated settings');
      this.saveLocalDB(db);
      return { ok: true };
    }

    if (action === 'drive.overview') {
      return { ok: true, drive: { rootFolderName: 'OJ MANAGEMENT SYSTEM', rootFolderUrl: '', folders: db.driveFolders } };
    }

    if (action === 'drive.backup') {
      if (sess.roleCode !== 'FOUNDER') return { ok: false, error: 'Only Founder can run backups.' };
      this.addAudit(db, sess, 'BACKUP', 'drive', 'LOCAL', 'Exported local backup snapshot');
      this.saveLocalDB(db);
      return { ok: true, fileName: 'OJ_Local_Backup_' + now.slice(0, 10) + '.json', localData: db };
    }

    if (action === 'record.delete') {
      if (!this.localCan(db, sess, p.moduleKey, 'delete')) return { ok: false, error: 'Delete permission denied.' };
      const map = { 'Departments': 'departments', 'Subdepartments': 'subdepartments', 'Services': 'services', 'Posts': 'posts', 'Bookings': 'bookings', 'Assets': 'assets', 'Expenses': 'expenses', 'Invoices': 'invoices', 'Finance Entries': 'financeEntries', 'Meetings': 'meetings', 'Coordination Log': 'coordination' };
      const arrKey = map[p.sheetName];
      if (!arrKey) return { ok: false, error: 'Invalid sheet.' };
      db[arrKey] = db[arrKey].filter(r => String(r[p.keyColumn]) !== String(p.keyValue));
      this.addAudit(db, sess, 'DELETE', p.moduleKey, p.keyValue, 'Deleted from ' + p.sheetName);
      this.saveLocalDB(db);
      return { ok: true };
    }

    return { ok: false, error: 'Unknown action: ' + action };
  }
};
