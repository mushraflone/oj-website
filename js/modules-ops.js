/**
 * OJ — Orb Nexus JobNst
 * Operations & Finance Modules:
 * 1. Asset Purchase Record (all 13 required fields + category ID sequencing + history)
 * 2. Expenses Record (all 14 fields + Drive receipt upload + reports)
 * 3. Invoice Management System (configurable template + PDF Drive save + WhatsApp share)
 * 4. Finance & Accounts Framework
 */
window.OJ_OPS = {
  // ------------------------------------------------------------------
  // ASSET PURCHASE RECORD
  // ------------------------------------------------------------------
  renderAssets(el) {
    const ws = OJ_APP.state.workspace;
    const assets = ws.assets || [];
    const cats = ws.assetCategories || [];
    const totalCost = assets.reduce((s, a) => s + (Number(a['Total Cost']) || 0), 0);
    const totalQty = assets.reduce((s, a) => s + (Number(a['Qty']) || 0), 0);
    const formUrl = OJ_APP.getSetting('google_forms_url_asset');

    el.innerHTML = `
      <div class="grid grid-3 mb-2">
        <div class="stat-card"><div class="stat-label">Total Asset Entries</div><div class="stat-value">${assets.length}</div><div class="stat-sub">${totalQty} total quantity</div></div>
        <div class="stat-card"><div class="stat-label">Total Purchase Value</div><div class="stat-value text-gold">${OJ_APP.money(totalCost)}</div><div class="stat-sub">Calculated from saved entries</div></div>
        <div class="stat-card"><div class="stat-label">Configured Categories</div><div class="stat-value text-emerald">${cats.length}</div><div class="stat-sub">Shared prefix + serial ID logic</div></div>
      </div>

      <div class="table-toolbar">
        <div class="flex flex-wrap gap-1">
          <input class="form-control" style="width:220px;" placeholder="Search asset, ID, location…" oninput="OJ_CORE.filterRows('asset-tbl', this.value)">
          ${formUrl ? `<a class="btn btn-ghost btn-sm" href="${OJ_APP.esc(formUrl)}" target="_blank" rel="noopener">Google Form ↗</a>` : ''}
        </div>
        <div class="flex gap-1">
          <button class="btn btn-secondary btn-sm" onclick="OJ_OPS.openCategoriesModal()">ID Categories</button>
          <button class="btn btn-secondary btn-sm" onclick="OJ_OPS.exportAssetsCSV()">↓ Export CSV</button>
          ${OJ_APP.can('assets', 'add') ? `<button class="btn btn-primary btn-sm" onclick="OJ_OPS.openAssetModal()">+ Add Asset</button>` : ''}
        </div>
      </div>

      ${assets.length ? `<div class="table-wrap"><table class="data-table" id="asset-tbl">
        <thead><tr><th>S.No.</th><th>Date</th><th>Asset ID</th><th>Particulars</th><th>Qty</th><th>Unit Cost</th><th>Total Cost</th><th>Supplier</th><th>Bill No / Date</th><th>Location</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${assets.map(a => `<tr>
          <td>${OJ_APP.esc(a['S.No.'])}</td>
          <td>${OJ_APP.esc(String(a['Date'] || '').slice(0, 10))}</td>
          <td><code>${OJ_APP.esc(a['Asset ID'])}</code></td>
          <td><strong>${OJ_APP.esc(a['Particulars of Asset'])}</strong>${a['Department'] ? `<br><span class="text-muted" style="font-size:0.73rem;">${OJ_APP.esc(a['Department'])}</span>` : ''}</td>
          <td>${OJ_APP.esc(a['Qty'])}</td>
          <td>${OJ_APP.money(a['Unit Cost'])}</td>
          <td class="text-gold"><strong>${OJ_APP.money(a['Total Cost'])}</strong></td>
          <td>${OJ_APP.esc(a['Supplier Name'] || '—')}</td>
          <td>${OJ_APP.esc(a['Bill No'] || '—')}<br><span class="text-muted" style="font-size:0.73rem;">${OJ_APP.esc(a['Bill Date'] || '')}</span></td>
          <td>${OJ_APP.esc(a['Location of Asset'] || '—')}</td>
          <td><span class="badge ${a['Status'] === 'Active' ? 'badge-emerald' : 'badge-amber'}">${OJ_APP.esc(a['Status'])}</span></td>
          <td class="flex gap-1">
            ${OJ_APP.can('assets', 'edit') ? `<button class="btn btn-secondary btn-sm" onclick="OJ_OPS.openAssetModal('${OJ_APP.esc(a['Record ID'])}')">Edit</button>` : ''}
            <button class="btn btn-ghost btn-sm" onclick="OJ_OPS.viewAssetHistory('${OJ_APP.esc(a['Record ID'])}')">History</button>
          </td>
        </tr>`).join('')}</tbody>
      </table></div>` : `<div class="card empty-state"><div class="empty-icon">📦</div><h4>No assets recorded yet</h4><p>Record asset purchases with automatic category-based Asset IDs, supplier details, bill info, location transfers, and cost totals.</p>${OJ_APP.can('assets', 'add') ? `<button class="btn btn-primary" onclick="OJ_OPS.openAssetModal()">+ Record First Asset</button>` : ''}</div>`}`;
  },

  openAssetModal(recordId) {
    const ws = OJ_APP.state.workspace;
    const a = recordId ? (ws.assets || []).find(x => x['Record ID'] === recordId) : {};
    const cats = ws.assetCategories || [];
    const depts = ws.departments || [];
    OJ_APP.openModal(recordId ? 'Edit / Transfer Asset' : 'Add Asset Purchase Record', `
      <form id="asset-form">
        <div class="form-grid form-grid-3">
          <div class="form-group"><label class="form-label">Date *</label><input class="form-control" type="date" name="date" value="${OJ_APP.esc((a['Date'] || new Date().toISOString().slice(0, 10)).slice(0, 10))}" required></div>
          <div class="form-group"><label class="form-label">Category (ID Format) *</label>
            <select class="form-control" name="categoryCode" ${recordId ? 'disabled' : ''}>
              ${cats.map(c => `<option value="${OJ_APP.esc(c['Category Code'])}" ${a['Category Code'] === c['Category Code'] ? 'selected' : ''}>${OJ_APP.esc(c['ID Prefix'])} — ${OJ_APP.esc(c['Category Name'])}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label class="form-label">Asset ID (auto if blank)</label><input class="form-control" name="assetId" value="${OJ_APP.esc(a['Asset ID'] || '')}" placeholder="Auto: OJ-CAT-0001" ${recordId ? 'readonly' : ''}></div>
          <div class="form-group full"><label class="form-label">Particulars of Asset *</label><input class="form-control" name="particulars" value="${OJ_APP.esc(a['Particulars of Asset'] || '')}" required></div>
          <div class="form-group"><label class="form-label">Qty *</label><input class="form-control" type="number" step="1" min="1" name="qty" value="${OJ_APP.esc(a['Qty'] || 1)}" required></div>
          <div class="form-group"><label class="form-label">Purchase Cost per Unit (₹) *</label><input class="form-control" type="number" step="0.01" min="0" name="unitCost" value="${OJ_APP.esc(a['Unit Cost'] || 0)}" required></div>
          <div class="form-group"><label class="form-label">Status</label>
            <select class="form-control" name="status">${['Active', 'In Repair', 'Transferred', 'Retired', 'Damaged'].map(s => `<option ${a['Status'] === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
          </div>
          <div class="form-group"><label class="form-label">Supplier Name</label><input class="form-control" name="supplierName" value="${OJ_APP.esc(a['Supplier Name'] || '')}"></div>
          <div class="form-group"><label class="form-label">Bill No.</label><input class="form-control" name="billNo" value="${OJ_APP.esc(a['Bill No'] || '')}"></div>
          <div class="form-group"><label class="form-label">Bill Date</label><input class="form-control" type="date" name="billDate" value="${OJ_APP.esc((a['Bill Date'] || '').slice(0, 10))}"></div>
          <div class="form-group"><label class="form-label">Location of Asset *</label><input class="form-control" name="location" value="${OJ_APP.esc(a['Location of Asset'] || '')}" required placeholder="Office / Branch / District"></div>
          <div class="form-group"><label class="form-label">Department</label>
            <select class="form-control" name="department"><option value="">— Select —</option>
              ${depts.map(d => `<option ${a['Department'] === d['Department Name'] ? 'selected' : ''}>${OJ_APP.esc(d['Department Name'])}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label class="form-label">Supplier Address</label><input class="form-control" name="supplierAddress" value="${OJ_APP.esc(a['Supplier Address'] || '')}"></div>
          <div class="form-group full"><label class="form-label">Remarks</label><textarea class="form-control" name="remarks">${OJ_APP.esc(a['Remarks'] || '')}</textarea></div>
        </div>
      </form>`, [
      { label: 'Cancel', className: 'btn-secondary', onClick: () => OJ_APP.closeModal() },
      { label: 'Save Asset', className: 'btn-primary', onClick: async () => {
        const f = document.getElementById('asset-form');
        if (!f.reportValidity()) return;
        const res = await OJ_API.call('assets.save', {
          recordId: recordId || '', date: f.date.value,
          categoryCode: recordId ? a['Category Code'] : f.categoryCode.value,
          assetId: f.assetId.value, particulars: f.particulars.value,
          qty: Number(f.qty.value) || 1, unitCost: Number(f.unitCost.value) || 0,
          supplierName: f.supplierName.value, supplierAddress: f.supplierAddress.value,
          billNo: f.billNo.value, billDate: f.billDate.value,
          location: f.location.value, department: f.department.value,
          status: f.status.value, remarks: f.remarks.value
        });
        if (!res.ok) return OJ_APP.toast(res.error, 'error');
        OJ_APP.closeModal();
        await OJ_APP.refreshWorkspace();
        OJ_APP.toast('Asset saved: ' + res.asset['Asset ID'], 'success');
        OJ_APP.render();
      }}
    ], 'modal-lg');
  },

  viewAssetHistory(recordId) {
    const a = (OJ_APP.state.workspace.assets || []).find(x => x['Record ID'] === recordId);
    if (!a) return;
    let hist = [];
    try { hist = JSON.parse(a['History JSON'] || '[]'); } catch (e) {}
    OJ_APP.openModal('Asset History — ' + a['Asset ID'], `
      <p class="mb-2"><strong>${OJ_APP.esc(a['Particulars of Asset'])}</strong> · Current Location: ${OJ_APP.esc(a['Location of Asset'])}</p>
      ${hist.length ? `<div class="hier-list">${hist.map(h => `<div class="hier-item"><div><strong>${OJ_APP.esc(h.event)}</strong><br><span class="text-muted" style="font-size:0.78rem;">${OJ_APP.esc(h.from ? h.from + ' → ' + h.to : (h.location || ''))} by ${OJ_APP.esc(h.by || '')}</span></div><span class="badge">${OJ_APP.esc(String(h.date || '').slice(0, 10))}</span></div>`).join('')}</div>` : '<p class="text-muted">No history entries yet.</p>'}
    `, [{ label: 'Close', className: 'btn-secondary', onClick: () => OJ_APP.closeModal() }]);
  },

  openCategoriesModal() {
    const cats = OJ_APP.state.workspace.assetCategories || [];
    OJ_APP.openModal('Configure Asset ID Categories', `
      <div class="table-wrap mb-2"><table class="data-table">
        <thead><tr><th>Code</th><th>Name</th><th>Prefix</th><th>Next Serial</th></tr></thead>
        <tbody>${cats.map(c => `<tr><td><code>${OJ_APP.esc(c['Category Code'])}</code></td><td>${OJ_APP.esc(c['Category Name'])}</td><td><code>${OJ_APP.esc(c['ID Prefix'])}</code></td><td>${OJ_APP.esc(c['Next Serial'])}</td></tr>`).join('')}</tbody>
      </table></div>
      <form id="acat-form">
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Code *</label><input class="form-control" name="code" placeholder="e.g., PRINT" required></div>
          <div class="form-group"><label class="form-label">Category Name *</label><input class="form-control" name="name" placeholder="Printing Equipment" required></div>
          <div class="form-group"><label class="form-label">ID Prefix</label><input class="form-control" name="prefix" placeholder="OJ-PRINT"></div>
          <div class="form-group"><label class="form-label">Next Serial</label><input class="form-control" type="number" name="nextSerial" value="1" min="1"></div>
        </div>
      </form>`, [
      { label: 'Close', className: 'btn-secondary', onClick: () => OJ_APP.closeModal() },
      { label: 'Add / Update Category', className: 'btn-primary', onClick: async () => {
        const f = document.getElementById('acat-form');
        if (!f.reportValidity()) return;
        const res = await OJ_API.call('assetCategories.save', { code: f.code.value, name: f.name.value, prefix: f.prefix.value, nextSerial: Number(f.nextSerial.value) || 1 });
        if (!res.ok) return OJ_APP.toast(res.error, 'error');
        OJ_APP.closeModal();
        await OJ_APP.refreshWorkspace();
        OJ_APP.toast('Asset category saved.', 'success');
        OJ_APP.render();
      }}
    ]);
  },

  exportAssetsCSV() {
    const assets = OJ_APP.state.workspace.assets || [];
    const cols = ['S.No.', 'Date', 'Asset ID', 'Particulars of Asset', 'Qty', 'Unit Cost', 'Total Cost', 'Supplier Name', 'Supplier Address', 'Bill No', 'Bill Date', 'Location of Asset', 'Department', 'Status', 'Remarks'];
    OJ_APP.exportCSV('OJ_Assets.csv', cols, assets.map(a => cols.map(c => a[c] || '')));
  },

  // ------------------------------------------------------------------
  // EXPENSES RECORD
  // ------------------------------------------------------------------
  renderExpenses(el) {
    const ws = OJ_APP.state.workspace;
    const exps = ws.expenses || [];
    const total = exps.reduce((s, e) => s + (Number(e['Amount']) || 0), 0);
    const curMonth = new Date().toISOString().slice(0, 7);
    const monthTotal = exps.filter(e => String(e['Date'] || '').startsWith(curMonth)).reduce((s, e) => s + (Number(e['Amount']) || 0), 0);
    const formUrl = OJ_APP.getSetting('google_forms_url_expense');

    el.innerHTML = `
      <div class="grid grid-3 mb-2">
        <div class="stat-card"><div class="stat-label">Total Recorded Expenses</div><div class="stat-value text-rose">${OJ_APP.money(total)}</div><div class="stat-sub">${exps.length} total entries</div></div>
        <div class="stat-card"><div class="stat-label">This Month (${curMonth})</div><div class="stat-value">${OJ_APP.money(monthTotal)}</div></div>
        <div class="stat-card"><div class="stat-label">Drive Receipts Stored</div><div class="stat-value text-emerald">${exps.filter(e => e['Receipt Drive ID']).length}</div><div class="stat-sub">Folder: Expenses Records/</div></div>
      </div>

      <div class="table-toolbar">
        <div class="flex flex-wrap gap-1">
          <input class="form-control" style="width:210px;" placeholder="Search expenses…" oninput="OJ_CORE.filterRows('exp-tbl', this.value)">
          <input type="month" class="form-control" style="width:auto;" onchange="OJ_CORE.filterRows('exp-tbl', this.value)">
          ${formUrl ? `<a class="btn btn-ghost btn-sm" href="${OJ_APP.esc(formUrl)}" target="_blank" rel="noopener">Google Form ↗</a>` : ''}
        </div>
        <div class="flex gap-1">
          <button class="btn btn-secondary btn-sm" onclick="OJ_OPS.exportExpensesCSV()">↓ Export CSV</button>
          ${OJ_APP.can('expenses', 'add') ? `<button class="btn btn-primary btn-sm" onclick="OJ_OPS.openExpenseModal()">+ Add Expense</button>` : ''}
        </div>
      </div>

      ${exps.length ? `<div class="table-wrap"><table class="data-table" id="exp-tbl">
        <thead><tr><th>Expense ID</th><th>Date</th><th>Department</th><th>Category</th><th>Particulars</th><th>Amount</th><th>Method</th><th>Paid By</th><th>Bill No</th><th>Receipt</th><th>Actions</th></tr></thead>
        <tbody>${exps.map(e => `<tr>
          <td><code>${OJ_APP.esc(e['Expense ID'])}</code></td>
          <td>${OJ_APP.esc(String(e['Date'] || '').slice(0, 10))}</td>
          <td>${OJ_APP.esc(e['Department'] || '—')}</td>
          <td>${OJ_APP.esc(e['Expense Category'] || '—')}</td>
          <td><strong>${OJ_APP.esc(e['Particulars'])}</strong></td>
          <td class="text-rose"><strong>${OJ_APP.money(e['Amount'])}</strong></td>
          <td>${OJ_APP.esc(e['Payment Method'] || '—')}</td>
          <td>${OJ_APP.esc(e['Paid By'] || '—')}</td>
          <td>${OJ_APP.esc(e['Bill Number'] || '—')}</td>
          <td>${e['Receipt URL'] ? `<a href="${OJ_APP.esc(e['Receipt URL'])}" target="_blank" rel="noopener">View ↗</a>` : (e['Receipt Drive ID'] ? '<span class="badge">Attached</span>' : '—')}</td>
          <td>${OJ_APP.can('expenses', 'edit') ? `<button class="btn btn-secondary btn-sm" onclick="OJ_OPS.openExpenseModal('${OJ_APP.esc(e['Expense ID'])}')">Edit</button>` : '—'}</td>
        </tr>`).join('')}</tbody>
      </table></div>` : `<div class="card empty-state"><div class="empty-icon">💸</div><h4>No expenses recorded yet</h4><p>Add daily expenses with department tags, payment method, bill numbers, and receipt uploads to Google Drive.</p>${OJ_APP.can('expenses', 'add') ? `<button class="btn btn-primary" onclick="OJ_OPS.openExpenseModal()">+ Add First Expense</button>` : ''}</div>`}`;
  },

  openExpenseModal(expId) {
    const ws = OJ_APP.state.workspace;
    const e = expId ? (ws.expenses || []).find(x => x['Expense ID'] === expId) : {};
    const depts = ws.departments || [];
    const subs = ws.subdepartments || [];
    OJ_APP.openModal(expId ? 'Edit Expense' : 'Add Expense Record', `
      <form id="exp-form">
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Date *</label><input class="form-control" type="date" name="date" value="${OJ_APP.esc((e['Date'] || new Date().toISOString().slice(0, 10)).slice(0, 10))}" required></div>
          <div class="form-group"><label class="form-label">Amount (₹) *</label><input class="form-control" type="number" step="0.01" min="0" name="amount" value="${OJ_APP.esc(e['Amount'] || '')}" required></div>
          <div class="form-group"><label class="form-label">Department</label><select class="form-control" name="department"><option value="">— Select —</option>${depts.map(d => `<option ${e['Department'] === d['Department Name'] ? 'selected' : ''}>${OJ_APP.esc(d['Department Name'])}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Subdepartment</label><select class="form-control" name="subdepartment"><option value="">— Select —</option>${subs.map(s => `<option ${e['Subdepartment'] === s['Subdepartment Name'] ? 'selected' : ''}>${OJ_APP.esc(s['Subdepartment Name'])}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Expense Category</label><input class="form-control" name="category" value="${OJ_APP.esc(e['Expense Category'] || '')}" placeholder="e.g., Office Supplies, Travel, Utilities"></div>
          <div class="form-group"><label class="form-label">Payment Method</label><select class="form-control" name="paymentMethod">${['Cash', 'UPI', 'Bank Transfer', 'Card', 'Cheque', 'Other'].map(m => `<option ${e['Payment Method'] === m ? 'selected' : ''}>${m}</option>`).join('')}</select></div>
          <div class="form-group full"><label class="form-label">Particulars *</label><input class="form-control" name="particulars" value="${OJ_APP.esc(e['Particulars'] || '')}" required></div>
          <div class="form-group"><label class="form-label">Paid By</label><input class="form-control" name="paidBy" value="${OJ_APP.esc(e['Paid By'] || ws.user.fullName || ws.user.username)}"></div>
          <div class="form-group"><label class="form-label">Supplier / Receiver</label><input class="form-control" name="supplier" value="${OJ_APP.esc(e['Supplier/Receiver'] || '')}"></div>
          <div class="form-group"><label class="form-label">Bill Number</label><input class="form-control" name="billNumber" value="${OJ_APP.esc(e['Bill Number'] || '')}"></div>
          <div class="form-group"><label class="form-label">Bill Date</label><input class="form-control" type="date" name="billDate" value="${OJ_APP.esc((e['Bill Date'] || '').slice(0, 10))}"></div>
          <div class="form-group full"><label class="form-label">Receipt / Attachment (saved to Drive Expenses Records/)</label><input class="form-control" type="file" name="receipt" accept="image/*,application/pdf"></div>
          <div class="form-group full"><label class="form-label">Remarks</label><textarea class="form-control" name="remarks">${OJ_APP.esc(e['Remarks'] || '')}</textarea></div>
        </div>
      </form>`, [
      { label: 'Cancel', className: 'btn-secondary', onClick: () => OJ_APP.closeModal() },
      { label: 'Save Expense', className: 'btn-primary', onClick: async () => {
        const f = document.getElementById('exp-form');
        if (!f.reportValidity()) return;
        let receiptBase64 = '', receiptName = '', receiptMime = '';
        if (f.receipt.files && f.receipt.files[0]) {
          receiptBase64 = await OJ_APP.readFileAsBase64(f.receipt.files[0]);
          receiptName = f.receipt.files[0].name;
          receiptMime = f.receipt.files[0].type;
        }
        const res = await OJ_API.call('expenses.save', {
          expenseId: expId || '', date: f.date.value, amount: Number(f.amount.value),
          department: f.department.value, subdepartment: f.subdepartment.value,
          category: f.category.value, paymentMethod: f.paymentMethod.value,
          particulars: f.particulars.value, paidBy: f.paidBy.value, supplier: f.supplier.value,
          billNumber: f.billNumber.value, billDate: f.billDate.value, remarks: f.remarks.value,
          receiptBase64, receiptName, receiptMime
        });
        if (!res.ok) return OJ_APP.toast(res.error, 'error');
        OJ_APP.closeModal();
        await OJ_APP.refreshWorkspace();
        OJ_APP.toast('Expense saved.', 'success');
        OJ_APP.render();
      }}
    ], 'modal-lg');
  },

  exportExpensesCSV() {
    const exps = OJ_APP.state.workspace.expenses || [];
    const cols = ['Expense ID', 'Date', 'Department', 'Subdepartment', 'Expense Category', 'Particulars', 'Amount', 'Payment Method', 'Paid By', 'Supplier/Receiver', 'Bill Number', 'Bill Date', 'Receipt URL', 'Remarks'];
    OJ_APP.exportCSV('OJ_Expenses.csv', cols, exps.map(e => cols.map(c => e[c] || '')));
  },

  // ------------------------------------------------------------------
  // INVOICE MANAGEMENT SYSTEM
  // ------------------------------------------------------------------
  renderInvoices(el) {
    const ws = OJ_APP.state.workspace;
    const invs = ws.invoices || [];
    const total = invs.reduce((s, i) => s + (Number(i['Grand Total']) || 0), 0);
    const tmplSheetId = OJ_APP.getSetting('invoice_template_sheet_id');

    el.innerHTML = `
      <div class="notice notice-gold">
        <strong>Modular Invoice Template Ready:</strong> This invoice engine is built to plug directly into your existing Excel invoice format once provided (${tmplSheetId ? `linked Sheet ID: <code>${OJ_APP.esc(tmplSheetId)}</code>` : 'configure Template Sheet ID & cell mapping in Settings → Invoice Template'}).
        <br><strong>WhatsApp Limitation (Free Tier):</strong> A standard WhatsApp click-to-chat link cannot auto-attach a PDF file. It opens the customer's chat with the invoice reference details and Drive link (if shared).
      </div>
      <div class="grid grid-3 mb-2">
        <div class="stat-card"><div class="stat-label">Invoices Issued</div><div class="stat-value text-gold">${invs.length}</div></div>
        <div class="stat-card"><div class="stat-label">Total Billed</div><div class="stat-value">${OJ_APP.money(total)}</div></div>
        <div class="stat-card"><div class="stat-label">Saved in Drive Monthly Folders</div><div class="stat-value text-emerald">${invs.filter(i => i['Drive File ID']).length}</div></div>
      </div>

      <div class="table-toolbar">
        <input class="form-control" style="width:240px;" placeholder="Search invoice no, customer…" oninput="OJ_CORE.filterRows('inv-tbl', this.value)">
        <div class="flex gap-1">
          <button class="btn btn-secondary btn-sm" onclick="OJ_OPS.exportInvoicesCSV()">↓ Export CSV</button>
          ${OJ_APP.can('invoices', 'add') ? `<button class="btn btn-primary btn-sm" onclick="OJ_OPS.openInvoiceModal()">+ New Invoice</button>` : ''}
        </div>
      </div>

      ${invs.length ? `<div class="table-wrap"><table class="data-table" id="inv-tbl">
        <thead><tr><th>Invoice No</th><th>Date / Month</th><th>Customer</th><th>Contact</th><th>Folder</th><th>Total</th><th>Status</th><th>PDF / Actions</th></tr></thead>
        <tbody>${invs.map(i => `<tr>
          <td><code>${OJ_APP.esc(i['Invoice No'])}</code></td>
          <td>${OJ_APP.esc(i['Invoice Date'])}<br><span class="text-muted" style="font-size:0.73rem;">${OJ_APP.esc(i['Invoice Month'])}</span></td>
          <td><strong>${OJ_APP.esc(i['Customer Name'])}</strong></td>
          <td>${OJ_APP.esc(i['Contact Number'] || '—')}</td>
          <td><span class="badge">Invoices/${OJ_APP.esc(i['Folder Name'] || i['Invoice Month'])}/</span></td>
          <td class="text-gold"><strong>${OJ_APP.money(i['Grand Total'])}</strong></td>
          <td><span class="badge ${i['Payment Status'] === 'Paid' ? 'badge-emerald' : 'badge-amber'}">${OJ_APP.esc(i['Payment Status'])}</span></td>
          <td class="flex gap-1 flex-wrap">
            <button class="btn btn-secondary btn-sm" onclick="OJ_OPS.previewSavedInvoice('${OJ_APP.esc(i['Invoice ID'])}')">Preview</button>
            <button class="btn btn-emerald btn-sm" onclick="OJ_OPS.shareInvoiceWhatsApp('${OJ_APP.esc(i['Invoice ID'])}')">WhatsApp</button>
            ${i['Drive File URL'] ? `<a class="btn btn-ghost btn-sm" href="${OJ_APP.esc(i['Drive File URL'])}" target="_blank" rel="noopener">Drive ↗</a>` : ''}
          </td>
        </tr>`).join('')}</tbody>
      </table></div>` : `<div class="card empty-state"><div class="empty-icon">🧾</div><h4>No invoices generated yet</h4><p>Create an invoice, preview it, save the PDF directly into <code>Invoices/&lt;Month&gt;/</code> in Google Drive, and share the reference link via WhatsApp.</p>${OJ_APP.can('invoices', 'add') ? `<button class="btn btn-primary" onclick="OJ_OPS.openInvoiceModal()">+ Create First Invoice</button>` : ''}</div>`}`;
  },

  openInvoiceModal() {
    const ws = OJ_APP.state.workspace;
    const depts = ws.departments || [];
    const subs = ws.subdepartments || [];
    const defaultTaxLabel = OJ_APP.getSetting('invoice_default_tax_label') || '';
    const curDate = new Date().toISOString().slice(0, 10);
    const curMonth = OJ_DATA.months[new Date().getMonth()];

    OJ_APP.openModal('New Invoice Entry (Configurable Template)', `
      <form id="inv-form">
        <div class="form-grid form-grid-3">
          <div class="form-group"><label class="form-label">Invoice No (auto if blank)</label><input class="form-control" name="invoiceNo" placeholder="OJ-2026-0001"></div>
          <div class="form-group"><label class="form-label">Invoice Date *</label><input class="form-control" type="date" name="invoiceDate" value="${curDate}" required></div>
          <div class="form-group"><label class="form-label">Drive Month Folder</label>
            <select class="form-control" name="invoiceMonth">${OJ_DATA.months.map(m => `<option ${m === curMonth ? 'selected' : ''}>${m}</option>`).join('')}</select>
          </div>
          <div class="form-group"><label class="form-label">Customer Name *</label><input class="form-control" name="customerName" required></div>
          <div class="form-group"><label class="form-label">Contact Number (WhatsApp) *</label><input class="form-control" name="contactNumber" required placeholder="10-digit mobile"></div>
          <div class="form-group"><label class="form-label">Invoice Filename</label><input class="form-control" name="fileName" placeholder="Auto: InvoiceNo_Customer"></div>
          <div class="form-group"><label class="form-label">Department</label><select class="form-control" name="department"><option value="">— Select —</option>${depts.map(d => `<option>${OJ_APP.esc(d['Department Name'])}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Subdepartment</label><select class="form-control" name="subdepartment"><option value="">— Select —</option>${subs.map(s => `<option>${OJ_APP.esc(s['Subdepartment Name'])}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Payment Status</label><select class="form-control" name="paymentStatus"><option>Pending</option><option>Paid</option><option>Partial</option></select></div>
          <div class="form-group full"><label class="form-label">Customer Address</label><input class="form-control" name="customerAddress"></div>
        </div>

        <div class="flex justify-between items-center mt-2 mb-1">
          <strong style="font-size:0.86rem;">Invoice Line Items</strong>
          <button type="button" class="btn btn-secondary btn-sm" onclick="OJ_OPS.addInvoiceRow()">+ Add Line</button>
        </div>
        <div class="table-wrap"><table class="data-table" id="inv-items-tbl">
          <thead><tr><th>Description</th><th style="width:90px;">Code</th><th style="width:76px;">Qty</th><th style="width:76px;">Unit</th><th style="width:105px;">Rate (₹)</th><th style="width:46px;"></th></tr></thead>
          <tbody>
            <tr>
              <td><input class="form-control" data-f="desc" required placeholder="Item / Service description"></td>
              <td><input class="form-control" data-f="hsn" placeholder="Optional"></td>
              <td><input class="form-control" data-f="qty" type="number" min="0.01" step="0.01" value="1" oninput="OJ_OPS.recalcInvTotal()"></td>
              <td><input class="form-control" data-f="unit" value="Nos"></td>
              <td><input class="form-control" data-f="rate" type="number" min="0" step="0.01" value="0" oninput="OJ_OPS.recalcInvTotal()"></td>
              <td><button type="button" class="btn btn-danger btn-sm" onclick="this.closest('tr').remove();OJ_OPS.recalcInvTotal();">×</button></td>
            </tr>
          </tbody>
        </table></div>

        <div class="form-grid form-grid-3 mt-2">
          <div class="form-group"><label class="form-label">Discount (₹)</label><input class="form-control" type="number" step="0.01" min="0" name="discount" value="0" oninput="OJ_OPS.recalcInvTotal()"></div>
          <div class="form-group"><label class="form-label">Tax Label (optional)</label><input class="form-control" name="taxLabel" value="${OJ_APP.esc(defaultTaxLabel)}" placeholder="Leave blank if none"></div>
          <div class="form-group"><label class="form-label">Tax Amount (₹)</label><input class="form-control" type="number" step="0.01" min="0" name="taxAmount" value="0" oninput="OJ_OPS.recalcInvTotal()"></div>
        </div>
        <div class="flex justify-between items-center mt-1 mb-2" style="padding:0.75rem 1rem;background:var(--bg-surface);border-radius:9px;border:1px solid var(--border);">
          <label class="checkbox-label"><input type="checkbox" name="savePdfToDrive" checked> Save PDF in Drive (auto-create <code>Invoices/&lt;Month&gt;/</code>)</label>
          <strong class="text-gold" style="font-size:1.15rem;" id="inv-grand-preview">Total: ₹0.00</strong>
        </div>
        <div class="form-group"><label class="checkbox-label"><input type="checkbox" name="shareDriveLink"> Make this specific Drive PDF viewable via link (for WhatsApp message)</label></div>
        <div class="form-group"><label class="form-label">Notes</label><textarea class="form-control" name="notes"></textarea></div>
      </form>`, [
      { label: 'Cancel', className: 'btn-secondary', onClick: () => OJ_APP.closeModal() },
      { label: 'Preview Only', className: 'btn-secondary', onClick: () => OJ_OPS.previewFormInvoice() },
      { label: 'Save Invoice', className: 'btn-primary', onClick: () => OJ_OPS.submitInvoiceForm() }
    ], 'modal-lg');
  },

  addInvoiceRow() {
    const tb = document.querySelector('#inv-items-tbl tbody');
    if (!tb) return;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><input class="form-control" data-f="desc" required placeholder="Item / Service description"></td>
      <td><input class="form-control" data-f="hsn"></td>
      <td><input class="form-control" data-f="qty" type="number" min="0.01" step="0.01" value="1" oninput="OJ_OPS.recalcInvTotal()"></td>
      <td><input class="form-control" data-f="unit" value="Nos"></td>
      <td><input class="form-control" data-f="rate" type="number" min="0" step="0.01" value="0" oninput="OJ_OPS.recalcInvTotal()"></td>
      <td><button type="button" class="btn btn-danger btn-sm" onclick="this.closest('tr').remove();OJ_OPS.recalcInvTotal();">×</button></td>`;
    tb.appendChild(tr);
  },

  collectInvPayload() {
    const f = document.getElementById('inv-form');
    const items = Array.from(document.querySelectorAll('#inv-items-tbl tbody tr')).map(tr => ({
      description: tr.querySelector('[data-f="desc"]').value,
      hsn: tr.querySelector('[data-f="hsn"]').value,
      qty: Number(tr.querySelector('[data-f="qty"]').value) || 0,
      unit: tr.querySelector('[data-f="unit"]').value || 'Nos',
      rate: Number(tr.querySelector('[data-f="rate"]').value) || 0
    })).filter(it => it.description.trim());
    return {
      invoiceNo: f.invoiceNo.value, invoiceDate: f.invoiceDate.value,
      invoiceMonth: f.invoiceMonth.value, customerName: f.customerName.value,
      contactNumber: f.contactNumber.value, fileName: f.fileName.value,
      department: f.department.value, subdepartment: f.subdepartment.value,
      paymentStatus: f.paymentStatus.value, customerAddress: f.customerAddress.value,
      discount: Number(f.discount.value) || 0, taxLabel: f.taxLabel.value,
      taxAmount: Number(f.taxAmount.value) || 0, notes: f.notes.value,
      savePdfToDrive: f.savePdfToDrive.checked, shareDriveLink: f.shareDriveLink.checked,
      items
    };
  },

  recalcInvTotal() {
    const f = document.getElementById('inv-form');
    if (!f) return;
    let sub = 0;
    document.querySelectorAll('#inv-items-tbl tbody tr').forEach(tr => {
      sub += (Number(tr.querySelector('[data-f="qty"]').value) || 0) * (Number(tr.querySelector('[data-f="rate"]').value) || 0);
    });
    const total = Math.max(0, sub - (Number(f.discount.value) || 0) + (Number(f.taxAmount.value) || 0));
    const el = document.getElementById('inv-grand-preview');
    if (el) el.textContent = 'Total: ' + OJ_APP.money(total);
  },

  async submitInvoiceForm() {
    const f = document.getElementById('inv-form');
    if (!f.reportValidity()) return;
    const payload = this.collectInvPayload();
    if (!payload.items.length) return OJ_APP.toast('Add at least one line item.', 'error');
    OJ_APP.setLoading(true);
    try {
      const res = await OJ_API.call('invoices.save', payload);
      if (!res.ok) return OJ_APP.toast(res.error, 'error');
      await OJ_APP.refreshWorkspace();
      OJ_APP.render();
      const folderMsg = res.pdf ? ` Saved to Invoices/${res.invoice['Folder Name']}/.` : '';
      OJ_APP.toast('Invoice ' + res.invoice['Invoice No'] + ' saved!' + folderMsg, 'success');
      this.previewSavedInvoice(res.invoice['Invoice ID']);
    } finally { OJ_APP.setLoading(false); }
  },

  renderInvoicePaper(inv, items) {
    const sub = items.reduce((s, i) => s + (Number(i['Amount'] ?? (i.qty * i.rate)) || 0), 0);
    const disc = Number(inv['Discount'] ?? inv.discount) || 0;
    const tax = Number(inv['Tax Amount'] ?? inv.taxAmount) || 0;
    const grand = Number(inv['Grand Total'] ?? Math.max(0, sub - disc + tax)) || 0;
    return `
      <div class="invoice-paper">
        <div class="flex justify-between items-center" style="border-bottom:2px solid #0f172a;padding-bottom:0.85rem;">
          <div>
            <h2 style="margin:0;color:#0f172a;">${OJ_APP.esc(OJ_APP.getContent('company_name', 'OJ'))} — ${OJ_APP.esc(OJ_APP.getContent('company_full_name', 'Orb Nexus JobNst'))}</h2>
            <div style="font-size:0.78rem;color:#475569;">${OJ_APP.esc(OJ_APP.getContent('contact_address', ''))}</div>
          </div>
          <div style="text-align:right;">
            <strong style="font-size:1.2rem;">INVOICE</strong>
            <div>No: <strong>${OJ_APP.esc(inv['Invoice No'] || inv.invoiceNo || 'PREVIEW')}</strong></div>
            <div>Date: ${OJ_APP.esc(inv['Invoice Date'] || inv.invoiceDate)}</div>
          </div>
        </div>
        <div style="margin-top:0.9rem;">
          <strong>Bill To:</strong> ${OJ_APP.esc(inv['Customer Name'] || inv.customerName)}<br>
          Contact: ${OJ_APP.esc(inv['Contact Number'] || inv.contactNumber || '')}<br>
          ${OJ_APP.esc(inv['Customer Address'] || inv.customerAddress || '')}
        </div>
        <table>
          <thead><tr><th>#</th><th>Description</th><th>Code</th><th style="text-align:right;">Qty</th><th style="text-align:right;">Rate</th><th style="text-align:right;">Amount</th></tr></thead>
          <tbody>${items.map((it, idx) => `<tr>
            <td>${idx + 1}</td>
            <td>${OJ_APP.esc(it['Description'] ?? it.description)}</td>
            <td>${OJ_APP.esc(it['HSN/Code'] ?? it.hsn ?? '')}</td>
            <td style="text-align:right;">${it['Qty'] ?? it.qty} ${OJ_APP.esc(it['Unit'] ?? it.unit ?? 'Nos')}</td>
            <td style="text-align:right;">${OJ_APP.money(it['Rate'] ?? it.rate)}</td>
            <td style="text-align:right;">${OJ_APP.money(it['Amount'] ?? (it.qty * it.rate))}</td>
          </tr>`).join('')}</tbody>
        </table>
        <div style="width:260px;margin-left:auto;margin-top:1rem;">
          <div class="flex justify-between"><span>Subtotal</span><span>${OJ_APP.money(sub)}</span></div>
          ${disc > 0 ? `<div class="flex justify-between"><span>Discount</span><span>-${OJ_APP.money(disc)}</span></div>` : ''}
          ${tax > 0 ? `<div class="flex justify-between"><span>${OJ_APP.esc(inv['Tax Label'] || inv.taxLabel || 'Tax')}</span><span>${OJ_APP.money(tax)}</span></div>` : ''}
          <div class="flex justify-between" style="border-top:2px solid #0f172a;padding-top:0.4rem;margin-top:0.4rem;font-weight:800;font-size:1rem;"><span>Grand Total</span><span>${OJ_APP.money(grand)}</span></div>
        </div>
        ${inv['Notes'] || inv.notes ? `<p style="margin-top:1rem;font-size:0.78rem;color:#475569;"><strong>Notes:</strong> ${OJ_APP.esc(inv['Notes'] || inv.notes)}</p>` : ''}
      </div>`;
  },

  previewFormInvoice() {
    const p = this.collectInvPayload();
    OJ_APP.openModal('Invoice Preview', this.renderInvoicePaper(p, p.items), [
      { label: 'Print / Save PDF', className: 'btn-secondary', onClick: () => window.print() },
      { label: 'Close', className: 'btn-primary', onClick: () => OJ_APP.closeModal() }
    ], 'modal-lg');
  },

  previewSavedInvoice(invoiceId) {
    const ws = OJ_APP.state.workspace;
    const inv = (ws.invoices || []).find(i => i['Invoice ID'] === invoiceId);
    if (!inv) return;
    const items = (ws.invoiceItems || []).filter(it => it['Invoice ID'] === invoiceId);
    OJ_APP.openModal('Invoice ' + inv['Invoice No'], this.renderInvoicePaper(inv, items), [
      { label: 'Print / Save PDF', className: 'btn-secondary', onClick: () => window.print() },
      { label: 'Share via WhatsApp', className: 'btn-emerald', onClick: () => this.shareInvoiceWhatsApp(invoiceId) },
      { label: 'Close', className: 'btn-primary', onClick: () => { OJ_APP.closeModal(); OJ_APP.render(); } }
    ], 'modal-lg');
  },

  async shareInvoiceWhatsApp(invoiceId) {
    const inv = (OJ_APP.state.workspace.invoices || []).find(i => i['Invoice ID'] === invoiceId);
    if (!inv) return;
    let digits = String(inv['Contact Number'] || '').replace(/\D+/g, '');
    if (digits.length === 10) digits = '91' + digits;
    let msg = `OJ (Orb Nexus JobNst) Invoice Reference\nInvoice No: ${inv['Invoice No']}\nDate: ${inv['Invoice Date']}\nCustomer: ${inv['Customer Name']}\nTotal: ₹${Number(inv['Grand Total'] || 0).toFixed(2)}`;
    if (inv['Drive File URL']) msg += `\nDocument Link: ${inv['Drive File URL']}`;
    msg += `\n(Note: WhatsApp click-to-chat cannot auto-attach PDFs. Please attach manually if needed.)`;
    await OJ_API.call('invoices.markShared', { invoiceId });
    window.open(`https://wa.me/${digits}?text=${encodeURIComponent(msg)}`, '_blank');
    OJ_APP.toast('Opened WhatsApp chat with invoice reference (PDF cannot auto-attach via free click-to-chat).', 'info');
  },

  exportInvoicesCSV() {
    const invs = OJ_APP.state.workspace.invoices || [];
    const cols = ['Invoice ID', 'Invoice No', 'Invoice Date', 'Invoice Month', 'Customer Name', 'Contact Number', 'Department', 'Subtotal', 'Discount', 'Tax Label', 'Tax Amount', 'Grand Total', 'Payment Status', 'Folder Name', 'Drive File URL'];
    OJ_APP.exportCSV('OJ_Invoices.csv', cols, invs.map(i => cols.map(c => i[c] || '')));
  },

  // ------------------------------------------------------------------
  // FINANCE & ACCOUNTS FRAMEWORK
  // ------------------------------------------------------------------
  renderFinance(el) {
    const ws = OJ_APP.state.workspace;
    const invTotal = (ws.invoices || []).reduce((s, i) => s + (Number(i['Grand Total']) || 0), 0);
    const expTotal = (ws.expenses || []).reduce((s, e) => s + (Number(e['Amount']) || 0), 0);
    const astTotal = (ws.assets || []).reduce((s, a) => s + (Number(a['Total Cost']) || 0), 0);
    const entries = ws.financeEntries || [];
    const net = invTotal - expTotal;

    el.innerHTML = `
      <div class="notice notice-blue">
        Connected live to <strong>Invoices</strong> and <strong>Expenses Records</strong>. No tax rates, budgets, or accounting figures are invented — configure taxation rules and add budget/accounting entries below.
      </div>
      <div class="grid grid-4 mb-3">
        <div class="stat-card"><div class="stat-label">Invoiced Income</div><div class="stat-value text-emerald">${OJ_APP.money(invTotal)}</div></div>
        <div class="stat-card"><div class="stat-label">Recorded Expenses</div><div class="stat-value text-rose">${OJ_APP.money(expTotal)}</div></div>
        <div class="stat-card"><div class="stat-label">Net (Invoiced − Expenses)</div><div class="stat-value ${net >= 0 ? 'text-gold' : 'text-rose'}">${OJ_APP.money(net)}</div></div>
        <div class="stat-card"><div class="stat-label">Capital Asset Spend</div><div class="stat-value">${OJ_APP.money(astTotal)}</div></div>
      </div>

      <div class="table-toolbar">
        <h3 class="mt-0 mb-0">Budgeting, Taxation & Accounting Register</h3>
        ${OJ_APP.can('finance', 'add') ? `<button class="btn btn-primary btn-sm" onclick="OJ_OPS.openFinanceModal()">+ Add Finance Entry</button>` : ''}
      </div>
      ${entries.length ? `<div class="table-wrap"><table class="data-table">
        <thead><tr><th>Entry ID</th><th>Date</th><th>Type</th><th>Category</th><th>Department</th><th>Particulars</th><th>Period</th><th>Tax Tag</th><th>Amount</th><th>Status</th></tr></thead>
        <tbody>${entries.map(f => `<tr>
          <td><code>${OJ_APP.esc(f['Entry ID'])}</code></td>
          <td>${OJ_APP.esc(String(f['Date'] || '').slice(0, 10))}</td>
          <td><span class="badge badge-gold">${OJ_APP.esc(f['Type'])}</span></td>
          <td>${OJ_APP.esc(f['Category'] || '—')}</td>
          <td>${OJ_APP.esc(f['Department'] || '—')}</td>
          <td>${OJ_APP.esc(f['Particulars'])}</td>
          <td>${OJ_APP.esc(f['Period'] || '—')}</td>
          <td>${OJ_APP.esc(f['Tax Tag'] || '—')}</td>
          <td><strong>${OJ_APP.money(f['Amount'])}</strong></td>
          <td><span class="badge">${OJ_APP.esc(f['Status'])}</span></td>
        </tr>`).join('')}</tbody>
      </table></div>` : `<div class="card empty-state"><div class="empty-icon">🏦</div><h4>No custom finance entries yet</h4><p>Track budgets, financial plans, tax records, and accounting entries alongside your live invoices and expenses.</p></div>`}`;
  },

  openFinanceModal() {
    const depts = OJ_APP.state.workspace.departments || [];
    OJ_APP.openModal('Add Finance / Tax / Budget Entry', `
      <form id="fin-form">
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Type *</label><select class="form-control" name="type"><option>Budget</option><option>Accounting</option><option>Tax Record</option><option>Income</option><option>Financial Plan</option></select></div>
          <div class="form-group"><label class="form-label">Date *</label><input class="form-control" type="date" name="date" value="${new Date().toISOString().slice(0, 10)}" required></div>
          <div class="form-group"><label class="form-label">Department</label><select class="form-control" name="department"><option value="">Global / All</option>${depts.map(d => `<option>${OJ_APP.esc(d['Department Name'])}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Category</label><input class="form-control" name="category" placeholder="e.g., GST, Q1 Budget, Rent"></div>
          <div class="form-group"><label class="form-label">Amount (₹) *</label><input class="form-control" type="number" step="0.01" name="amount" required></div>
          <div class="form-group"><label class="form-label">Period</label><input class="form-control" name="period" placeholder="e.g., 2026-Q4"></div>
          <div class="form-group"><label class="form-label">Tax Tag (optional)</label><input class="form-control" name="taxTag"></div>
          <div class="form-group"><label class="form-label">Reference ID</label><input class="form-control" name="referenceId"></div>
          <div class="form-group full"><label class="form-label">Particulars *</label><input class="form-control" name="particulars" required></div>
          <div class="form-group full"><label class="form-label">Remarks</label><textarea class="form-control" name="remarks"></textarea></div>
        </div>
      </form>`, [
      { label: 'Cancel', className: 'btn-secondary', onClick: () => OJ_APP.closeModal() },
      { label: 'Save Entry', className: 'btn-primary', onClick: async () => {
        const f = document.getElementById('fin-form');
        if (!f.reportValidity()) return;
        const res = await OJ_API.call('finance.save', {
          type: f.type.value, date: f.date.value, department: f.department.value,
          category: f.category.value, amount: Number(f.amount.value), period: f.period.value,
          taxTag: f.taxTag.value, referenceId: f.referenceId.value,
          particulars: f.particulars.value, remarks: f.remarks.value
        });
        if (!res.ok) return OJ_APP.toast(res.error, 'error');
        OJ_APP.closeModal();
        await OJ_APP.refreshWorkspace();
        OJ_APP.toast('Finance entry saved.', 'success');
        OJ_APP.render();
      }}
    ]);
  },

  // ------------------------------------------------------------------
  // BOOKINGS / ORDERS (from Public Storefront -> Convert to Invoice)
  // ------------------------------------------------------------------
  renderBookings(el) {
    const ws = OJ_APP.state.workspace;
    const list = ws.bookings || [];
    const newCount = list.filter(b => b['Status'] === 'New').length;
    const confirmedCount = list.filter(b => b['Status'] === 'Confirmed' || b['Status'] === 'In Progress').length;
    const canEdit = OJ_APP.can('bookings', 'edit');

    el.innerHTML = `
      <div class="grid grid-3 mb-2">
        <div class="stat-card"><div class="stat-label">Total Bookings</div><div class="stat-value">${list.length}</div></div>
        <div class="stat-card"><div class="stat-label">New (Needs Action)</div><div class="stat-value text-rose">${newCount}</div></div>
        <div class="stat-card"><div class="stat-label">Confirmed / Active</div><div class="stat-value text-emerald">${confirmedCount}</div></div>
      </div>
      <div class="table-toolbar">
        <input class="form-control" style="width:240px;" placeholder="Search ID, customer, item…" oninput="OJ_CORE.filterRows('bk-tbl', this.value)">
        <button class="btn btn-secondary btn-sm" onclick="OJ_OPS.exportBookingsCSV()">↓ Export CSV</button>
      </div>
      ${list.length ? `<div class="table-wrap"><table class="data-table" id="bk-tbl">
        <thead><tr><th>Booking ID</th><th>Date</th><th>Item (Qty)</th><th>Payment & Proof</th><th>Customer</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${list.map(b => {
          const phone = String(b['Customer Phone'] || '').replace(/\D+/g, '');
          const waNum = phone.length === 10 ? '91' + phone : phone;
          const waMsg = `Hello ${b['Customer Name']}, regarding your OJ Order ${b['Booking ID']} for ${b['Item Title']} (Qty: ${b['Quantity']}).`;
          const pv = b['Payment Verification'] || '';
          const pvBadge = pv === 'Verified' ? 'badge-emerald' : (pv === 'Rejected' ? 'badge-rose' : (pv === 'Pending Verification' ? 'badge-amber' : ''));
          const proofUrl = b['Payment Proof URL'] || '';
          return `<tr>
            <td><code>${OJ_APP.esc(b['Booking ID'])}</code>${b['Product ID'] ? `<br><span class="text-dim" style="font-size:0.7rem;">${OJ_APP.esc(b['Product ID'])}</span>` : ''}</td>
            <td>${OJ_APP.esc(b['Booking Date'])}</td>
            <td><strong>${OJ_APP.esc(b['Item Title'])}</strong> <span class="text-muted">×${OJ_APP.esc(b['Quantity'])}</span>${b['Selected Color'] || b['Selected Size'] ? `<br><span class="text-muted" style="font-size:0.72rem;">${OJ_APP.esc([b['Selected Color'], b['Selected Size']].filter(Boolean).join(' / '))}</span>` : ''}${b['Total Amount'] ? `<br><span class="text-emerald" style="font-size:0.76rem;font-weight:700;">₹${Number(b['Total Amount']).toLocaleString('en-IN')}</span>` : ''}${b['Notes'] ? `<br><span class="text-dim" style="font-size:0.72rem;">${OJ_APP.esc(b['Notes'])}</span>` : ''}</td>
            <td>
              <span style="font-size:0.78rem;display:block;">${OJ_APP.esc(b['Payment Preference'] || 'COD')}</span>
              ${b['Payment Ref'] ? `<span class="text-muted" style="font-size:0.7rem;display:block;">Ref: <code>${OJ_APP.esc(b['Payment Ref'])}</code></span>` : ''}
              ${pv && pv !== 'Not Required' ? `<span class="badge ${pvBadge}" style="margin-top:0.2rem;">${OJ_APP.esc(pv)}</span>` : ''}
              ${proofUrl ? `<br>${proofUrl.startsWith('data:') ? `<button class="btn btn-ghost btn-sm" style="margin-top:0.2rem;padding:0.15rem 0.45rem;font-size:0.7rem;" onclick="OJ_OPS.viewPaymentProof('${OJ_APP.esc(b['Booking ID'])}')">View Proof</button>` : `<a class="btn btn-ghost btn-sm" style="margin-top:0.2rem;padding:0.15rem 0.45rem;font-size:0.7rem;" href="${OJ_APP.esc(proofUrl)}" target="_blank" rel="noopener">Proof ↗</a>`}` : ''}
            </td>
            <td><strong>${OJ_APP.esc(b['Customer Name'])}</strong><br><span class="text-muted">${OJ_APP.esc(b['Customer Phone'])}</span>${b['Location'] ? `<br><span class="text-dim" style="font-size:0.7rem;">${OJ_APP.esc(b['Location'])}</span>` : ''}</td>
            <td>${canEdit ? `<select class="form-control" style="padding:0.28rem 0.45rem;font-size:0.76rem;width:auto;" onchange="OJ_OPS.updateBookingStatus('${OJ_APP.esc(b['Booking ID'])}', this.value)">
              ${['New', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'].map(s => `<option ${b['Status'] === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>` : `<span class="badge">${OJ_APP.esc(b['Status'])}</span>`}</td>
            <td class="flex gap-1 flex-wrap">
              ${canEdit && (pv === 'Pending Verification' || pv === 'Awaiting Payment') ? `<button class="btn btn-emerald btn-sm" onclick="OJ_OPS.verifyPayment('${OJ_APP.esc(b['Booking ID'])}','Verified')">Verify Pay</button><button class="btn btn-danger btn-sm" onclick="OJ_OPS.verifyPayment('${OJ_APP.esc(b['Booking ID'])}','Rejected')">Reject</button>` : ''}
              <a class="btn btn-emerald btn-sm" href="https://wa.me/${waNum}?text=${encodeURIComponent(waMsg)}" target="_blank" rel="noopener">WhatsApp</a>
              ${!b['Invoice ID'] && canEdit ? `<button class="btn btn-primary btn-sm" onclick="OJ_OPS.confirmAndAutoInvoice('${OJ_APP.esc(b['Booking ID'])}')">Confirm + Invoice</button>` : (b['Invoice URL'] ? `<a class="btn btn-secondary btn-sm" href="${OJ_APP.esc(b['Invoice URL'])}" target="_blank" rel="noopener">PDF ↗</a>` : '')}
              ${OJ_APP.can('invoices', 'add') ? `<button class="btn btn-ghost btn-sm" onclick="OJ_OPS.convertBookingToInvoice('${OJ_APP.esc(b['Booking ID'])}')">Edit Inv</button>` : ''}
            </td>
          </tr>`;
        }).join('')}</tbody>
      </table></div>` : `<div class="card empty-state"><div class="empty-icon">📋</div><h4>No customer bookings yet</h4><p>When customers tap <strong>Book / Order</strong> on any public OJ post, profile, or catalogue, their booking lands right here automatically.</p></div>`}`;
  },

  viewPaymentProof(bookingId) {
    const b = (OJ_APP.state.workspace.bookings || []).find(x => x['Booking ID'] === bookingId);
    if (!b || !b['Payment Proof URL']) return;
    OJ_APP.openModal(`Payment Proof — ${bookingId}`, `
      <div class="text-center">
        <img src="${OJ_APP.esc(b['Payment Proof URL'])}" style="max-width:100%;max-height:60vh;border-radius:10px;border:1px solid #26262a;">
        ${b['Payment Ref'] ? `<p class="text-muted mt-2 mb-0">Ref / UTR: <code>${OJ_APP.esc(b['Payment Ref'])}</code></p>` : ''}
      </div>`, [
      { label: 'Reject', className: 'btn-danger', onClick: () => { OJ_APP.closeModal(); this.verifyPayment(bookingId, 'Rejected'); } },
      { label: 'Verify Payment', className: 'btn-emerald', onClick: () => { OJ_APP.closeModal(); this.verifyPayment(bookingId, 'Verified'); } },
      { label: 'Close', className: 'btn-ghost', onClick: () => OJ_APP.closeModal() }
    ]);
  },

  async verifyPayment(bookingId, decision) {
    OJ_APP.setLoading(true);
    try {
      const res = await OJ_API.call('bookings.verifyPayment', { bookingId, decision });
      if (!res.ok) return OJ_APP.toast(res.error || 'Failed', 'error');
      await OJ_APP.refreshWorkspace();
      OJ_APP.toast(`Order ${bookingId} payment → ${decision}`, decision === 'Verified' ? 'success' : 'info');
      OJ_APP.render();
    } finally { OJ_APP.setLoading(false); }
  },

  async updateBookingStatus(bookingId, status) {
    const res = await OJ_API.call('bookings.update', { bookingId, status });
    if (!res.ok) return OJ_APP.toast(res.error, 'error');
    await OJ_APP.refreshWorkspace(true);
    OJ_APP.toast(`Booking ${bookingId} → ${status}`, 'success');
  },

  convertBookingToInvoice(bookingId) {
    const b = (OJ_APP.state.workspace.bookings || []).find(x => x['Booking ID'] === bookingId);
    if (!b) return;
    this.openInvoiceModal();
    setTimeout(() => {
      const f = document.getElementById('inv-form');
      if (!f) return;
      f.customerName.value = b['Customer Name'] || '';
      f.contactNumber.value = b['Customer Phone'] || '';
      f.customerAddress.value = b['Location'] || '';
      f.notes.value = `Booking Ref: ${b['Booking ID']}${b['Notes'] ? ' | ' + b['Notes'] : ''}`;
      const firstRow = document.querySelector('#inv-items-tbl tbody tr');
      if (firstRow) {
        firstRow.querySelector('[data-f="desc"]').value = b['Item Title'] || '';
        firstRow.querySelector('[data-f="qty"]').value = b['Quantity'] || 1;
      }
      this.recalcInvTotal();
    }, 60);
  },

  async confirmAndAutoInvoice(bookingId) {
    OJ_APP.confirm('Confirm Order & Generate Invoice PDF', `Confirm ${bookingId}, generate its invoice, save PDF into Google Drive (Invoices/<Month>/), and notify the customer?`, async () => {
      OJ_APP.setLoading(true);
      try {
        const res = await OJ_API.call('bookings.confirmAndInvoice', { bookingId });
        if (!res.ok) return OJ_APP.toast(res.error || 'Failed', 'error');
        await OJ_APP.refreshWorkspace();
        OJ_APP.toast(`Confirmed! Invoice ${res.invoice['Invoice No']} saved to Drive.`, 'success');
        OJ_APP.render();
      } finally { OJ_APP.setLoading(false); }
    });
  },

  exportBookingsCSV() {
    const list = OJ_APP.state.workspace.bookings || [];
    const cols = ['Booking ID', 'Booking Date', 'Handle', 'Profile Name', 'Item Title', 'Product ID', 'Selected Color', 'Selected Size', 'Quantity', 'Total Amount', 'Payment Preference', 'Customer Name', 'Customer Phone', 'Preferred Date', 'Location', 'Notes', 'Status', 'Invoice ID'];
    OJ_APP.exportCSV('OJ_Bookings.csv', cols, list.map(b => cols.map(c => b[c] || '')));
  },

  // ------------------------------------------------------------------
  // STOCK MOVEMENT PORTAL (Inventory Ledger + Low-Stock Alerts)
  // ------------------------------------------------------------------
  renderStockMovements(el) {
    const ws = OJ_APP.state.workspace;
    const moves = ws.stockMovements || [];
    const posts = ws.posts || [];
    const lowStock = posts.filter(p => p['Stock Qty'] !== '' && p['Stock Qty'] !== undefined && Number(p['Stock Qty']) <= 5);
    const totalIn = moves.filter(m => Number(m['Qty Change']) > 0).reduce((s, m) => s + Number(m['Qty Change']), 0);
    const totalOut = moves.filter(m => Number(m['Qty Change']) < 0).reduce((s, m) => s + Math.abs(Number(m['Qty Change'])), 0);

    el.innerHTML = `
      <div class="grid grid-3 mb-2">
        <div class="stat-card"><div class="stat-label">Stock IN (Total Units)</div><div class="stat-value text-emerald">+${totalIn}</div></div>
        <div class="stat-card"><div class="stat-label">Stock OUT (Orders / Adj.)</div><div class="stat-value text-rose">-${totalOut}</div></div>
        <div class="stat-card"><div class="stat-label">Low-Stock Alerts (≤ 5)</div><div class="stat-value">${lowStock.length}</div></div>
      </div>

      ${lowStock.length ? `<div class="notice notice-rose mb-2"><strong>Low Stock:</strong> ${lowStock.map(p => `${OJ_APP.esc(p['Title'])} (${OJ_APP.esc(p['Stock Qty'])})`).join(' · ')}</div>` : ''}

      <div class="table-toolbar">
        <div class="flex gap-1 flex-wrap">
          <input class="form-control" style="width:220px;" placeholder="Search product, ID, ref…" oninput="OJ_CORE.filterRows('stk-tbl', this.value)">
          <select class="form-control" style="width:auto;" onchange="OJ_CORE.filterRows('stk-tbl', this.value)">
            <option value="">All Types</option>
            <option>IN - Opening</option><option>IN - Restock</option><option>OUT - Order</option><option>OUT - Damage</option><option>RETURN</option><option>ADJUST</option>
          </select>
        </div>
        <div class="flex gap-1">
          <button class="btn btn-secondary btn-sm" onclick="OJ_APP.exportCSV('OJ_StockMovements.csv',['Movement ID','Timestamp','Product ID','Product Title','Type','Qty Change','Balance After','Reference ID','Performed By','Remarks'],(OJ_APP.state.workspace.stockMovements||[]).map(m=>[m['Movement ID'],m['Timestamp'],m['Product ID'],m['Product Title'],m['Movement Type'],m['Qty Change'],m['Balance After'],m['Reference ID'],m['Performed By'],m['Remarks']]))">↓ Export CSV</button>
          <button class="btn btn-primary btn-sm" onclick="OJ_OPS.openStockAdjustModal()">+ Stock In / Adjust</button>
        </div>
      </div>

      ${moves.length ? `<div class="table-wrap"><table class="data-table" id="stk-tbl">
        <thead><tr><th>Timestamp</th><th>Product ID</th><th>Product</th><th>Type</th><th>Change</th><th>Balance</th><th>Ref</th><th>By</th><th>Remarks</th></tr></thead>
        <tbody>${moves.map(m => `<tr>
          <td class="text-muted" style="white-space:nowrap;">${OJ_APP.esc(String(m['Timestamp'] || '').slice(0, 19).replace('T', ' '))}</td>
          <td><code>${OJ_APP.esc(m['Product ID'] || '—')}</code></td>
          <td><strong>${OJ_APP.esc(m['Product Title'])}</strong></td>
          <td><span class="badge ${Number(m['Qty Change']) >= 0 ? 'badge-emerald' : 'badge-rose'}">${OJ_APP.esc(m['Movement Type'])}</span></td>
          <td><strong>${Number(m['Qty Change']) >= 0 ? '+' : ''}${OJ_APP.esc(m['Qty Change'])}</strong></td>
          <td>${OJ_APP.esc(m['Balance After'])}</td>
          <td><code>${OJ_APP.esc(m['Reference ID'] || '—')}</code></td>
          <td>${OJ_APP.esc(m['Performed By'] || '—')}</td>
          <td class="text-muted">${OJ_APP.esc(m['Remarks'] || '—')}</td>
        </tr>`).join('')}</tbody>
      </table></div>` : `<div class="card empty-state"><div class="empty-icon">🔄</div><h4>No stock movements recorded yet</h4><p>Opening stock on published products, customer orders, and manual restocks automatically appear here.</p></div>`}`;
  },

  openStockAdjustModal() {
    const posts = OJ_APP.state.workspace.posts || [];
    if (!posts.length) return OJ_APP.toast('Publish at least one product first.', 'info');
    OJ_APP.openModal('Stock In / Out Adjustment', `
      <form id="stk-form">
        <div class="form-grid">
          <div class="form-group full"><label class="form-label">Product *</label>
            <select class="form-control" name="postId">${posts.map(p => `<option value="${OJ_APP.esc(p['Post ID'])}">${OJ_APP.esc(p['Product ID'] || p['Post ID'])} — ${OJ_APP.esc(p['Title'])} (Stock: ${OJ_APP.esc(p['Stock Qty'] === '' ? '∞' : p['Stock Qty'])})</option>`).join('')}</select>
          </div>
          <div class="form-group"><label class="form-label">Movement Type</label>
            <select class="form-control" name="movementType"><option>IN - Restock</option><option>RETURN</option><option>OUT - Damage</option><option>OUT - Offline Sale</option><option>ADJUST</option></select>
          </div>
          <div class="form-group"><label class="form-label">Quantity *</label><input class="form-control" type="number" name="qtyChange" required value="10"></div>
          <div class="form-group"><label class="form-label">Reference ID (Bill/Order)</label><input class="form-control" name="referenceId"></div>
          <div class="form-group"><label class="form-label">Remarks</label><input class="form-control" name="remarks" placeholder="e.g., Supplier batch received"></div>
        </div>
      </form>`, [
      { label: 'Cancel', className: 'btn-ghost', onClick: () => OJ_APP.closeModal() },
      { label: 'Save Movement', className: 'btn-primary', onClick: async () => {
        const f = document.getElementById('stk-form');
        if (!f.reportValidity()) return;
        const res = await OJ_API.call('stock.adjust', {
          postId: f.postId.value, movementType: f.movementType.value,
          qtyChange: Number(f.qtyChange.value), referenceId: f.referenceId.value, remarks: f.remarks.value
        });
        if (!res.ok) return OJ_APP.toast(res.error, 'error');
        OJ_APP.closeModal();
        await OJ_APP.refreshWorkspace();
        OJ_APP.toast(`Stock updated! New balance: ${res.balanceAfter}`, 'success');
        OJ_APP.render();
      }}
    ]);
  }
};
