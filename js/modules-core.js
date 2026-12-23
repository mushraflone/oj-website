/**
 * OJ — Orb Nexus JobNst
 * Core Dashboard Modules: Overview, Departments, Subdepartments, Employees, Access/RBAC, Employee Records
 */
window.OJ_CORE = {
  renderOverview(el) {
    const ws = OJ_APP.state.workspace;
    const ov = ws.overview || { metrics: {}, monthlyActivity: [], expenseByDepartment: {}, recentActivities: [] };
    const m = ov.metrics || {};
    const depts = ws.departments || [];

    el.innerHTML = `
      <div class="table-toolbar">
        <div class="flex flex-wrap gap-1 items-center">
          <input type="month" class="form-control" style="width:auto;" id="ov-month" aria-label="Filter by month">
          <select class="form-control" style="width:auto;" id="ov-dept" aria-label="Filter by department">
            <option value="">All Departments</option>
            ${depts.map(d => `<option value="${OJ_APP.esc(d['Department Name'])}">${OJ_APP.esc(d['Department Name'])}</option>`).join('')}
          </select>
          <button class="btn btn-secondary btn-sm" onclick="OJ_CORE.applyOverviewFilter()">Apply Filter</button>
          <button class="btn btn-ghost btn-sm" onclick="document.getElementById('ov-month').value='';document.getElementById('ov-dept').value='';OJ_CORE.applyOverviewFilter()">Reset</button>
        </div>
        <span class="text-muted" style="font-size:0.78rem;">Showing actual saved records only</span>
      </div>

      <div class="grid grid-4 mb-3" id="ov-stats">
        <div class="stat-card"><div class="stat-label">Total Employees</div><div class="stat-value text-gold">${m.totalEmployees || 0}</div><div class="stat-sub">${m.activeEmployees || 0} active</div></div>
        <div class="stat-card"><div class="stat-label">Departments / Subdepts</div><div class="stat-value text-emerald">${m.totalDepartments || 0} <span style="font-size:1rem;color:var(--text-muted);">/ ${m.totalSubdepartments || 0}</span></div><div class="stat-sub">Configured structure</div></div>
        <div class="stat-card"><div class="stat-label">Asset Purchase Total</div><div class="stat-value">${OJ_APP.money(m.assetTotal || 0)}</div><div class="stat-sub">${m.assetCount || 0} recorded assets</div></div>
        <div class="stat-card"><div class="stat-label">Recorded Expenses</div><div class="stat-value text-rose">${OJ_APP.money(m.expenseTotal || 0)}</div><div class="stat-sub">${m.expenseCount || 0} entries</div></div>
        <div class="stat-card"><div class="stat-label">Invoices Issued</div><div class="stat-value text-gold">${m.invoiceCount || 0}</div><div class="stat-sub">${OJ_APP.money(m.invoiceTotal || 0)} total billed</div></div>
        <div class="stat-card"><div class="stat-label">Meetings Registered</div><div class="stat-value">${m.meetingCount || 0}</div><div class="stat-sub">Official register</div></div>
        <div class="stat-card"><div class="stat-label">Pending Coord. Tasks</div><div class="stat-value">${m.pendingTasks || 0}</div><div class="stat-sub">Interdepartmental open items</div></div>
        <div class="stat-card"><div class="stat-label">Pending Bookings</div><div class="stat-value text-emerald">${m.pendingBookings || 0}</div><div class="stat-sub">${m.bookingCount || 0} total orders</div></div>
        <div class="stat-card"><div class="stat-label">Recent Activity</div><div class="stat-value">${(ov.recentActivities || []).length}</div><div class="stat-sub">Latest audit entries</div></div>
      </div>

      <div class="grid grid-2 mb-3">
        <div class="card">
          <h3 class="mt-0 mb-2">Monthly Activity (Invoices / Expenses / Assets)</h3>
          <div class="chart-box" id="ov-chart-monthly"></div>
        </div>
        <div class="card">
          <h3 class="mt-0 mb-2">Expenses by Department</h3>
          <div class="chart-box" id="ov-chart-dept"></div>
        </div>
      </div>

      <div class="card">
        <h3 class="mt-0 mb-2">Recent System Activity</h3>
        ${(ov.recentActivities || []).length ? `<div class="table-wrap"><table class="data-table">
          <thead><tr><th>Timestamp</th><th>User</th><th>Action</th><th>Module</th><th>Summary</th></tr></thead>
          <tbody>${ov.recentActivities.map(a => `<tr>
            <td class="text-muted" style="white-space:nowrap;">${OJ_APP.esc(String(a['Timestamp'] || '').slice(0, 19).replace('T', ' '))}</td>
            <td><strong>${OJ_APP.esc(a['Username'])}</strong> <span class="badge">${OJ_APP.esc(a['Role Code'])}</span></td>
            <td><span class="badge badge-gold">${OJ_APP.esc(a['Action'])}</span></td>
            <td>${OJ_APP.esc(a['Module'])}</td>
            <td>${OJ_APP.esc(a['Summary'])}</td>
          </tr>`).join('')}</tbody>
        </table></div>` : `<div class="empty-state"><p class="mb-0">No activity recorded yet.</p></div>`}
      </div>`;

    this.drawOverviewCharts(ov);
  },

  drawOverviewCharts(ov) {
    const monthly = ov.monthlyActivity || [];
    OJ_CHARTS.renderBarChart(
      document.getElementById('ov-chart-monthly'),
      monthly.map(x => x.month),
      [
        { name: 'Invoices', color: '#f5f5f5', values: monthly.map(x => x.invoices) },
        { name: 'Expenses', color: '#f43f5e', values: monthly.map(x => x.expenses) },
        { name: 'Assets', color: '#22c55e', values: monthly.map(x => x.assets) }
      ]
    );
    const deptItems = Object.entries(ov.expenseByDepartment || {}).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
    OJ_CHARTS.renderHorizontalBars(document.getElementById('ov-chart-dept'), deptItems, '#f43f5e');
  },

  async applyOverviewFilter() {
    const filters = {
      month: document.getElementById('ov-month')?.value || '',
      department: document.getElementById('ov-dept')?.value || ''
    };
    OJ_APP.setLoading(true);
    try {
      const res = await OJ_API.call('dashboard.overview', { filters });
      if (res.ok) {
        OJ_APP.state.workspace.overview = res;
        this.renderOverview(document.getElementById('oj-module-container'));
        document.getElementById('ov-month').value = filters.month;
        document.getElementById('ov-dept').value = filters.department;
      }
    } finally { OJ_APP.setLoading(false); }
  },

  // ------------------------------------------------------------------
  // DEPARTMENTS
  // ------------------------------------------------------------------
  renderDepartments(el) {
    const depts = OJ_APP.state.workspace.departments || [];
    const canAdd = OJ_APP.can('departments', 'add');
    const canEdit = OJ_APP.can('departments', 'edit');
    el.innerHTML = `
      <div class="table-toolbar">
        <div class="flex gap-1 items-center">
          <input class="form-control" style="width:240px;" placeholder="Search departments…" oninput="OJ_CORE.filterRows('dept-tbl', this.value)">
          <span class="badge badge-gold">${depts.length} departments</span>
        </div>
        ${canAdd ? `<button class="btn btn-primary btn-sm" onclick="OJ_CORE.openDepartmentModal()">+ Add Department</button>` : ''}
      </div>
      <div class="table-wrap">
        <table class="data-table" id="dept-tbl">
          <thead><tr><th>ID</th><th>Department Name</th><th>Group</th><th>Status</th><th>Description</th><th>Actions</th></tr></thead>
          <tbody>${depts.map(d => `<tr>
            <td><code>${OJ_APP.esc(d['Department ID'])}</code></td>
            <td><strong>${OJ_APP.esc(d['Department Name'])}</strong></td>
            <td><span class="badge">${OJ_APP.esc(d['Group'])}</span></td>
            <td><span class="badge ${d['Status'] === 'Active' ? 'badge-emerald' : 'badge-rose'}">${OJ_APP.esc(d['Status'] || 'Active')}</span></td>
            <td class="text-muted" style="max-width:340px;">${OJ_APP.esc((d['Description'] || '').slice(0, 110))}${(d['Description'] || '').length > 110 ? '…' : ''}</td>
            <td>${canEdit ? `<button class="btn btn-secondary btn-sm" onclick="OJ_CORE.openDepartmentModal('${OJ_APP.esc(d['Department ID'])}')">Edit</button>` : '—'}</td>
          </tr>`).join('')}</tbody>
        </table>
      </div>`;
  },

  openDepartmentModal(deptId) {
    const d = deptId ? (OJ_APP.state.workspace.departments || []).find(x => x['Department ID'] === deptId) : {};
    const emps = OJ_APP.state.workspace.employees || [];
    OJ_APP.openModal(deptId ? 'Edit Department' : 'Add Department', `
      <form id="dept-form">
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Department Name *</label><input class="form-control" name="name" value="${OJ_APP.esc(d['Department Name'] || '')}" required></div>
          <div class="form-group"><label class="form-label">Group</label>
            <select class="form-control" name="group">
              ${['Central Administrative', 'Business Operations', 'Other Departments'].map(g => `<option ${d['Group'] === g ? 'selected' : ''}>${g}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label class="form-label">Assign HOD</label>
            <select class="form-control" name="hodEmployeeId"><option value="">— Unassigned —</option>
              ${emps.map(e => `<option value="${OJ_APP.esc(e['Employee ID'])}" ${d['HOD Employee ID'] === e['Employee ID'] ? 'selected' : ''}>${OJ_APP.esc(e['Employee Name'])} (${OJ_APP.esc(e['Employee ID'])})</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label class="form-label">Status</label>
            <select class="form-control" name="status"><option ${d['Status'] !== 'Inactive' ? 'selected' : ''}>Active</option><option ${d['Status'] === 'Inactive' ? 'selected' : ''}>Inactive</option></select>
          </div>
          <div class="form-group full"><label class="form-label">Description</label><textarea class="form-control" name="description">${OJ_APP.esc(d['Description'] || '')}</textarea></div>
          <div class="form-group full"><label class="form-label">HOD Responsibilities (one per line)</label><textarea class="form-control" name="hodResponsibilities">${OJ_APP.esc(d['HOD Responsibilities'] || '')}</textarea></div>
          <div class="form-group full"><label class="form-label">Image URL (from Google Drive)</label><input class="form-control" name="imageUrl" value="${OJ_APP.esc(d['Image URL'] || '')}" placeholder="https://drive.google.com/..."></div>
        </div>
      </form>`, [
      { label: 'Cancel', className: 'btn-secondary', onClick: () => OJ_APP.closeModal() },
      { label: 'Save Department', className: 'btn-primary', onClick: async () => {
        const f = document.getElementById('dept-form');
        if (!f.reportValidity()) return;
        const res = await OJ_API.call('departments.save', {
          id: deptId || '', name: f.name.value, group: f.group.value,
          hodEmployeeId: f.hodEmployeeId.value, status: f.status.value,
          description: f.description.value, hodResponsibilities: f.hodResponsibilities.value,
          imageUrl: f.imageUrl.value
        });
        if (!res.ok) return OJ_APP.toast(res.error, 'error');
        OJ_APP.closeModal();
        await OJ_APP.refreshWorkspace();
        await OJ_APP.loadPublicData();
        OJ_APP.toast('Department saved.', 'success');
        OJ_APP.render();
      }}
    ]);
  },

  // ------------------------------------------------------------------
  // SUBDEPARTMENTS
  // ------------------------------------------------------------------
  renderSubdepartments(el) {
    const subs = OJ_APP.state.workspace.subdepartments || [];
    const canAdd = OJ_APP.can('subdepartments', 'add');
    const canEdit = OJ_APP.can('subdepartments', 'edit');
    el.innerHTML = `
      <div class="table-toolbar">
        <div class="flex gap-1 items-center">
          <input class="form-control" style="width:240px;" placeholder="Search subdepartments…" oninput="OJ_CORE.filterRows('sub-tbl', this.value)">
          <span class="badge badge-emerald">${subs.length} subdepartments</span>
        </div>
        ${canAdd ? `<button class="btn btn-primary btn-sm" onclick="OJ_CORE.openSubdeptModal()">+ Add Subdepartment</button>` : ''}
      </div>
      <div class="table-wrap">
        <table class="data-table" id="sub-tbl">
          <thead><tr><th>ID</th><th>Subdepartment</th><th>Department</th><th>Area</th><th>Featured</th><th>Actions</th></tr></thead>
          <tbody>${subs.map(s => `<tr>
            <td><code>${OJ_APP.esc(s['Subdepartment ID'])}</code></td>
            <td><strong>${OJ_APP.esc(s['Subdepartment Name'])}</strong></td>
            <td>${OJ_APP.esc(s['Department Name'])}</td>
            <td>${OJ_APP.esc(s['Area'] || '—')}</td>
            <td>${String(s['Is Featured']).toUpperCase() === 'TRUE' ? `<span class="badge badge-gold">★ #${OJ_APP.esc(s['Featured Order'])}</span>` : '—'}</td>
            <td>${canEdit ? `<button class="btn btn-secondary btn-sm" onclick="OJ_CORE.openSubdeptModal('${OJ_APP.esc(s['Subdepartment ID'])}')">Edit</button>` : '—'}</td>
          </tr>`).join('')}</tbody>
        </table>
      </div>`;
  },

  openSubdeptModal(subId) {
    const s = subId ? (OJ_APP.state.workspace.subdepartments || []).find(x => x['Subdepartment ID'] === subId) : {};
    const depts = OJ_APP.state.workspace.departments || [];
    OJ_APP.openModal(subId ? 'Edit Subdepartment' : 'Add Subdepartment', `
      <form id="sub-form">
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Subdepartment Name *</label><input class="form-control" name="name" value="${OJ_APP.esc(s['Subdepartment Name'] || '')}" required></div>
          <div class="form-group"><label class="form-label">Parent Department *</label>
            <select class="form-control" name="departmentId" required>
              ${depts.map(d => `<option value="${OJ_APP.esc(d['Department ID'])}" ${s['Department ID'] === d['Department ID'] ? 'selected' : ''}>${OJ_APP.esc(d['Department Name'])}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label class="form-label">Area / Region</label><input class="form-control" name="area" value="${OJ_APP.esc(s['Area'] || '')}" placeholder="e.g., Jammu & Kashmir or Global"></div>
          <div class="form-group"><label class="form-label">Featured Order</label><input class="form-control" type="number" name="featuredOrder" value="${OJ_APP.esc(s['Featured Order'] || 99)}"></div>
          <div class="form-group full"><label class="checkbox-label"><input type="checkbox" name="isFeatured" ${String(s['Is Featured']).toUpperCase() === 'TRUE' ? 'checked' : ''}> Feature at top of Public Homepage</label></div>
          <div class="form-group full"><label class="form-label">Description</label><textarea class="form-control" name="description">${OJ_APP.esc(s['Description'] || '')}</textarea></div>
          <div class="form-group full"><label class="form-label">Image URL</label><input class="form-control" name="imageUrl" value="${OJ_APP.esc(s['Image URL'] || '')}"></div>
        </div>
      </form>`, [
      { label: 'Cancel', className: 'btn-secondary', onClick: () => OJ_APP.closeModal() },
      { label: 'Save Subdepartment', className: 'btn-primary', onClick: async () => {
        const f = document.getElementById('sub-form');
        if (!f.reportValidity()) return;
        const res = await OJ_API.call('subdepartments.save', {
          id: subId || '', name: f.name.value, departmentId: f.departmentId.value,
          area: f.area.value, description: f.description.value,
          isFeatured: f.isFeatured.checked, featuredOrder: Number(f.featuredOrder.value) || 99,
          imageUrl: f.imageUrl.value
        });
        if (!res.ok) return OJ_APP.toast(res.error, 'error');
        OJ_APP.closeModal();
        await OJ_APP.refreshWorkspace();
        await OJ_APP.loadPublicData();
        OJ_APP.toast('Subdepartment saved.', 'success');
        OJ_APP.render();
      }}
    ]);
  },

  // ------------------------------------------------------------------
  // EMPLOYEES MANAGEMENT
  // ------------------------------------------------------------------
  renderEmployees(el) {
    const emps = OJ_APP.state.workspace.employees || [];
    const depts = OJ_APP.state.workspace.departments || [];
    const canAdd = OJ_APP.can('employees', 'add');
    const canEdit = OJ_APP.can('employees', 'edit');
    const canExport = OJ_APP.can('employees', 'export');

    el.innerHTML = `
      <div class="table-toolbar">
        <div class="flex flex-wrap gap-1 items-center">
          <input class="form-control" style="width:210px;" placeholder="Search employees…" oninput="OJ_CORE.filterRows('emp-tbl', this.value)">
          <select class="form-control" style="width:auto;" onchange="OJ_CORE.filterRows('emp-tbl', this.value)">
            <option value="">All Departments</option>
            ${depts.map(d => `<option>${OJ_APP.esc(d['Department Name'])}</option>`).join('')}
          </select>
          <select class="form-control" style="width:auto;" onchange="OJ_CORE.filterRows('emp-tbl', this.value)">
            <option value="">All Designations</option>
            ${OJ_DATA.hierarchy.map(h => `<option>${OJ_APP.esc(h.name)}</option>`).join('')}
          </select>
        </div>
        <div class="flex gap-1">
          ${canExport ? `<button class="btn btn-secondary btn-sm" onclick="OJ_CORE.exportEmployeesCSV()">↓ Export CSV</button>` : ''}
          ${canAdd ? `<button class="btn btn-primary btn-sm" onclick="OJ_CORE.openEmployeeModal()">+ Add Employee</button>` : ''}
        </div>
      </div>
      ${emps.length ? `<div class="table-wrap"><table class="data-table" id="emp-tbl">
        <thead><tr><th>Employee ID</th><th>Name</th><th>Designation</th><th>Department</th><th>Location</th><th>Mobile</th><th>Status</th><th>Login</th><th>Actions</th></tr></thead>
        <tbody>${emps.map(e => `<tr>
          <td><code>${OJ_APP.esc(e['Employee ID'])}</code></td>
          <td><strong>${OJ_APP.esc(e['Employee Name'])}</strong></td>
          <td>${OJ_APP.esc(e['Designation'])}</td>
          <td>${OJ_APP.esc(e['Department'] || '—')}${e['Subdepartment'] ? `<br><span class="text-muted" style="font-size:0.75rem;">${OJ_APP.esc(e['Subdepartment'])}</span>` : ''}</td>
          <td>${OJ_APP.esc([e['District'], e['State']].filter(Boolean).join(', ') || '—')}</td>
          <td>${OJ_APP.esc(e['Mobile Number'] || '—')}</td>
          <td><span class="badge ${e['Employment Status'] === 'Active' ? 'badge-emerald' : 'badge-rose'}">${OJ_APP.esc(e['Employment Status'])}</span></td>
          <td><span class="badge ${e['Login Access'] === 'Enabled' ? 'badge-gold' : ''}">${OJ_APP.esc(e['Login Access'] || 'Disabled')}</span></td>
          <td class="flex gap-1">
            ${canEdit ? `<button class="btn btn-secondary btn-sm" onclick="OJ_CORE.openEmployeeModal('${OJ_APP.esc(e['Employee ID'])}')">Edit</button>` : ''}
            ${canEdit && e['Employee ID'] !== 'OJ-FND-001' ? `<button class="btn btn-ghost btn-sm" onclick="OJ_CORE.toggleEmployeeStatus('${OJ_APP.esc(e['Employee ID'])}','${e['Employment Status'] === 'Active' ? 'Inactive' : 'Active'}')">${e['Employment Status'] === 'Active' ? 'Deactivate' : 'Reactivate'}</button>` : ''}
          </td>
        </tr>`).join('')}</tbody>
      </table></div>` : `<div class="card empty-state"><div class="empty-icon">👥</div><h4>No employees recorded yet</h4><p>Add your team members and assign their department, subdepartment, designation, reporting manager, district, and state.</p>${canAdd ? `<button class="btn btn-primary" onclick="OJ_CORE.openEmployeeModal()">+ Add First Employee</button>` : ''}</div>`}`;
  },

  openEmployeeModal(empId) {
    const e = empId ? (OJ_APP.state.workspace.employees || []).find(x => x['Employee ID'] === empId) : {};
    const depts = OJ_APP.state.workspace.departments || [];
    const subs = OJ_APP.state.workspace.subdepartments || [];
    const emps = OJ_APP.state.workspace.employees || [];
    OJ_APP.openModal(empId ? 'Edit Employee' : 'Add Employee', `
      <form id="emp-form">
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Employee Name *</label><input class="form-control" name="name" value="${OJ_APP.esc(e['Employee Name'] || '')}" required></div>
          <div class="form-group"><label class="form-label">Mobile Number</label><input class="form-control" name="mobile" value="${OJ_APP.esc(e['Mobile Number'] || '')}"></div>
          <div class="form-group"><label class="form-label">Email</label><input class="form-control" type="email" name="email" value="${OJ_APP.esc(e['Email'] || '')}"></div>
          <div class="form-group"><label class="form-label">Joining Date</label><input class="form-control" type="date" name="joiningDate" value="${OJ_APP.esc((e['Joining Date'] || new Date().toISOString().slice(0, 10)).slice(0, 10))}"></div>
          <div class="form-group"><label class="form-label">Department</label>
            <select class="form-control" name="department"><option value="">— Select —</option>
              ${depts.map(d => `<option ${e['Department'] === d['Department Name'] ? 'selected' : ''}>${OJ_APP.esc(d['Department Name'])}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label class="form-label">Subdepartment</label>
            <select class="form-control" name="subdepartment"><option value="">— Select —</option>
              ${subs.map(s => `<option ${e['Subdepartment'] === s['Subdepartment Name'] ? 'selected' : ''}>${OJ_APP.esc(s['Subdepartment Name'])}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label class="form-label">Designation (Hierarchy)</label>
            <select class="form-control" name="designation">
              ${OJ_DATA.hierarchy.map(h => `<option ${e['Designation'] === h.name ? 'selected' : ''}>${OJ_APP.esc(h.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label class="form-label">Reporting Manager</label>
            <select class="form-control" name="reportingManager"><option value="">— None —</option>
              ${emps.filter(m => m['Employee ID'] !== empId).map(m => `<option ${e['Reporting Manager'] === m['Employee Name'] ? 'selected' : ''}>${OJ_APP.esc(m['Employee Name'])}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label class="form-label">District</label><input class="form-control" name="district" value="${OJ_APP.esc(e['District'] || '')}"></div>
          <div class="form-group"><label class="form-label">State</label><input class="form-control" name="state" value="${OJ_APP.esc(e['State'] || '')}"></div>
          <div class="form-group"><label class="form-label">Employment Status</label>
            <select class="form-control" name="status"><option ${e['Employment Status'] !== 'Inactive' ? 'selected' : ''}>Active</option><option ${e['Employment Status'] === 'Inactive' ? 'selected' : ''}>Inactive</option></select>
          </div>
          <div class="form-group"><label class="form-label">Photograph (stored privately in Drive)</label><input class="form-control" type="file" name="photo" accept="image/*"></div>
          <div class="form-group full"><label class="form-label">Address</label><textarea class="form-control" name="address">${OJ_APP.esc(e['Address'] || '')}</textarea></div>
          <div class="form-group full"><label class="form-label">Remarks</label><textarea class="form-control" name="remarks">${OJ_APP.esc(e['Remarks'] || '')}</textarea></div>
          ${!empId ? `
            <div class="form-group full" style="border-top:1px solid #262626;padding-top:0.85rem;margin-top:0.35rem;">
              <label class="checkbox-label" style="color:#f5f5f5;font-weight:700;">
                <input type="checkbox" name="createLogin" checked onchange="document.getElementById('emp-login-box').classList.toggle('hidden',!this.checked)">
                Create Login Account Now (auto-generate username & password)
              </label>
            </div>
            <div id="emp-login-box" class="form-group full">
              <div class="form-grid form-grid-3">
                <div class="form-group"><label class="form-label">Role</label>
                  <select class="form-control" name="roleCode">
                    ${(OJ_APP.state.workspace.roles || []).filter(r => r['Role Code'] !== 'FOUNDER' && r['Role Code'] !== 'CUSTOMER').map(r => `<option value="${OJ_APP.esc(r['Role Code'])}" ${r['Role Code'] === 'STAFF' ? 'selected' : ''}>${OJ_APP.esc(r['Role Name'])}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group"><label class="form-label">Username</label><div class="flex gap-1"><input class="form-control" name="loginUsername" id="gen-uname" placeholder="Auto if blank"><button type="button" class="btn btn-secondary btn-sm" onclick="OJ_CORE.genEmpCreds()">↻</button></div></div>
                <div class="form-group"><label class="form-label">Password</label><input class="form-control" name="loginPassword" id="gen-pwd" placeholder="Auto if blank"></div>
              </div>
              <span class="text-dim" style="font-size:0.74rem;">Credentials are shown once right after saving so you can copy/WhatsApp them to the employee. Stored salted SHA-256 only.</span>
            </div>` : ''}
        </div>
      </form>`, [
      { label: 'Cancel', className: 'btn-secondary', onClick: () => OJ_APP.closeModal() },
      { label: 'Save Employee', className: 'btn-primary', onClick: async () => {
        const f = document.getElementById('emp-form');
        if (!f.reportValidity()) return;
        let photoBase64 = '', photoName = '', photoMime = '';
        if (f.photo.files && f.photo.files[0]) {
          const comp = await OJ_APP.compressImageFile(f.photo.files[0], 800, 0.8);
          photoBase64 = comp.base64; photoName = comp.name; photoMime = comp.mime;
        }
        const res = await OJ_API.call('employees.save', {
          employeeId: empId || '', name: f.name.value, mobile: f.mobile.value, email: f.email.value,
          joiningDate: f.joiningDate.value, department: f.department.value, subdepartment: f.subdepartment.value,
          designation: f.designation.value, reportingManager: f.reportingManager.value,
          district: f.district.value, state: f.state.value, status: f.status.value,
          address: f.address.value, remarks: f.remarks.value,
          photoBase64, photoName, photoMime, photoUrl: e['Photograph URL'] || ''
        });
        if (!res.ok) return OJ_APP.toast(res.error, 'error');

        // Auto-create login account & display credentials once
        if (!empId && f.createLogin && f.createLogin.checked) {
          const autoUser = (f.loginUsername.value.trim() || f.name.value.toLowerCase().replace(/[^a-z0-9]+/g, '')).slice(0, 14) + (f.loginUsername.value.trim() ? '' : Math.floor(10 + Math.random() * 89));
          const autoPass = f.loginPassword.value || OJ_CORE.randomPass();
          const accRes = await OJ_API.call('accounts.save', {
            employeeId: res.employee['Employee ID'],
            username: autoUser, password: autoPass,
            roleCode: f.roleCode.value, isActive: true
          });
          await OJ_APP.refreshWorkspace();
          if (accRes.ok) {
            const credText = `OJ Account Credentials\nName: ${f.name.value}\nUsername: ${autoUser}\nPassword: ${autoPass}\nLogin: ${location.origin}${location.pathname}#profile`;
            OJ_APP.openModal('Employee & Login Created!', `
              <div class="notice notice-emerald"><strong>${OJ_APP.esc(f.name.value)}</strong> (${OJ_APP.esc(res.employee['Employee ID'])}) saved with login access!</div>
              <pre style="background:#141416;border:1px solid #262626;border-radius:8px;padding:0.85rem;font-size:0.82rem;white-space:pre-wrap;">${OJ_APP.esc(credText)}</pre>
              <div class="flex gap-1">
                <button class="btn btn-primary btn-sm" onclick="navigator.clipboard.writeText(${JSON.stringify(credText)});OJ_APP.toast('Credentials copied!','success')">Copy Credentials</button>
                ${f.mobile.value ? `<a class="btn btn-emerald btn-sm" href="https://wa.me/91${String(f.mobile.value).replace(/\D+/g, '').slice(-10)}?text=${encodeURIComponent(credText)}" target="_blank" rel="noopener">Send via WhatsApp</a>` : ''}
              </div>`, [{ label: 'Done', className: 'btn-ghost', onClick: () => { OJ_APP.closeModal(); OJ_APP.render(); } }], 'modal-sm');
            return;
          } else {
            OJ_APP.toast('Employee saved, but login creation failed: ' + accRes.error, 'error');
          }
        }
        OJ_APP.closeModal();
        await OJ_APP.refreshWorkspace();
        OJ_APP.toast('Employee saved.', 'success');
        OJ_APP.render();
      }}
    ], 'modal-lg');
    if (!empId) setTimeout(() => this.genEmpCreds(), 40);
  },

  randomPass() {
    const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#';
    let out = '';
    for (let i = 0; i < 10; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  },

  genEmpCreds() {
    const f = document.getElementById('emp-form');
    const u = document.getElementById('gen-uname');
    const p = document.getElementById('gen-pwd');
    if (!u || !p) return;
    const base = (f && f.name && f.name.value ? f.name.value.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 12) : 'ojstaff') || 'ojstaff';
    u.value = base + Math.floor(10 + Math.random() * 89);
    p.value = this.randomPass();
  },

  toggleEmployeeStatus(empId, newStatus) {
    OJ_APP.confirm('Update Employee Status', `Set employee ${empId} to ${newStatus}?${newStatus === 'Inactive' ? ' Their login account will also be deactivated.' : ''}`, async () => {
      const res = await OJ_API.call('employees.status', { employeeId: empId, status: newStatus });
      if (!res.ok) return OJ_APP.toast(res.error, 'error');
      await OJ_APP.refreshWorkspace();
      OJ_APP.toast('Status updated to ' + newStatus, 'success');
      OJ_APP.render();
    });
  },

  exportEmployeesCSV() {
    const emps = OJ_APP.state.workspace.employees || [];
    const cols = ['Employee ID', 'Employee Name', 'Mobile Number', 'Email', 'Department', 'Subdepartment', 'Designation', 'Reporting Manager', 'District', 'State', 'Joining Date', 'Employment Status', 'Login Username', 'Login Access'];
    OJ_APP.exportCSV('OJ_Employees.csv', cols, emps.map(e => cols.map(c => e[c] || '')));
  },

  // ------------------------------------------------------------------
  // EMPLOYEE ACCESS (ACCOUNTS & GRANULAR RBAC MATRIX)
  // ------------------------------------------------------------------
  renderEmployeeAccess(el) {
    const ws = OJ_APP.state.workspace;
    const accounts = ws.accounts || [];
    const emps = ws.employees || [];
    const roles = ws.roles || [];

    el.innerHTML = `
      <div class="tabs">
        <button class="tab-btn active" onclick="OJ_CORE.switchAccessTab(this,'acc-pane')">Login Accounts (${accounts.length})</button>
        <button class="tab-btn" onclick="OJ_CORE.switchAccessTab(this,'perm-pane')">Module Permissions Matrix</button>
      </div>
      <div id="acc-pane">
        <div class="table-toolbar">
          <span class="text-muted" style="font-size:0.84rem;">Passwords are stored only as salted SHA-256 hashes — never plaintext.</span>
          <button class="btn btn-primary btn-sm" onclick="OJ_CORE.openAccountModal()">+ Create Login Account</button>
        </div>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>Username</th><th>Employee</th><th>Role</th><th>Status</th><th>Last Login</th><th>Actions</th></tr></thead>
          <tbody>${accounts.map(a => {
            const emp = emps.find(e => e['Employee ID'] === a['Employee ID']);
            return `<tr>
              <td><strong>${OJ_APP.esc(a['Username'])}</strong></td>
              <td>${emp ? OJ_APP.esc(emp['Employee Name']) : OJ_APP.esc(a['Employee ID'] || '—')}</td>
              <td><span class="badge ${a['Role Code'] === 'FOUNDER' ? 'badge-gold' : 'badge-emerald'}">${OJ_APP.esc(a['Role Code'])}</span></td>
              <td><span class="badge ${String(a['Is Active']).toUpperCase() === 'TRUE' ? 'badge-emerald' : 'badge-rose'}">${String(a['Is Active']).toUpperCase() === 'TRUE' ? 'Active' : 'Revoked'}</span></td>
              <td class="text-muted">${OJ_APP.esc(String(a['Last Login At'] || 'Never').slice(0, 19).replace('T', ' '))}</td>
              <td>${a['Role Code'] !== 'FOUNDER' ? `<button class="btn btn-secondary btn-sm" onclick="OJ_CORE.openAccountModal('${OJ_APP.esc(a['Account ID'])}')">Edit / Reset</button>` : '<span class="text-dim">Primary Owner</span>'}</td>
            </tr>`;
          }).join('')}</tbody>
        </table></div>
      </div>
      <div id="perm-pane" class="hidden">
        <div class="card">
          <div class="form-grid mb-2">
            <div class="form-group">
              <label class="form-label">Subject Type</label>
              <select class="form-control" id="perm-stype" onchange="OJ_CORE.populatePermSubjects()">
                <option value="ROLE">Role (Hierarchy Default)</option>
                <option value="USER">Specific Employee Account</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Select Role / Employee</label>
              <select class="form-control" id="perm-sid" onchange="OJ_CORE.renderPermMatrix()">
                ${roles.filter(r => r['Role Code'] !== 'FOUNDER').map(r => `<option value="${OJ_APP.esc(r['Role Code'])}">${OJ_APP.esc(r['Role Name'])}</option>`).join('')}
              </select>
            </div>
          </div>
          <div id="perm-matrix-box"></div>
          <div class="mt-2 flex justify-between items-center">
            <span class="text-muted" style="font-size:0.8rem;">Enforced server-side on every API call in Google Apps Script.</span>
            <button class="btn btn-primary" onclick="OJ_CORE.savePermMatrix()">Save Permissions</button>
          </div>
        </div>
      </div>`;
    this.renderPermMatrix();
  },

  switchAccessTab(btn, paneId) {
    btn.parentElement.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('acc-pane').classList.toggle('hidden', paneId !== 'acc-pane');
    document.getElementById('perm-pane').classList.toggle('hidden', paneId !== 'perm-pane');
  },

  populatePermSubjects() {
    const stype = document.getElementById('perm-stype').value;
    const sel = document.getElementById('perm-sid');
    const ws = OJ_APP.state.workspace;
    if (stype === 'ROLE') {
      sel.innerHTML = (ws.roles || []).filter(r => r['Role Code'] !== 'FOUNDER').map(r => `<option value="${OJ_APP.esc(r['Role Code'])}">${OJ_APP.esc(r['Role Name'])}</option>`).join('');
    } else {
      sel.innerHTML = (ws.employees || []).filter(e => e['Employee ID'] !== 'OJ-FND-001').map(e => `<option value="${OJ_APP.esc(e['Employee ID'])}">${OJ_APP.esc(e['Employee Name'])} (${OJ_APP.esc(e['Employee ID'])})</option>`).join('') || '<option value="">No employees yet</option>';
    }
    this.renderPermMatrix();
  },

  renderPermMatrix() {
    const box = document.getElementById('perm-matrix-box');
    if (!box) return;
    const stype = document.getElementById('perm-stype')?.value || 'ROLE';
    const sid = document.getElementById('perm-sid')?.value || '';
    const ws = OJ_APP.state.workspace;
    const mods = ws.modules || [];
    const perms = ws.permissions || [];
    const acts = ['View', 'Add', 'Edit', 'Delete', 'Approve', 'Export'];

    box.innerHTML = `<div class="table-wrap"><table class="data-table">
      <thead><tr><th>Module</th>${acts.map(a => `<th class="text-center">${a}</th>`).join('')}</tr></thead>
      <tbody>${mods.map(m => {
        const mk = m['Module Key'];
        const found = perms.find(p => p['Subject Type'] === stype && p['Subject ID'] === sid && p['Module Key'] === mk) || {};
        return `<tr data-mod="${OJ_APP.esc(mk)}">
          <td><strong>${OJ_APP.esc(m['Label'])}</strong></td>
          ${acts.map(a => `<td class="text-center"><input type="checkbox" data-act="${a.toLowerCase()}" ${String(found['Can ' + a]).toUpperCase() === 'TRUE' ? 'checked' : ''}></td>`).join('')}
        </tr>`;
      }).join('')}</tbody>
    </table></div>`;
  },

  async savePermMatrix() {
    const stype = document.getElementById('perm-stype').value;
    const sid = document.getElementById('perm-sid').value;
    if (!sid) return OJ_APP.toast('Select a role or employee first.', 'error');
    const entries = Array.from(document.querySelectorAll('#perm-matrix-box tbody tr')).map(tr => {
      const obj = { moduleKey: tr.dataset.mod };
      tr.querySelectorAll('input[type=checkbox]').forEach(cb => { obj[cb.dataset.act] = cb.checked; });
      return obj;
    });
    const res = await OJ_API.call('permissions.save', { subjectType: stype, subjectId: sid, entries });
    if (!res.ok) return OJ_APP.toast(res.error, 'error');
    await OJ_APP.refreshWorkspace();
    OJ_APP.toast('Permissions saved & enforced!', 'success');
  },

  openAccountModal(accountId) {
    const ws = OJ_APP.state.workspace;
    const acc = accountId ? (ws.accounts || []).find(a => a['Account ID'] === accountId) : {};
    const emps = ws.employees || [];
    const roles = (ws.roles || []).filter(r => r['Role Code'] !== 'FOUNDER');
    OJ_APP.openModal(accountId ? 'Edit Login Account' : 'Create Login Account', `
      <form id="acc-form">
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Employee</label>
            <select class="form-control" name="employeeId"><option value="">— Select Employee —</option>
              ${emps.filter(e => e['Employee ID'] !== 'OJ-FND-001').map(e => `<option value="${OJ_APP.esc(e['Employee ID'])}" ${acc['Employee ID'] === e['Employee ID'] ? 'selected' : ''}>${OJ_APP.esc(e['Employee Name'])} (${OJ_APP.esc(e['Employee ID'])})</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label class="form-label">Role</label>
            <select class="form-control" name="roleCode">
              ${roles.map(r => `<option value="${OJ_APP.esc(r['Role Code'])}" ${acc['Role Code'] === r['Role Code'] ? 'selected' : ''}>${OJ_APP.esc(r['Role Name'])}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label class="form-label">Username *</label><input class="form-control" name="username" value="${OJ_APP.esc(acc['Username'] || '')}" required></div>
          <div class="form-group"><label class="form-label">${accountId ? 'New Password (leave blank to keep)' : 'Password (min 6 chars) *'}</label><input class="form-control" type="password" name="password" ${accountId ? '' : 'required minlength="6"'}></div>
          <div class="form-group full"><label class="checkbox-label"><input type="checkbox" name="isActive" ${!accountId || String(acc['Is Active']).toUpperCase() === 'TRUE' ? 'checked' : ''}> Login Access Enabled</label></div>
        </div>
      </form>`, [
      { label: 'Cancel', className: 'btn-secondary', onClick: () => OJ_APP.closeModal() },
      { label: 'Save Account', className: 'btn-primary', onClick: async () => {
        const f = document.getElementById('acc-form');
        if (!f.reportValidity()) return;
        const res = await OJ_API.call('accounts.save', {
          accountId: accountId || '', employeeId: f.employeeId.value,
          roleCode: f.roleCode.value, username: f.username.value,
          password: f.password.value, isActive: f.isActive.checked
        });
        if (!res.ok) return OJ_APP.toast(res.error, 'error');
        OJ_APP.closeModal();
        await OJ_APP.refreshWorkspace();
        OJ_APP.toast('Account saved.', 'success');
        OJ_APP.render();
      }}
    ]);
  },

  renderEmployeesRecords(el) {
    const emps = OJ_APP.state.workspace.employees || [];
    const formUrl = OJ_APP.getSetting('google_forms_url_employee');
    el.innerHTML = `
      <div class="notice notice-blue flex justify-between items-center flex-wrap gap-1">
        <span>Consolidated Employee Records view (linked to <code>Employee Records/</code> in Google Drive & <code>Employees</code> sheet).</span>
        ${formUrl ? `<a class="btn btn-primary btn-sm" href="${OJ_APP.esc(formUrl)}" target="_blank" rel="noopener">Open Google Form ↗</a>` : ''}
      </div>
      <div class="grid grid-3 mb-3">
        <div class="stat-card"><div class="stat-label">Total Records</div><div class="stat-value">${emps.length}</div></div>
        <div class="stat-card"><div class="stat-label">Active Staff</div><div class="stat-value text-emerald">${emps.filter(e => e['Employment Status'] === 'Active').length}</div></div>
        <div class="stat-card"><div class="stat-label">Login Enabled</div><div class="stat-value text-gold">${emps.filter(e => e['Login Access'] === 'Enabled').length}</div></div>
      </div>
      <div class="table-toolbar">
        <input class="form-control" style="width:260px;" placeholder="Filter records…" oninput="OJ_CORE.filterRows('emprec-tbl', this.value)">
        <button class="btn btn-secondary btn-sm" onclick="OJ_CORE.exportEmployeesCSV()">↓ Download Employee Report</button>
      </div>
      <div class="table-wrap"><table class="data-table" id="emprec-tbl">
        <thead><tr><th>ID</th><th>Name</th><th>Dept / Subdept</th><th>Designation</th><th>Joining Date</th><th>Status</th><th>Remarks</th></tr></thead>
        <tbody>${emps.length ? emps.map(e => `<tr>
          <td><code>${OJ_APP.esc(e['Employee ID'])}</code></td>
          <td><strong>${OJ_APP.esc(e['Employee Name'])}</strong></td>
          <td>${OJ_APP.esc(e['Department'] || '—')} ${e['Subdepartment'] ? '/ ' + OJ_APP.esc(e['Subdepartment']) : ''}</td>
          <td>${OJ_APP.esc(e['Designation'])}</td>
          <td>${OJ_APP.esc(String(e['Joining Date'] || '').slice(0, 10))}</td>
          <td><span class="badge ${e['Employment Status'] === 'Active' ? 'badge-emerald' : 'badge-rose'}">${OJ_APP.esc(e['Employment Status'])}</span></td>
          <td class="text-muted">${OJ_APP.esc(e['Remarks'] || '—')}</td>
        </tr>`).join('') : `<tr><td colspan="7" class="text-center text-muted" style="padding:2rem;">No employee records yet.</td></tr>`}</tbody>
      </table></div>`;
  },

  filterRows(tableId, query) {
    const q = String(query || '').toLowerCase().trim();
    const tbl = document.getElementById(tableId);
    if (!tbl) return;
    tbl.querySelectorAll('tbody tr').forEach(tr => {
      tr.style.display = !q || tr.innerText.toLowerCase().includes(q) ? '' : 'none';
    });
  }
};
