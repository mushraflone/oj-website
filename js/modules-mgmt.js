/**
 * OJ — Orb Nexus JobNst
 * Governance & Platform Modules:
 * Meetings Register, Interdepartmental Coordination, Reports, Website CMS,
 * Google Drive Management, System Settings (+ Custom Modules + Backups), Audit Logs
 */
window.OJ_MGMT = {
  // ------------------------------------------------------------------
  // MEETINGS REGISTER
  // ------------------------------------------------------------------
  renderMeetings(el) {
    const ws = OJ_APP.state.workspace;
    const meetings = ws.meetings || [];
    const minutes = ws.meetingMinutes || [];
    el.innerHTML = `
      <div class="grid grid-4 mb-2">
        ${Object.entries(OJ_DATA.meetingTemplates).map(([name, tpl]) => `
          <div class="card">
            <span class="badge badge-gold">${OJ_APP.esc(tpl.frequency)}</span>
            <h4 style="margin:0.4rem 0 0.2rem;">${OJ_APP.esc(name)}</h4>
            <p class="text-muted mb-0" style="font-size:0.78rem;">${OJ_APP.esc(tpl.participants)}</p>
          </div>`).join('')}
      </div>
      <div class="notice"><strong>Common Meeting Protocol:</strong> ${OJ_DATA.commonMeetingProtocol.join(' · ')}</div>
      <div class="table-toolbar">
        <input class="form-control" style="width:240px;" placeholder="Search meetings…" oninput="OJ_CORE.filterRows('mtg-tbl', this.value)">
        ${OJ_APP.can('meetings', 'add') ? `<button class="btn btn-primary btn-sm" onclick="OJ_MGMT.openMeetingModal()">+ Register Meeting</button>` : ''}
      </div>
      ${meetings.length ? `<div class="table-wrap"><table class="data-table" id="mtg-tbl">
        <thead><tr><th>ID</th><th>Type</th><th>Title</th><th>Date / Time</th><th>Frequency</th><th>Dept / Location</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${meetings.map(m => {
          const hasMin = minutes.some(x => x['Meeting ID'] === m['Meeting ID']);
          return `<tr>
            <td><code>${OJ_APP.esc(m['Meeting ID'])}</code></td>
            <td><span class="badge badge-gold">${OJ_APP.esc(m['Meeting Type'])}</span></td>
            <td><strong>${OJ_APP.esc(m['Title'])}</strong></td>
            <td>${OJ_APP.esc(m['Meeting Date'])} ${OJ_APP.esc(m['Time'] || '')}</td>
            <td>${OJ_APP.esc(m['Frequency'])}</td>
            <td>${OJ_APP.esc([m['Department'], m['District'], m['State']].filter(Boolean).join(' · ') || '—')}</td>
            <td><span class="badge ${hasMin ? 'badge-emerald' : 'badge-amber'}">${OJ_APP.esc(m['Status'])}${hasMin ? ' (Minutes)' : ''}</span></td>
            <td>${OJ_APP.can('meetings', 'edit') ? `<button class="btn btn-secondary btn-sm" onclick="OJ_MGMT.openMeetingModal('${OJ_APP.esc(m['Meeting ID'])}')">Open / Minutes</button>` : '—'}</td>
          </tr>`;
        }).join('')}</tbody>
      </table></div>` : `<div class="card empty-state"><div class="empty-icon">📅</div><h4>Official Meeting Register is Empty</h4><p>Schedule Departmental (Monthly), DM Management (Quarterly), State Management (Quarterly), or AGM (Annual) meetings with pre-loaded official agendas.</p></div>`}`;
  },

  openMeetingModal(meetingId) {
    const ws = OJ_APP.state.workspace;
    const m = meetingId ? (ws.meetings || []).find(x => x['Meeting ID'] === meetingId) : {};
    const min = meetingId ? (ws.meetingMinutes || []).find(x => x['Meeting ID'] === meetingId) : {};
    const depts = ws.departments || [];
    const defaultType = m['Meeting Type'] || 'Departmental Meeting';
    const tpl = OJ_DATA.meetingTemplates[defaultType] || OJ_DATA.meetingTemplates['Departmental Meeting'];
    let agendaText = '';
    try { agendaText = JSON.parse(m['Agenda JSON'] || '[]').join('\n'); } catch (e) {}
    if (!agendaText) agendaText = tpl.agenda.join('\n');

    OJ_APP.openModal(meetingId ? 'Meeting Details & Minutes' : 'Register Official Meeting', `
      <form id="mtg-form">
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Meeting Type *</label>
            <select class="form-control" name="meetingType" onchange="OJ_MGMT.applyMeetingTemplate(this.value)">
              ${Object.keys(OJ_DATA.meetingTemplates).map(t => `<option ${defaultType === t ? 'selected' : ''}>${OJ_APP.esc(t)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label class="form-label">Frequency</label><input class="form-control" name="frequency" value="${OJ_APP.esc(m['Frequency'] || tpl.frequency)}"></div>
          <div class="form-group full"><label class="form-label">Title *</label><input class="form-control" name="title" value="${OJ_APP.esc(m['Title'] || '')}" required placeholder="e.g., Monthly Departmental Review"></div>
          <div class="form-group"><label class="form-label">Date *</label><input class="form-control" type="date" name="meetingDate" value="${OJ_APP.esc((m['Meeting Date'] || new Date().toISOString().slice(0, 10)).slice(0, 10))}" required></div>
          <div class="form-group"><label class="form-label">Time</label><input class="form-control" type="time" name="time" value="${OJ_APP.esc(m['Time'] || '')}"></div>
          <div class="form-group"><label class="form-label">Department</label><select class="form-control" name="department"><option value="">All / Cross-dept</option>${depts.map(d => `<option ${m['Department'] === d['Department Name'] ? 'selected' : ''}>${OJ_APP.esc(d['Department Name'])}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Chair Person</label><input class="form-control" name="chairPerson" value="${OJ_APP.esc(m['Chair Person'] || '')}"></div>
          <div class="form-group"><label class="form-label">District</label><input class="form-control" name="district" value="${OJ_APP.esc(m['District'] || '')}"></div>
          <div class="form-group"><label class="form-label">State</label><input class="form-control" name="state" value="${OJ_APP.esc(m['State'] || '')}"></div>
          <div class="form-group"><label class="form-label">Location</label><input class="form-control" name="location" value="${OJ_APP.esc(m['Location'] || '')}"></div>
          <div class="form-group"><label class="form-label">Status</label><select class="form-control" name="status">${['Scheduled', 'Completed', 'Postponed'].map(s => `<option ${m['Status'] === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
          <div class="form-group full"><label class="form-label">Participants</label><input class="form-control" name="participants" value="${OJ_APP.esc(m['Participants'] || tpl.participants)}"></div>
          <div class="form-group full"><label class="form-label">Agenda (one item per line)</label><textarea class="form-control" name="agenda" style="min-height:110px;">${OJ_APP.esc(agendaText)}</textarea></div>
          <div class="form-group full"><label class="form-label">Minutes — Previous Decisions Review</label><textarea class="form-control" name="previousReview">${OJ_APP.esc(min ? (min['Previous Decisions Review'] || '') : '')}</textarea></div>
          <div class="form-group full"><label class="form-label">Minutes — Discussion Summary & Decisions</label><textarea class="form-control" name="summary">${OJ_APP.esc(min ? (min['Discussion Summary'] || '') : '')}</textarea></div>
          <div class="form-group full"><label class="form-label">Action-Taken Report / Assigned Deadlines</label><textarea class="form-control" name="actionTaken">${OJ_APP.esc(min ? (min['Action Taken Report'] || '') : '')}</textarea></div>
        </div>
      </form>`, [
      { label: 'Cancel', className: 'btn-secondary', onClick: () => OJ_APP.closeModal() },
      { label: 'Save Meeting', className: 'btn-primary', onClick: async () => {
        const f = document.getElementById('mtg-form');
        if (!f.reportValidity()) return;
        const res = await OJ_API.call('meetings.save', {
          meetingId: meetingId || '', meetingType: f.meetingType.value, frequency: f.frequency.value,
          title: f.title.value, meetingDate: f.meetingDate.value, time: f.time.value,
          department: f.department.value, chairPerson: f.chairPerson.value,
          district: f.district.value, state: f.state.value, location: f.location.value,
          status: f.status.value, participants: f.participants.value,
          agenda: f.agenda.value.split('\n').map(s => s.trim()).filter(Boolean),
          minutes: { previousReview: f.previousReview.value, summary: f.summary.value, actionTaken: f.actionTaken.value }
        });
        if (!res.ok) return OJ_APP.toast(res.error, 'error');
        OJ_APP.closeModal();
        await OJ_APP.refreshWorkspace();
        OJ_APP.toast('Meeting saved to official register.', 'success');
        OJ_APP.render();
      }}
    ], 'modal-lg');
  },

  applyMeetingTemplate(type) {
    const f = document.getElementById('mtg-form');
    const tpl = OJ_DATA.meetingTemplates[type];
    if (!f || !tpl) return;
    f.frequency.value = tpl.frequency;
    f.participants.value = tpl.participants;
    f.agenda.value = tpl.agenda.join('\n');
  },

  // ------------------------------------------------------------------
  // INTERDEPARTMENTAL COORDINATION
  // ------------------------------------------------------------------
  renderCoordination(el) {
    const list = OJ_APP.state.workspace.coordination || [];
    el.innerHTML = `
      <div class="table-toolbar">
        <input class="form-control" style="width:240px;" placeholder="Search coordination items…" oninput="OJ_CORE.filterRows('crd-tbl', this.value)">
        ${OJ_APP.can('coordination', 'add') ? `<button class="btn btn-primary btn-sm" onclick="OJ_MGMT.openCoordModal()">+ New Request / Update</button>` : ''}
      </div>
      ${list.length ? `<div class="table-wrap"><table class="data-table" id="crd-tbl">
        <thead><tr><th>ID</th><th>Date</th><th>From → To</th><th>Subject</th><th>Priority</th><th>Due Date</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${list.map(c => `<tr>
          <td><code>${OJ_APP.esc(c['Coord ID'])}</code></td>
          <td>${OJ_APP.esc(c['Date'])}</td>
          <td>${OJ_APP.esc(c['From Department'])} → <strong>${OJ_APP.esc(c['To Department'])}</strong></td>
          <td>${OJ_APP.esc(c['Subject'])}</td>
          <td><span class="badge ${c['Priority'] === 'High' ? 'badge-rose' : ''}">${OJ_APP.esc(c['Priority'])}</span></td>
          <td>${OJ_APP.esc(c['Due Date'] || '—')}</td>
          <td><span class="badge ${c['Status'] === 'Resolved' ? 'badge-emerald' : 'badge-amber'}">${OJ_APP.esc(c['Status'])}</span></td>
          <td>${OJ_APP.can('coordination', 'edit') ? `<button class="btn btn-secondary btn-sm" onclick="OJ_MGMT.openCoordModal('${OJ_APP.esc(c['Coord ID'])}')">Update</button>` : '—'}</td>
        </tr>`).join('')}</tbody>
      </table></div>` : `<div class="card empty-state"><div class="empty-icon">🔗</div><h4>No interdepartmental items logged yet</h4><p>Coordinate shared projects, share reports, and track issue resolution across departments.</p></div>`}`;
  },

  openCoordModal(coordId) {
    const ws = OJ_APP.state.workspace;
    const c = coordId ? (ws.coordination || []).find(x => x['Coord ID'] === coordId) : {};
    const depts = ws.departments || [];
    OJ_APP.openModal(coordId ? 'Update Coordination Item' : 'New Coordination Request', `
      <form id="crd-form">
        <div class="form-grid">
          <div class="form-group"><label class="form-label">From Department *</label><select class="form-control" name="fromDepartment">${depts.map(d => `<option ${c['From Department'] === d['Department Name'] ? 'selected' : ''}>${OJ_APP.esc(d['Department Name'])}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">To Department *</label><select class="form-control" name="toDepartment">${depts.map(d => `<option ${c['To Department'] === d['Department Name'] ? 'selected' : ''}>${OJ_APP.esc(d['Department Name'])}</option>`).join('')}</select></div>
          <div class="form-group full"><label class="form-label">Subject *</label><input class="form-control" name="subject" value="${OJ_APP.esc(c['Subject'] || '')}" required></div>
          <div class="form-group"><label class="form-label">Priority</label><select class="form-control" name="priority">${['Low', 'Normal', 'High'].map(p => `<option ${c['Priority'] === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Due Date</label><input class="form-control" type="date" name="dueDate" value="${OJ_APP.esc(c['Due Date'] || '')}"></div>
          <div class="form-group"><label class="form-label">Status</label><select class="form-control" name="status">${['Open', 'In Progress', 'Resolved', 'Closed'].map(s => `<option ${c['Status'] === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Assigned To</label><input class="form-control" name="assignedTo" value="${OJ_APP.esc(c['Assigned To'] || '')}"></div>
          <div class="form-group full"><label class="form-label">Details</label><textarea class="form-control" name="details">${OJ_APP.esc(c['Details'] || '')}</textarea></div>
          <div class="form-group full"><label class="form-label">Resolution / Update</label><textarea class="form-control" name="resolution">${OJ_APP.esc(c['Resolution'] || '')}</textarea></div>
        </div>
      </form>`, [
      { label: 'Cancel', className: 'btn-secondary', onClick: () => OJ_APP.closeModal() },
      { label: 'Save', className: 'btn-primary', onClick: async () => {
        const f = document.getElementById('crd-form');
        if (!f.reportValidity()) return;
        const res = await OJ_API.call('coordination.save', {
          coordId: coordId || '', fromDepartment: f.fromDepartment.value, toDepartment: f.toDepartment.value,
          subject: f.subject.value, priority: f.priority.value, dueDate: f.dueDate.value,
          status: f.status.value, assignedTo: f.assignedTo.value, details: f.details.value, resolution: f.resolution.value
        });
        if (!res.ok) return OJ_APP.toast(res.error, 'error');
        OJ_APP.closeModal();
        await OJ_APP.refreshWorkspace();
        OJ_APP.toast('Coordination record saved.', 'success');
        OJ_APP.render();
      }}
    ]);
  },

  // ------------------------------------------------------------------
  // REPORTS
  // ------------------------------------------------------------------
  renderReports(el) {
    const ws = OJ_APP.state.workspace;
    el.innerHTML = `
      <div class="grid grid-3">
        <div class="card">
          <h3 class="mt-0">Employees Report</h3>
          <p class="text-muted">${(ws.employees || []).length} records available for export.</p>
          <button class="btn btn-primary btn-sm" onclick="OJ_CORE.exportEmployeesCSV()">↓ Download CSV</button>
        </div>
        <div class="card">
          <h3 class="mt-0">Assets Purchase Report</h3>
          <p class="text-muted">${(ws.assets || []).length} assets recorded.</p>
          <button class="btn btn-primary btn-sm" onclick="OJ_OPS.exportAssetsCSV()">↓ Download CSV</button>
        </div>
        <div class="card">
          <h3 class="mt-0">Expenses Report</h3>
          <p class="text-muted">${(ws.expenses || []).length} expense entries recorded.</p>
          <button class="btn btn-primary btn-sm" onclick="OJ_OPS.exportExpensesCSV()">↓ Download CSV</button>
        </div>
        <div class="card">
          <h3 class="mt-0">Invoices Report</h3>
          <p class="text-muted">${(ws.invoices || []).length} invoices issued.</p>
          <button class="btn btn-primary btn-sm" onclick="OJ_OPS.exportInvoicesCSV()">↓ Download CSV</button>
        </div>
        <div class="card">
          <h3 class="mt-0">Meetings Register Report</h3>
          <p class="text-muted">${(ws.meetings || []).length} meetings logged.</p>
          <button class="btn btn-primary btn-sm" onclick="OJ_APP.exportCSV('OJ_Meetings.csv',['Meeting ID','Meeting Type','Frequency','Title','Meeting Date','Department','District','State','Status'],(OJ_APP.state.workspace.meetings||[]).map(m=>[m['Meeting ID'],m['Meeting Type'],m['Frequency'],m['Title'],m['Meeting Date'],m['Department'],m['District'],m['State'],m['Status']]))">↓ Download CSV</button>
        </div>
        <div class="card">
          <h3 class="mt-0">Audit Logs Export</h3>
          <p class="text-muted">${(ws.auditLogs || []).length} activity records.</p>
          <button class="btn btn-primary btn-sm" onclick="OJ_APP.exportCSV('OJ_AuditLogs.csv',['Log ID','Timestamp','Username','Role Code','Action','Module','Record ID','Summary'],(OJ_APP.state.workspace.auditLogs||[]).map(a=>[a['Log ID'],a['Timestamp'],a['Username'],a['Role Code'],a['Action'],a['Module'],a['Record ID'],a['Summary']]))">↓ Download CSV</button>
        </div>
      </div>`;
  },

  // ------------------------------------------------------------------
  // WEBSITE MANAGEMENT (CMS + DRIVE IMAGES + SERVICES)
  // ------------------------------------------------------------------
  renderWebsite(el) {
    const ws = OJ_APP.state.workspace;
    const content = ws.websiteContent || [];
    const images = (ws.websiteImages || []).filter(i => String(i['Is Active']).toUpperCase() !== 'FALSE');
    const posts = ws.posts || [];
    const services = ws.services || [];

    el.innerHTML = `
      <div class="tabs">
        <button class="tab-btn active" onclick="OJ_MGMT.switchCmsTab(this,'cms-posts')">Posts Studio (${posts.length})</button>
        <button class="tab-btn" onclick="OJ_MGMT.switchCmsTab(this,'cms-images')">Logo & Drive Sync (${images.length})</button>
        <button class="tab-btn" onclick="OJ_MGMT.switchCmsTab(this,'cms-services')">Profiles / Catalogues (${services.length})</button>
        <button class="tab-btn" onclick="OJ_MGMT.switchCmsTab(this,'cms-content')">Brand & Settings</button>
      </div>

      <div id="cms-posts">
        <div class="table-toolbar">
          <input class="form-control" style="width:220px;" placeholder="Search Product ID, title…" oninput="OJ_CORE.filterRows('cat-tbl', this.value)">
          <div class="flex flex-wrap gap-1">
            <button class="btn btn-secondary btn-sm" onclick="OJ_MGMT.downloadBulkCsvTemplate()">↓ CSV Template</button>
            <label class="btn btn-secondary btn-sm" style="cursor:pointer;">↑ Bulk Upload CSV<input type="file" accept=".csv" style="display:none;" onchange="OJ_MGMT.handleBulkCsv(this)"></label>
            <button class="btn btn-primary btn-sm" onclick="OJ_MGMT.openPostStudioModal()">+ Publish Product</button>
          </div>
        </div>
        ${posts.length ? `<div class="table-wrap"><table class="data-table" id="cat-tbl">
          <thead><tr><th>Product ID</th><th>Product</th><th>Profile / Dept</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>${posts.map(p => {
            const link = `${location.origin}${location.pathname}#post/${p['Post ID']}`;
            return `<tr>
              <td><code>${OJ_APP.esc(p['Product ID'] || p['Post ID'])}</code></td>
              <td><strong>${OJ_APP.esc(p['Title'])}</strong><br><span class="text-muted" style="font-size:0.72rem;">${OJ_APP.esc(p['Drive Folder Path'] || '')}</span></td>
              <td><code>@${OJ_APP.esc(p['Handle'])}</code><br><span class="text-dim" style="font-size:0.72rem;">${OJ_APP.esc(p['Department'] || '')}</span></td>
              <td>${p['Selling Price'] ? '₹' + OJ_APP.esc(p['Selling Price']) : '—'}${p['Discount Percent'] > 0 ? ` <span class="badge badge-emerald">${p['Discount Percent']}%</span>` : ''}</td>
              <td>${p['Stock Qty'] !== '' && p['Stock Qty'] !== undefined ? `<span class="badge ${Number(p['Stock Qty']) <= 5 ? 'badge-rose' : 'badge-emerald'}">${OJ_APP.esc(p['Stock Qty'])}</span>` : '∞'}</td>
              <td><span class="badge ${p['Status'] === 'Published' ? 'badge-emerald' : ''}">${OJ_APP.esc(p['Status'])}</span></td>
              <td class="flex gap-1 flex-wrap">
                <button class="btn btn-secondary btn-sm" onclick="OJ_MGMT.openPostStudioModal('${OJ_APP.esc(p['Post ID'])}')">Edit</button>
                <button class="btn btn-ghost btn-sm" onclick="navigator.clipboard.writeText('${OJ_APP.esc(link)}');OJ_APP.toast('Link copied!','success')">Share</button>
                <button class="btn btn-danger btn-sm" onclick="OJ_MGMT.deleteProductAndDrive('${OJ_APP.esc(p['Post ID'])}','${OJ_APP.esc(p['Title'])}')">Delete</button>
              </td>
            </tr>`;
          }).join('')}</tbody>
        </table></div>` : `<div class="card empty-state"><div class="empty-icon">📷</div><h4>No products in catalog yet</h4><p>Publish your first product from your phone camera/gallery or import many at once via Bulk CSV Upload.</p><button class="btn btn-primary" onclick="OJ_MGMT.openPostStudioModal()">+ Publish First Product</button></div>`}
      </div>

      <div id="cms-content" class="card hidden">
        <form id="cms-content-form">
          <div class="form-grid">
            ${content.map(c => `<div class="form-group ${c['Value Type'] === 'textarea' ? 'full' : ''}">
              <label class="form-label">${OJ_APP.esc(c['Label'])} <span class="text-dim">(${OJ_APP.esc(c['Content Key'])})</span></label>
              ${c['Value Type'] === 'textarea'
                ? `<textarea class="form-control" name="${OJ_APP.esc(c['Content Key'])}">${OJ_APP.esc(c['Value'])}</textarea>`
                : `<input class="form-control" name="${OJ_APP.esc(c['Content Key'])}" value="${OJ_APP.esc(c['Value'])}">`}
            </div>`).join('')}
          </div>
          <button type="button" class="btn btn-primary mt-2" onclick="OJ_MGMT.saveWebsiteContent()">Save Website Content</button>
        </form>
      </div>

      <div id="cms-images" class="hidden">
        <div class="notice notice-blue flex justify-between items-center flex-wrap gap-2">
          <div>
            <strong>Smart Auto-Sync from Google Drive:</strong> Drop images in <code>OJ MANAGEMENT SYSTEM/Website Assets/</code> (named after the department/service, e.g., <code>OJ Print Studio.jpg</code> or <code>NST Department.png</code>) and catalogue PDFs in <code>Department Files/</code> (e.g., <code>OJ Print Studio Catalogue.pdf</code>). Click Sync to auto-assign them to the exact right cards!
          </div>
          <button type="button" class="btn btn-emerald btn-sm" onclick="OJ_MGMT.syncImagesFromDrive()">🔄 Sync from Google Drive</button>
        </div>
        <div class="card mb-2">
          <h3 class="mt-0">Upload / Register Image (Google Drive Website Assets/)</h3>
          <form id="cms-img-form">
            <div class="form-grid form-grid-3">
              <div class="form-group"><label class="form-label">Category</label>
                <select class="form-control" name="category">
                  <option value="logo">Company Logo</option>
                  <option value="homepage">Homepage Rotating Image</option>
                  <option value="department">Department Image</option>
                  <option value="service">Service Image</option>
                  <option value="gallery">Gallery</option>
                </select>
              </div>
              <div class="form-group"><label class="form-label">Title *</label><input class="form-control" name="title" required></div>
              <div class="form-group"><label class="form-label">Sort Order</label><input class="form-control" type="number" name="sortOrder" value="1"></div>
              <div class="form-group"><label class="form-label">Upload Image File</label><input class="form-control" type="file" name="file" accept="image/*"></div>
              <div class="form-group"><label class="form-label">OR Direct Image URL</label><input class="form-control" name="imageUrl" placeholder="https://..."></div>
              <div class="form-group"><label class="form-label">Alt Text</label><input class="form-control" name="altText"></div>
              <div class="form-group full"><label class="form-label">Tags (comma-separated, e.g., print, banner, ojhome, travel)</label><input class="form-control" name="tags" placeholder="Auto-filled on Drive sync or type custom tags"></div>
              <div class="form-group full"><label class="form-label">Location (city / district / state, e.g., Jammu & Kashmir, Srinagar, Global)</label><input class="form-control" name="location" placeholder="Used for Near Me & location filtering"></div>
            </div>
            <button type="button" class="btn btn-primary" onclick="OJ_MGMT.uploadWebsiteImage()">Add Image to Website</button>
          </form>
        </div>
        ${images.length ? `<div class="grid grid-3">${images.map(img => `
          <div class="card">
            <img class="card-img" src="${OJ_APP.esc(img['Image URL'])}" alt="${OJ_APP.esc(img['Alt Text'])}">
            <div class="flex justify-between items-center">
              <div><strong>${OJ_APP.esc(img['Title'])}</strong><br><span class="badge">${OJ_APP.esc(img['Category'])}</span></div>
              <button class="btn btn-danger btn-sm" onclick="OJ_MGMT.deleteWebsiteImage('${OJ_APP.esc(img['Image ID'])}')">Remove</button>
            </div>
          </div>`).join('')}</div>` : `<div class="card empty-state"><p class="mb-0">No website images uploaded yet.</p></div>`}
      </div>

      <div id="cms-services" class="hidden">
        <div class="table-toolbar">
          <span class="text-muted" style="font-size:0.84rem;">Configure service descriptions, images, catalogue links, and Instagram reels links.</span>
          <button class="btn btn-primary btn-sm" onclick="OJ_MGMT.openServiceModal()">+ Add Service</button>
        </div>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>Service</th><th>Catalogue Link</th><th>Instagram Link</th><th>Featured</th><th>Actions</th></tr></thead>
          <tbody>${services.map(s => `<tr>
            <td><strong>${OJ_APP.esc(s['Service Name'])}</strong></td>
            <td>${s['Catalogue Link'] ? `<a href="${OJ_APP.esc(s['Catalogue Link'])}" target="_blank">Set ↗</a>` : '<span class="text-dim">Not set</span>'}</td>
            <td>${s['Instagram Link'] ? `<a href="${OJ_APP.esc(s['Instagram Link'])}" target="_blank">Set ↗</a>` : '<span class="text-dim">Not set</span>'}</td>
            <td>${String(s['Is Featured']).toUpperCase() === 'TRUE' ? '<span class="badge badge-gold">Yes</span>' : '—'}</td>
            <td><button class="btn btn-secondary btn-sm" onclick="OJ_MGMT.openServiceModal('${OJ_APP.esc(s['Service ID'])}')">Edit</button></td>
          </tr>`).join('')}</tbody>
        </table></div>
      </div>`;
  },

  switchCmsTab(btn, id) {
    btn.parentElement.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    ['cms-posts', 'cms-content', 'cms-images', 'cms-services'].forEach(pid => {
      const el = document.getElementById(pid);
      if (el) el.classList.toggle('hidden', pid !== id);
    });
  },

  _pendingPostFiles: [],

  async handlePostFilesSelected(inputEl) {
    if (!inputEl || !inputEl.files || !inputEl.files.length) return;
    const files = Array.from(inputEl.files);
    const remaining = Math.max(0, 6 - this._pendingPostFiles.length);
    const batch = files.slice(0, remaining);
    if (!batch.length) return OJ_APP.toast('Maximum 6 photos per product post.', 'info');
    // For single photo captures/selections, open the interactive Crop & Aspect Ratio editor!
    if (batch.length === 1 && window.OJ_CROP) {
      const f = batch[0];
      inputEl.value = '';
      OJ_CROP.open(f, (edited) => {
        this._pendingPostFiles.push(edited);
        this.renderPendingPostThumbs();
      });
      return;
    }
    OJ_APP.setLoading(true);
    try {
      for (const file of batch) {
        let compressed = await OJ_APP.compressImageFile(file, 1280, 0.84);
        if (window.OJ_CROP && window.OJ_CROP.stampWatermarkOnDataUrl) {
          compressed.base64 = await window.OJ_CROP.stampWatermarkOnDataUrl(compressed.base64, 'br');
        }
        this._pendingPostFiles.push(compressed);
      }
      this.renderPendingPostThumbs();
    } catch (err) {
      OJ_APP.toast('Could not process photo: ' + err.message, 'error');
    } finally {
      OJ_APP.setLoading(false);
      inputEl.value = '';
    }
  },

  deleteProductAndDrive(postId, title) {
    OJ_APP.confirm('Delete Product & Drive Media', `Permanently remove "${title}" from the catalog AND move its Google Drive folder + all images to Trash?`, async () => {
      OJ_APP.setLoading(true);
      try {
        const res = await OJ_API.call('posts.deleteWithDrive', { postId });
        if (!res.ok) return OJ_APP.toast(res.error || 'Delete failed', 'error');
        await OJ_APP.refreshWorkspace();
        await OJ_APP.loadPublicData();
        OJ_APP.toast('Product removed & Drive folder moved to Trash.', 'success');
        OJ_APP.render();
      } finally { OJ_APP.setLoading(false); }
    });
  },

  downloadBulkCsvTemplate() {
    OJ_APP.exportCSV('OJ_BulkProducts_Template.csv',
      ['Title', 'Department', 'Handle', 'MRP', 'Selling Price', 'Stock Qty', 'Unit', 'Colors', 'Sizes', 'Location', 'Tags', 'Caption', 'Image URLs'],
      [['Cotton Polo T-Shirt', 'Wear Department', 'ojhome', '999', '699', '25', 'pcs', 'Black,White', 'M,L,XL', 'Jammu & Kashmir', 'clothing,polo,wear', 'Soft breathable cotton polo', '']]
    );
  },

  async handleBulkCsv(inputEl) {
    const file = inputEl.files && inputEl.files[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter(l => l.trim());
    if (lines.length < 2) return OJ_APP.toast('CSV needs a header row plus at least 1 product row.', 'error');
    const parseLine = (line) => {
      const out = []; let cur = '', inQ = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') { if (inQ && line[i + 1] === '"') { cur += '"'; i++; } else inQ = !inQ; }
        else if (ch === ',' && !inQ) { out.push(cur.trim()); cur = ''; }
        else cur += ch;
      }
      out.push(cur.trim()); return out;
    };
    const headers = parseLine(lines[0]).map(h => h.toLowerCase());
    const idx = (name) => headers.findIndex(h => h.includes(name));
    const rows = lines.slice(1).map(l => {
      const c = parseLine(l);
      return {
        title: c[idx('title')] || '', department: c[idx('department')] || 'General',
        handle: c[idx('handle')] || 'oj', mrp: c[idx('mrp')] || 0,
        sellingPrice: c[idx('selling')] || 0, stockQty: c[idx('stock')] || '',
        unit: c[idx('unit')] || 'pcs', colors: c[idx('color')] || '', sizes: c[idx('size')] || '',
        location: c[idx('location')] || '', tags: c[idx('tag')] || '',
        caption: c[idx('caption')] || '', imageUrls: c[idx('image')] || ''
      };
    }).filter(r => r.title);
    inputEl.value = '';
    if (!rows.length) return OJ_APP.toast('No valid product rows found.', 'error');
    OJ_APP.setLoading(true);
    try {
      const res = await OJ_API.call('posts.bulkUpload', { rows });
      if (!res.ok) return OJ_APP.toast(res.error || 'Import failed', 'error');
      await OJ_APP.refreshWorkspace();
      await OJ_APP.loadPublicData();
      OJ_APP.toast(`Bulk imported ${res.createdCount} product(s)!`, 'success');
      OJ_APP.render();
    } finally { OJ_APP.setLoading(false); }
  },

  renderMessagesInbox(el) {
    const msgs = OJ_APP.state.workspace.messages || [];
    const threads = {};
    msgs.forEach(m => {
      const tid = m['Thread ID'] || 'general';
      if (!threads[tid]) threads[tid] = {
        threadId: tid, customerName: m['Customer Name'], customerUsername: m['Customer Username'],
        handle: m['Retailer Handle'],
        contextType: m['Context Type'] || (String(m['Reference ID'] || '').startsWith('OJ-BK-') ? 'Order' : 'Product'),
        referenceId: m['Reference ID'] || m['Product ID'] || '',
        contextLink: m['Context Link'] || '',
        contextSummary: m['Context Summary'] || '',
        productTitle: m['Product Title'], productId: m['Product ID'], items: []
      };
      threads[tid].items.push(m);
    });
    const list = Object.values(threads);
    el.innerHTML = `<div class="notice mb-2" style="font-size:0.8rem;"><strong>How messages are routed:</strong> Every customer message on a product or order notifies the <strong>Founder</strong> AND the <strong>assigned staff / product poster</strong>. Replying here sends an instant in-app alert back to the customer.</div>` +
      (list.length ? `<div class="flex" style="flex-direction:column;gap:0.9rem;">${list.map(t => `
      <div class="card">
        <div class="flex justify-between items-center flex-wrap gap-1 mb-1">
          <strong>${OJ_APP.esc(t.customerName || t.customerUsername)} <span class="text-muted">(@${OJ_APP.esc(t.customerUsername)})</span></strong>
          <div class="flex gap-1 items-center">
            <span class="badge ${t.contextType === 'Order' ? 'badge-emerald' : 'badge-gold'}">${OJ_APP.esc(t.contextType)}</span>
            ${t.referenceId ? `<code>${OJ_APP.esc(t.referenceId)}</code>` : ''}
            <span class="badge">@${OJ_APP.esc(t.handle)}</span>
          </div>
        </div>
        ${t.productTitle || t.contextSummary ? `<div class="notice mb-1" style="padding:0.45rem 0.7rem;font-size:0.76rem;display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
          <span><strong>${OJ_APP.esc(t.productTitle || '')}</strong>${t.contextSummary ? ' — ' + OJ_APP.esc(t.contextSummary) : ''}</span>
          ${t.contextType === 'Order' ? `<button class="btn btn-secondary btn-sm" onclick="OJ_APP.navigate('dashboard',{module:'bookings'})">Open Orders</button>` : (t.contextLink && t.contextLink.startsWith('#post/') ? `<button class="btn btn-ghost btn-sm" onclick="window.open('${location.origin}${location.pathname}${OJ_APP.esc(t.contextLink)}','_blank')">Product ↗</button>` : '')}
        </div>` : ''}
        <div style="max-height:220px;overflow-y:auto;padding:0.5rem 0;border-top:1px solid #262626;border-bottom:1px solid #262626;margin:0.5rem 0;">
          ${t.items.map(m => `<div style="margin-bottom:0.45rem;text-align:${m['Sender Role'] === 'CUSTOMER' ? 'left' : 'right'};">
            <span style="display:inline-block;padding:0.42rem 0.72rem;border-radius:10px;background:${m['Sender Role'] === 'CUSTOMER' ? '#1c1c1e' : '#16a34a'};color:#fff;font-size:0.84rem;max-width:85%;text-align:left;">${OJ_APP.esc(m['Body'])}</span>
          </div>`).join('')}
        </div>
        <form class="flex gap-1" onsubmit="event.preventDefault();OJ_MGMT.replyThread('${OJ_APP.esc(t.threadId)}','${OJ_APP.esc(t.customerUsername)}','${OJ_APP.esc(t.customerName)}','${OJ_APP.esc(t.handle)}','${OJ_APP.esc(t.productId)}','${OJ_APP.esc(t.productTitle)}','${OJ_APP.esc(t.contextType)}','${OJ_APP.esc(t.referenceId)}','${OJ_APP.esc(t.contextLink)}','${OJ_APP.esc(t.contextSummary)}',this.msg.value).then(()=>this.reset());">
          <input class="form-control" name="msg" required placeholder="Reply to customer…">
          <button class="btn btn-primary btn-sm" type="submit">Send</button>
        </form>
      </div>`).join('')}</div>`
      : `<div class="card empty-state"><div class="empty-icon">💬</div><h4>No customer messages yet</h4><p>Customer questions sent on any product or order appear right here with full ID and details.</p></div>`);
  },

  async replyThread(threadId, customerUsername, customerName, retailerHandle, productId, productTitle, contextType, referenceId, contextLink, contextSummary, body) {
    const res = await OJ_API.call('messages.send', { threadId, customerUsername, customerName, retailerHandle, productId, productTitle, contextType, referenceId, contextLink, contextSummary, body });
    if (!res.ok) return OJ_APP.toast(res.error, 'error');
    await OJ_APP.refreshWorkspace();
    OJ_APP.toast('Reply sent & customer notified!', 'success');
    OJ_APP.render();
  },

  renderPendingPostThumbs() {
    const strip = document.getElementById('post-photo-thumbs');
    if (!strip) return;
    strip.innerHTML = this._pendingPostFiles.map((f, i) => `
      <div style="position:relative;width:74px;height:74px;border-radius:8px;overflow:hidden;border:1px solid #363636;flex-shrink:0;">
        <img src="${f.base64}" style="width:100%;height:100%;object-fit:cover;">
        <button type="button" onclick="OJ_MGMT._pendingPostFiles.splice(${i},1);OJ_MGMT.renderPendingPostThumbs();"
          style="position:absolute;top:2px;right:2px;width:20px;height:20px;border-radius:999px;background:rgba(0,0,0,0.82);color:#fff;border:none;cursor:pointer;font-size:0.75rem;line-height:1;">×</button>
      </div>`).join('');
  },

  recalcPostDiscount() {
    const f = document.getElementById('post-studio-form');
    const out = document.getElementById('post-disc-badge');
    if (!f || !out) return;
    const mrp = Number(f.mrp.value) || 0;
    const sell = Number(f.sellingPrice.value) || 0;
    if (mrp > sell && sell > 0) {
      const pct = Math.round(((mrp - sell) / mrp) * 100);
      out.textContent = `${pct}% OFF`;
      out.className = 'badge badge-emerald';
    } else {
      out.textContent = '0% OFF';
      out.className = 'badge';
    }
  },

  openPostStudioModal(postId) {
    this._pendingPostFiles = [];
    const ws = OJ_APP.state.workspace;
    const p = postId ? (ws.posts || []).find(x => x['Post ID'] === postId) : {};
    const svcs = ws.services || [];
    const depts = ws.departments || [];
    const userDept = (ws.user && ws.user.department) || '';
    let existingUrls = [];
    try { existingUrls = JSON.parse(p['Images JSON'] || '[]'); } catch (e) {}
    let existingAttrs = [];
    try { existingAttrs = JSON.parse(p['Attributes JSON'] || '[]'); } catch (e) {}
    const attrText = Array.isArray(existingAttrs) ? existingAttrs.map(a => `${a.key}: ${a.value}`).join('\n') : '';

    OJ_APP.openModal(postId ? 'Edit Product / Post' : 'Post Product (Phone Camera / Gallery)', `
      <form id="post-studio-form">
        <div class="notice mb-2" style="font-size:0.78rem;">
          Photos auto-compress for fast mobile upload and auto-save inside Drive:<br>
          <code>Product Media/&lt;Department&gt;/&lt;Category&gt;/&lt;Date_Product&gt;/01_product.jpg</code>
        </div>

        <div class="flex flex-wrap gap-1 mb-2">
          <label class="btn btn-primary btn-sm" style="cursor:pointer;">
            📷 Capture Photo
            <input type="file" accept="image/*" capture="environment" style="display:none;" onchange="OJ_MGMT.handlePostFilesSelected(this)">
          </label>
          <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
            🖼️ Pick from Gallery
            <input type="file" accept="image/*" multiple style="display:none;" onchange="OJ_MGMT.handlePostFilesSelected(this)">
          </label>
          <span class="text-dim" style="font-size:0.74rem;align-self:center;">Up to 6 photos (carousel)</span>
        </div>
        <div id="post-photo-thumbs" class="flex flex-wrap gap-1 mb-2"></div>

        <div class="form-grid">
          <div class="form-group"><label class="form-label">Department (Drive Folder) *</label>
            <select class="form-control" name="department">
              <option value="General">General</option>
              ${depts.map(d => `<option ${(p['Department'] || userDept) === d['Department Name'] ? 'selected' : ''}>${OJ_APP.esc(d['Department Name'])}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label class="form-label">Profile / Category *</label>
            <select class="form-control" name="handle">
              <option value="oj" ${p['Handle'] === 'oj' ? 'selected' : ''}>@oj — General</option>
              ${svcs.map(s => {
                const h = String(s['Handle'] || s['Service Name'].toLowerCase().replace(/[^a-z0-9]+/g, '')).toLowerCase();
                return `<option value="${OJ_APP.esc(h)}" ${p['Handle'] === h ? 'selected' : ''}>@${OJ_APP.esc(h)} — ${OJ_APP.esc(s['Service Name'])}</option>`;
              }).join('')}
            </select>
          </div>
          <div class="form-group full"><label class="form-label">Product / Service Title *</label><input class="form-control" name="title" value="${OJ_APP.esc(p['Title'] || '')}" required placeholder="e.g., Cotton Polo T-Shirt / Custom Flex Banner"></div>
          <div class="form-group"><label class="form-label">MRP / Regular Price (₹)</label><input class="form-control" type="number" step="0.01" min="0" name="mrp" value="${OJ_APP.esc(p['MRP'] || '')}" placeholder="e.g., 999" oninput="OJ_MGMT.recalcPostDiscount()"></div>
          <div class="form-group"><label class="form-label">Selling Price (₹) <span id="post-disc-badge" class="badge" style="margin-left:4px;">0% OFF</span></label><input class="form-control" type="number" step="0.01" min="0" name="sellingPrice" value="${OJ_APP.esc(p['Selling Price'] || '')}" placeholder="e.g., 699" oninput="OJ_MGMT.recalcPostDiscount()"></div>
          <div class="form-group"><label class="form-label">Stock Quantity</label><input class="form-control" type="number" min="0" name="stockQty" value="${OJ_APP.esc(p['Stock Qty'] !== undefined ? p['Stock Qty'] : '')}" placeholder="Leave blank for unlimited"></div>
          <div class="form-group"><label class="form-label">Unit</label><select class="form-control" name="unit">${['pcs', 'kg', 'g', 'litre', 'pair', 'set', 'sqft', 'plate', 'box', 'hour', 'day'].map(u => `<option ${(p['Unit'] || 'pcs') === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Colors (comma-separated)</label><input class="form-control" name="colors" value="${OJ_APP.esc(p['Colors'] || '')}" placeholder="Black, White, Blue"></div>
          <div class="form-group"><label class="form-label">Sizes / Variants (comma-separated)</label><input class="form-control" name="sizes" value="${OJ_APP.esc(p['Sizes'] || '')}" placeholder="S, M, L, XL"></div>
          <div class="form-group"><label class="form-label">Location (city / region)</label><input class="form-control" name="location" value="${OJ_APP.esc(p['Location'] || '')}" placeholder="e.g., Jammu & Kashmir, Srinagar, Global"></div>
          <div class="form-group"><label class="form-label">Search Tags (comma-separated)</label><input class="form-control" name="tags" value="${OJ_APP.esc(p['Tags'] || '')}" placeholder="shirt, clothing, wear, offer"></div>
          <div class="form-group full"><label class="form-label">Description / Caption</label><textarea class="form-control" name="caption" placeholder="Short product details, features, delivery info…">${OJ_APP.esc(p['Caption'] || '')}</textarea></div>
          <div class="form-group full"><label class="form-label">Extra Attributes (one per line, <code>Name: Value</code>)</label><textarea class="form-control" name="attributes" placeholder="Material: Cotton&#10;Brand: OJ Wear&#10;Warranty: 6 Months">${OJ_APP.esc(attrText)}</textarea></div>
          <div class="form-group"><label class="form-label">WhatsApp / Call Number</label><input class="form-control" name="whatsappNumber" value="${OJ_APP.esc(p['WhatsApp Number'] || '')}" placeholder="Defaults to 6005753920"></div>
          <div class="form-group"><label class="form-label">Catalogue PDF Link (optional)</label><input class="form-control" name="catalogueLink" value="${OJ_APP.esc(p['Catalogue Link'] || '')}"></div>
          <div class="form-group"><label class="form-label">Instagram Reels Link (optional)</label><input class="form-control" name="instagramLink" value="${OJ_APP.esc(p['Instagram Link'] || '')}"></div>
          <div class="form-group"><label class="form-label">Status</label><select class="form-control" name="status"><option ${p['Status'] !== 'Draft' ? 'selected' : ''}>Published</option><option ${p['Status'] === 'Draft' ? 'selected' : ''}>Draft</option></select></div>
          <div class="form-group full"><label class="checkbox-label"><input type="checkbox" name="inquiryOnly" ${String(p['Inquiry Only']).toUpperCase() === 'TRUE' ? 'checked' : ''}> Price on Request / Inquiry Only (hides numeric price)</label></div>
          <div class="form-group full"><label class="form-label">OR Image URLs (one per line, Drive links auto-convert)</label><textarea class="form-control" name="imageUrls" placeholder="https://drive.google.com/...">${OJ_APP.esc(existingUrls.join('\n'))}</textarea></div>
        </div>
      </form>`, [
      { label: 'Cancel', className: 'btn-ghost', onClick: () => OJ_APP.closeModal() },
      { label: 'Publish Live', className: 'btn-primary', onClick: async () => {
        const f = document.getElementById('post-studio-form');
        if (!f.reportValidity()) return;
        const urls = f.imageUrls.value.split('\n').map(u => OJ_APP.normalizeImgUrl(u.trim())).filter(Boolean);
        const selOpt = f.handle.options[f.handle.selectedIndex];
        const profileName = selOpt ? (selOpt.text.split('—')[1] || selOpt.text).trim() : f.handle.value;
        const attrs = (f.attributes ? f.attributes.value : '').split('\n').map(line => {
          const i = line.indexOf(':');
          if (i === -1) return null;
          return { key: line.slice(0, i).trim(), value: line.slice(i + 1).trim() };
        }).filter(a => a && a.key && a.value);
        OJ_APP.setLoading(true);
        try {
          const res = await OJ_API.call('posts.save', {
            postId: postId || '', department: f.department.value, category: profileName,
            handle: f.handle.value, profileName,
            title: f.title.value, caption: f.caption.value, tags: f.tags.value,
            location: f.location.value,
            mrp: f.mrp.value ? Number(f.mrp.value) : 0,
            sellingPrice: f.sellingPrice.value ? Number(f.sellingPrice.value) : 0,
            stockQty: f.stockQty.value, unit: f.unit.value,
            colors: f.colors.value, sizes: f.sizes.value,
            attributes: attrs, inquiryOnly: f.inquiryOnly.checked,
            catalogueLink: f.catalogueLink.value, instagramLink: f.instagramLink.value,
            whatsappNumber: f.whatsappNumber.value, callNumber: f.whatsappNumber.value,
            status: f.status.value, imageUrls: urls, files: this._pendingPostFiles
          });
          if (!res.ok) return OJ_APP.toast(res.error, 'error');
          this._pendingPostFiles = [];
          await OJ_APP.refreshWorkspace();
          await OJ_APP.loadPublicData();
          const fullUrl = `${location.origin}${location.pathname}${res.sharePath}`;
          OJ_APP.openModal('Published Live!', `
            <div class="notice notice-emerald">
              <strong>Live on @${OJ_APP.esc(res.post['Handle'])}</strong><br>
              Drive folder: <code>${OJ_APP.esc(res.driveFolderPath || '')}</code>
            </div>
            <p class="text-muted" style="font-size:0.84rem;">Share this direct product link with customers:</p>
            <input class="form-control mb-2" readonly value="${OJ_APP.esc(fullUrl)}" onclick="this.select()">
            <div class="flex flex-wrap gap-1">
              <button class="btn btn-primary btn-sm" onclick="navigator.clipboard.writeText('${OJ_APP.esc(fullUrl)}');OJ_APP.toast('Link copied!','success')">Copy Link</button>
              <a class="btn btn-emerald btn-sm" href="https://wa.me/?text=${encodeURIComponent(res.post['Title'] + ' — ' + fullUrl)}" target="_blank" rel="noopener">Share on WhatsApp</a>
              ${res.driveFolderUrl ? `<a class="btn btn-secondary btn-sm" href="${OJ_APP.esc(res.driveFolderUrl)}" target="_blank" rel="noopener">Open Drive Folder ↗</a>` : ''}
            </div>`, [{ label: 'Done', className: 'btn-ghost', onClick: () => { OJ_APP.closeModal(); OJ_APP.render(); } }], 'modal-sm');
        } finally { OJ_APP.setLoading(false); }
      }}
    ], 'modal-lg');
    setTimeout(() => this.recalcPostDiscount(), 40);
  },

  async saveWebsiteContent() {
    const f = document.getElementById('cms-content-form');
    const updates = {};
    new FormData(f).forEach((v, k) => { updates[k] = String(v); });
    const res = await OJ_API.call('website.saveContent', { updates });
    if (!res.ok) return OJ_APP.toast(res.error, 'error');
    await OJ_APP.refreshWorkspace();
    await OJ_APP.loadPublicData();
    OJ_APP.toast('Website content updated!', 'success');
  },

  async uploadWebsiteImage() {
    const f = document.getElementById('cms-img-form');
    if (!f.reportValidity()) return;
    let base64 = '', fileName = '', mimeType = '';
    if (f.file.files && f.file.files[0]) {
      base64 = await OJ_APP.readFileAsBase64(f.file.files[0]);
      fileName = f.file.files[0].name;
      mimeType = f.file.files[0].type;
    } else if (!f.imageUrl.value.trim()) {
      return OJ_APP.toast('Choose an image file or provide an Image URL.', 'error');
    }
    const res = await OJ_API.call('website.uploadImage', {
      category: f.category.value, title: f.title.value, altText: f.altText.value,
      sortOrder: Number(f.sortOrder.value) || 1, imageUrl: OJ_APP.normalizeImgUrl(f.imageUrl.value.trim()),
      tags: f.tags ? f.tags.value.trim() : '',
      location: f.location ? f.location.value.trim() : '',
      base64, fileName, mimeType
    });
    if (!res.ok) return OJ_APP.toast(res.error, 'error');
    await OJ_APP.refreshWorkspace();
    await OJ_APP.loadPublicData();
    OJ_APP.toast('Image added!', 'success');
    OJ_APP.render();
  },

  async syncImagesFromDrive() {
    OJ_APP.setLoading(true);
    try {
      const res = await OJ_API.call('website.syncFromDrive', {});
      if (!res.ok) return OJ_APP.toast(res.error || 'Drive sync failed.', 'error');
      await OJ_APP.refreshWorkspace();
      await OJ_APP.loadPublicData();
      const allocInfo = res.allocatedCount ? ` | Auto-allocated: ${res.allocatedCount}` : '';
      OJ_APP.toast(`Synced ${res.addedCount || 0} new image(s)${allocInfo} (${res.skippedCount || 0} already linked).`, 'success');
      OJ_APP.render();
    } catch (e) {
      OJ_APP.toast(e.message, 'error');
    } finally {
      OJ_APP.setLoading(false);
    }
  },

  deleteWebsiteImage(imageId) {
    OJ_APP.confirm('Remove Image', 'Hide this image from the public website?', async () => {
      await OJ_API.call('website.deleteImage', { imageId });
      await OJ_APP.refreshWorkspace();
      await OJ_APP.loadPublicData();
      OJ_APP.toast('Image removed.', 'success');
      OJ_APP.render();
    });
  },

  openServiceModal(svcId) {
    const ws = OJ_APP.state.workspace;
    const s = svcId ? (ws.services || []).find(x => x['Service ID'] === svcId) : {};
    const depts = ws.departments || [];
    OJ_APP.openModal(svcId ? 'Edit Service' : 'Add Service', `
      <form id="svc-form">
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Service Name *</label><input class="form-control" name="name" value="${OJ_APP.esc(s['Service Name'] || '')}" required></div>
          <div class="form-group"><label class="form-label">Department</label><select class="form-control" name="departmentId">${depts.map(d => `<option value="${OJ_APP.esc(d['Department ID'])}" ${s['Department ID'] === d['Department ID'] ? 'selected' : ''}>${OJ_APP.esc(d['Department Name'])}</option>`).join('')}</select></div>
          <div class="form-group full"><label class="form-label">Description</label><textarea class="form-control" name="description">${OJ_APP.esc(s['Description'] || '')}</textarea></div>
          <div class="form-group full"><label class="form-label">Service Image URL</label><input class="form-control" name="imageUrl" value="${OJ_APP.esc(s['Image URL'] || '')}"></div>
          <div class="form-group"><label class="form-label">Catalogue Link</label><input class="form-control" name="catalogueLink" value="${OJ_APP.esc(s['Catalogue Link'] || '')}" placeholder="https://drive.google.com/..."></div>
          <div class="form-group"><label class="form-label">Instagram Reels Link</label><input class="form-control" name="instagramLink" value="${OJ_APP.esc(s['Instagram Link'] || '')}" placeholder="https://instagram.com/..."></div>
          <div class="form-group full"><label class="form-label">Prefilled WhatsApp Message</label><input class="form-control" name="whatsappMessage" value="${OJ_APP.esc(s['WhatsApp Message'] || '')}"></div>
          <div class="form-group full"><label class="form-label">Search Tags (comma-separated, e.g., print, flex, poster, tiffin)</label><input class="form-control" name="tags" value="${OJ_APP.esc(s['Tags'] || '')}" placeholder="print, banner, design"></div>
          <div class="form-group full"><label class="form-label">Location (city / district / state, e.g., Jammu & Kashmir, Global)</label><input class="form-control" name="location" value="${OJ_APP.esc(s['Location'] || '')}" placeholder="Leave blank for All Locations"></div>
        </div>
      </form>`, [
      { label: 'Cancel', className: 'btn-secondary', onClick: () => OJ_APP.closeModal() },
      { label: 'Save Service', className: 'btn-primary', onClick: async () => {
        const f = document.getElementById('svc-form');
        if (!f.reportValidity()) return;
        const res = await OJ_API.call('services.save', {
          id: svcId || '', name: f.name.value, departmentId: f.departmentId.value,
          subdepartmentId: s['Subdepartment ID'] || '', description: f.description.value,
          imageUrl: f.imageUrl.value, catalogueLink: f.catalogueLink.value,
          instagramLink: f.instagramLink.value, whatsappMessage: f.whatsappMessage.value,
          tags: f.tags ? f.tags.value.trim() : '',
          location: f.location ? f.location.value.trim() : '',
          isFeatured: String(s['Is Featured']).toUpperCase() === 'TRUE'
        });
        if (!res.ok) return OJ_APP.toast(res.error, 'error');
        OJ_APP.closeModal();
        await OJ_APP.refreshWorkspace();
        await OJ_APP.loadPublicData();
        OJ_APP.toast('Service saved.', 'success');
        OJ_APP.render();
      }}
    ]);
  },

  // ------------------------------------------------------------------
  // GOOGLE DRIVE MANAGEMENT
  // ------------------------------------------------------------------
  renderDrive(el) {
    const drive = OJ_APP.state.workspace.drive || { rootFolderName: 'OJ MANAGEMENT SYSTEM', folders: [] };
    el.innerHTML = `
      <div class="table-toolbar">
        <div>
          <strong>Root Folder:</strong> <code>${OJ_APP.esc(drive.rootFolderName)}/</code>
          ${drive.rootFolderUrl ? ` <a href="${OJ_APP.esc(drive.rootFolderUrl)}" target="_blank" rel="noopener">Open in Drive ↗</a>` : ''}
        </div>
        <div class="flex gap-1">
          <button class="btn btn-secondary btn-sm" onclick="OJ_APP.setLoading(true);OJ_API.call('drive.overview',{}).then(r=>{OJ_APP.setLoading(false);if(r.ok){OJ_APP.state.workspace.drive=r.drive;OJ_APP.render();OJ_APP.toast('Live Drive folder counts loaded.','success');}else{OJ_APP.toast(r.error,'error');}})">↻ Load Live Counts</button>
          <button class="btn btn-secondary btn-sm" onclick="OJ_API.call('system.init',{}).then(r=>{OJ_APP.toast(r.ok?'Drive folders & Sheets verified!':r.error,r.ok?'success':'error');OJ_APP.refreshWorkspace().then(()=>OJ_APP.render());})">Verify / Init Folders</button>
          <button class="btn btn-primary btn-sm" onclick="OJ_MGMT.runBackup()">Create Backup Snapshot</button>
        </div>
      </div>
      <div class="table-wrap"><table class="data-table">
        <thead><tr><th>Folder Path</th><th>Status</th><th>Files</th><th>Link</th></tr></thead>
        <tbody>${(drive.folders || []).map(f => `<tr>
          <td><code>${OJ_APP.esc(f.path)}/</code></td>
          <td><span class="badge ${f.exists ? 'badge-emerald' : 'badge-amber'}">${f.exists ? 'Ready' : 'Pending'}</span></td>
          <td>${f.fileCount || 0}</td>
          <td>${f.url ? `<a href="${OJ_APP.esc(f.url)}" target="_blank" rel="noopener">Open ↗</a>` : '—'}</td>
        </tr>`).join('')}</tbody>
      </table></div>`;
  },

  async runBackup() {
    const res = await OJ_API.call('drive.backup', {});
    if (!res.ok) return OJ_APP.toast(res.error, 'error');
    if (res.localData) {
      const blob = new Blob([JSON.stringify(res.localData, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = res.fileName;
      a.click();
      OJ_APP.toast('Downloaded local backup JSON.', 'success');
    } else {
      OJ_APP.toast('Backup saved in Drive Backup/: ' + res.fileName, 'success');
    }
  },

  // ------------------------------------------------------------------
  // SETTINGS & CUSTOM MODULE BUILDER
  // ------------------------------------------------------------------
  renderSettings(el) {
    const ws = OJ_APP.state.workspace;
    const settings = ws.settings || [];
    const curGasUrl = OJ_API.getGasUrl();

    el.innerHTML = `
      <div class="card mb-2">
        <h3 class="mt-0">Google Apps Script Backend Connection</h3>
        <p class="text-muted" style="font-size:0.84rem;">Current Mode: <span class="badge badge-gold">${OJ_API.getMode()}</span>. Paste your deployed Google Apps Script Web App <code>/exec</code> URL to switch from Local Preview to live Google Sheets & Drive.</p>
        <div class="flex gap-1 flex-wrap">
          <input class="form-control" style="flex:1;min-width:260px;" id="gas-url-input" value="${OJ_APP.esc(curGasUrl)}" placeholder="https://script.google.com/macros/s/.../exec">
          <button class="btn btn-primary" onclick="OJ_API.setGasUrl(document.getElementById('gas-url-input').value);OJ_APP.toast('Backend URL saved. Reloading…','success');setTimeout(()=>location.reload(),700);">Connect URL</button>
          <button class="btn btn-ghost" onclick="OJ_API.setGasUrl('');OJ_APP.toast('Switched to Local Preview Mode.','info');setTimeout(()=>location.reload(),700);">Use Local Preview</button>
        </div>
      </div>

      <div class="card mb-2">
        <h3 class="mt-0">Payment Details (UPI & Bank Transfer), Invoice & System Settings</h3>
        <p class="text-muted" style="font-size:0.82rem;margin-top:-0.35rem;">Fill in your <strong>UPI ID</strong> and/or <strong>Bank Account</strong> fields below — buyers selecting UPI or Bank Transfer at checkout will see them automatically and can upload their payment screenshot (stored privately in Google Drive <code>Payment Proofs/</code>).</p>
        <form id="sys-settings-form">
          <div class="form-grid">
            ${settings.slice().sort((a, b) => (a['Category'] === 'Payment' ? -1 : 0) - (b['Category'] === 'Payment' ? -1 : 0)).map(s => `<div class="form-group">
              <label class="form-label">${OJ_APP.esc(s['Label'])} <span class="text-dim">(${OJ_APP.esc(s['Category'])})</span></label>
              <input class="form-control" name="${OJ_APP.esc(s['Setting Key'])}" value="${OJ_APP.esc(s['Value'])}">
            </div>`).join('')}
          </div>
          <button type="button" class="btn btn-primary mt-1" onclick="OJ_MGMT.saveSettings()">Save Settings</button>
        </form>
      </div>

      <div class="card">
        <h3 class="mt-0">Add Custom Dashboard Module (No Code Needed)</h3>
        <p class="text-muted" style="font-size:0.84rem;">Founder can add new sidebar options pointing to Google Forms, Sheets, Drive folders, or internal views.</p>
        <form id="custom-mod-form">
          <div class="form-grid form-grid-3">
            <div class="form-group"><label class="form-label">Label *</label><input class="form-control" name="label" required placeholder="e.g., Daily Sales Form"></div>
            <div class="form-group"><label class="form-label">Sidebar Group</label><input class="form-control" name="group" value="Custom"></div>
            <div class="form-group"><label class="form-label">Icon (emoji)</label><input class="form-control" name="icon" value="📌"></div>
            <div class="form-group full"><label class="form-label">Target URL (Google Form / Sheet / Drive link) *</label><input class="form-control" name="targetUrl" required placeholder="https://docs.google.com/..."></div>
            <div class="form-group full"><label class="form-label">Description</label><input class="form-control" name="description"></div>
          </div>
          <button type="button" class="btn btn-emerald" onclick="OJ_MGMT.addCustomModule()">+ Add Dashboard Option</button>
        </form>
      </div>`;
  },

  async saveSettings() {
    const f = document.getElementById('sys-settings-form');
    const updates = {};
    new FormData(f).forEach((v, k) => { updates[k] = String(v); });
    const res = await OJ_API.call('settings.save', { updates });
    if (!res.ok) return OJ_APP.toast(res.error, 'error');
    await OJ_APP.refreshWorkspace();
    OJ_APP.toast('System settings saved!', 'success');
  },

  async addCustomModule() {
    const f = document.getElementById('custom-mod-form');
    if (!f.reportValidity()) return;
    const res = await OJ_API.call('modules.save', {
      label: f.label.value, group: f.group.value, icon: f.icon.value,
      routeType: 'link', targetUrl: f.targetUrl.value, description: f.description.value
    });
    if (!res.ok) return OJ_APP.toast(res.error, 'error');
    await OJ_APP.refreshWorkspace();
    OJ_APP.toast('Custom dashboard module added!', 'success');
    OJ_APP.render();
  },

  // ------------------------------------------------------------------
  // AUDIT LOGS
  // ------------------------------------------------------------------
  renderAuditLogs(el) {
    const logs = OJ_APP.state.workspace.auditLogs || [];
    el.innerHTML = `
      <div class="table-toolbar">
        <input class="form-control" style="width:260px;" placeholder="Search logs…" oninput="OJ_CORE.filterRows('audit-tbl', this.value)">
        <span class="badge">${logs.length} entries</span>
      </div>
      <div class="table-wrap"><table class="data-table" id="audit-tbl">
        <thead><tr><th>Timestamp</th><th>User</th><th>Role</th><th>Action</th><th>Module</th><th>Record ID</th><th>Summary</th></tr></thead>
        <tbody>${logs.length ? logs.map(a => `<tr>
          <td style="white-space:nowrap;" class="text-muted">${OJ_APP.esc(String(a['Timestamp'] || '').slice(0, 19).replace('T', ' '))}</td>
          <td><strong>${OJ_APP.esc(a['Username'])}</strong></td>
          <td><span class="badge">${OJ_APP.esc(a['Role Code'])}</span></td>
          <td><span class="badge badge-gold">${OJ_APP.esc(a['Action'])}</span></td>
          <td>${OJ_APP.esc(a['Module'])}</td>
          <td><code>${OJ_APP.esc(a['Record ID'] || '—')}</code></td>
          <td>${OJ_APP.esc(a['Summary'])}</td>
        </tr>`).join('') : `<tr><td colspan="7" class="text-center text-muted" style="padding:2rem;">No audit logs yet.</td></tr>`}</tbody>
      </table></div>`;
  }
};
