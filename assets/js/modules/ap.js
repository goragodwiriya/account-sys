(function() {
  'use strict';

  window.GLModules = window.GLModules || {};

  window.GLModules.ap = {
    currentView: 'list',
    entries: [],
    accounts: [],
    suppliers: [],
    currentPage: 1,
    totalPages: 1,

    getStatusBadge(status) {
      if (window.GLModules && window.GLModules.gl && typeof window.GLModules.gl.getStatusBadge === 'function') {
        return window.GLModules.gl.getStatusBadge(status);
      }
      const s = (status || '').toString();
      let cls = 'badge-secondary';
      if (s === 'posted') cls = 'badge-success';
      else if (s === 'draft') cls = 'badge-warning';
      return `<span class="badge ${cls}">${s || '-'}</span>`;
    },

    async init(container) {
      await this.loadAccounts();
      await this.loadSuppliers();
      await this.renderListView(container);
    },

    async loadAccounts() {
      try {
        const response = await window.GLApp.api.get('/gl/accounts?is_active=1');
        if (response.success && response.data) {
          this.accounts = response.data.accounts || [];
        }
      } catch (error) {
        console.error('Failed to load accounts:', error);
      }
    },

    async loadSuppliers() {
      try {
        const response = await window.GLApp.api.get('/suppliers');
        if (response.success && response.data) {
          this.suppliers = response.data.suppliers || [];
        }
      } catch (error) {
        console.error('Failed to load suppliers:', error);
      }
    },

    async renderListView(container) {
      this.currentView = 'list';

      container.innerHTML = `
        <div class="card">
          <div class="card-header">
            <h2>เจ้าหนี้ (AP)</h2>
            <button class="btn btn-primary" onclick="window.GLModules.ap.showCreateForm()">+ สร้างใบเจ้าหนี้</button>
          </div>
          <div class="card-body">
            <div id="ap-table-container"></div>
            <div id="ap-pagination-container"></div>
          </div>
        </div>
      `;

      await this.loadEntries(1);
    },

    async loadEntries(page) {
      this.currentPage = page;
      try {
        const response = await window.GLApp.api.get('/ap/entries?page=' + page);
        if (response.success && response.data) {
          this.entries = response.data.entries || [];
          this.totalPages = response.data.pagination ? response.data.pagination.total_pages : 1;
          this.renderEntriesTable();
          this.renderPagination();
        }
      } catch (error) {
        showToast('โหลดไม่สำเร็จ: ' + error.message, 'error');
      }
    },

    renderEntriesTable() {
      const container = document.getElementById('ap-table-container');
      if (!container) return;

      if (this.entries.length === 0) {
        container.innerHTML = '<p class="text-center text-secondary">ไม่พบข้อมูล</p>';
        return;
      }

      let html = '<div class="table-container"><table><thead><tr>' +
        '<th>เลขที่</th><th>วันที่</th><th>ผู้จำหน่าย</th><th>รายละเอียด</th>' +
        '<th class="text-right">เดบิต</th><th class="text-right">เครดิต</th><th>สถานะ</th><th class="text-center">การกระทำ</th>' +
        '</tr></thead><tbody>';

      this.entries.forEach((entry) => {
        const statusBadge = this.getStatusBadge(entry.status);
        html += `<tr>` +
          `<td><strong>${entry.entry_no}</strong></td>` +
          `<td>${formatDate(entry.date)}</td>` +
          `<td>${entry.supplier_name || '-'}</td>` +
          `<td>${entry.description}</td>` +
          `<td class="text-right">${formatNumber(entry.total_debit)}</td>` +
          `<td class="text-right">${formatNumber(entry.total_credit)}</td>` +
          `<td>${statusBadge}</td>` +
          `<td><div class="btn-group">` +
          `<button class="btn btn-sm btn-outline" onclick="window.GLModules.ap.viewEntry(${entry.id})">ดู</button>` +
          `${entry.status === 'draft' ? `<button class="btn btn-sm btn-success" onclick="window.GLModules.ap.postEntry(${entry.id})">บันทึก</button>` : ''}` +
          `</div></td>` +
          `</tr>`;
      });

      html += '</tbody></table></div>';
      container.innerHTML = html;
    },

    renderPagination() {
      const container = document.getElementById('ap-pagination-container');
      if (!container) return;
      if (this.totalPages <= 1) {
        container.innerHTML = '';
        return;
      }

      let html = '<div class="pagination">';
      html += `<button onclick="window.GLModules.ap.loadEntries(${this.currentPage - 1})" ${this.currentPage === 1 ? 'disabled' : ''}>ก่อนหน้า</button>`;

      for (let i = 1; i <= this.totalPages; i++) {
        if (i === 1 || i === this.totalPages || (i >= this.currentPage - 2 && i <= this.currentPage + 2)) {
          html += `<button onclick="window.GLModules.ap.loadEntries(${i})" class="${i === this.currentPage ? 'active' : ''}">${i}</button>`;
        } else if (i === this.currentPage - 3 || i === this.currentPage + 3) {
          html += '<span>...</span>';
        }
      }

      html += `<button onclick="window.GLModules.ap.loadEntries(${this.currentPage + 1})" ${this.currentPage === this.totalPages ? 'disabled' : ''}>ถัดไป</button>`;
      html += '</div>';
      container.innerHTML = html;
    },

    async viewEntry(id) {
      try {
        const response = await window.GLApp.api.get('/gl/entries/' + id);
        if (response.success && response.data) {
          window.GLModules.gl.showEntryModal(response.data);
        }
      } catch (error) {
        showToast('ไม่สามารถโหลดรายการ: ' + error.message, 'error');
      }
    },

    async postEntry(id) {
      if (!confirm('คุณต้องการบันทึกรายการนี้ใช่หรือไม่?')) return;
      try {
        const response = await window.GLApp.api.post('/gl/entries/' + id + '/post', {});
        if (response.success) {
          showToast('บันทึกรายการเรียบร้อยแล้ว', 'success');
          await this.loadEntries(this.currentPage || 1);
        } else {
          showToast(response.message || 'ไม่สามารถบันทึกรายการได้', 'error');
        }
      } catch (error) {
        showToast('ข้อผิดพลาด: ' + (error.message || error), 'error');
      }
    },

    showCreateForm() {
      const modal = new Modal({
        title: 'สร้างใบเจ้าหนี้',
        size: 'large',
        content: this.getFormHTML(),
        buttons: [
          {text: 'ยกเลิก', className: 'btn-outline', onClick: function() {modal.close();}},
          {text: 'บันทึกแบบร่าง', className: 'btn-primary', onClick: () => {window.GLModules.ap.saveEntry(false);}},
          {text: 'บันทึกและโพสต์', className: 'btn-success', onClick: () => {window.GLModules.ap.saveEntry(true);}}
        ]
      });
      modal.show();

      document.getElementById('entry-date').value = getTodayDate();
      // populate supplier select
      const supSel = document.getElementById('entry-supplier');
      if (supSel) {
        supSel.innerHTML = '<option value="">-- เลือกผู้จำหน่าย --</option>' + (this.suppliers.map(function(s) {return '<option value="' + s.id + '">' + (s.code ? (s.code + ' - ') : '') + s.name + '</option>';}).join(''));
      }
      this.addEntryLine();
      this.addEntryLine();
    },

    getFormHTML() {
      return `
        <form id="ap-form">
          <div class="form-row">
            <div class="form-group">
              <label>วันที่ <span style="color: red;">*</span></label>
              <input type="date" id="entry-date" required>
            </div>
            <div class="form-group">
              <label>ผู้จำหน่าย <span style="color: red;">*</span></label>
              <select id="entry-supplier" required>
                <option value="">-- เลือกผู้จำหน่าย --</option>
              </select>
            </div>
            <div class="form-group">
              <label>เลขที่เอกสาร</label>
              <input type="text" id="entry-document-no">
            </div>
          </div>

          <div class="form-group">
            <label>รายละเอียด <span style="color: red;">*</span></label>
            <textarea id="entry-description" rows="2" required></textarea>
          </div>

          <div style="margin: 20px 0;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
              <strong>รายการ</strong>
              <button type="button" class="btn btn-sm btn-primary" onclick="window.GLModules.ap.addEntryLine()">+ เพิ่มรายการ</button>
            </div>
            <div id="entry-lines-container"></div>

            <div style="margin-top: 16px; padding: 12px; background: #f1f5f9; border-radius: 6px;">
              <div style="display: flex; justify-content: space-between;">
                <span>เดบิต:</span>
                <strong id="total-debit">0.00</strong>
              </div>
              <div style="display: flex; justify-content: space-between;">
                <span>เครดิต:</span>
                <strong id="total-credit">0.00</strong>
              </div>
              <div style="display: flex; justify-content: space-between; margin-top: 8px; padding-top: 8px; border-top: 1px solid #cbd5e1;">
                <span>ผลต่าง:</span>
                <strong id="total-diff" style="color: #ef4444;">0.00</strong>
              </div>
            </div>
          </div>
        </form>
      `;
    },

    addEntryLine() {
      const container = document.getElementById('entry-lines-container');
      const lineIndex = container.children.length;

      const lineDiv = document.createElement('div');
      lineDiv.className = 'entry-line';
      lineDiv.style.cssText = 'display: grid; grid-template-columns: 2fr 1fr 1fr 2fr auto; gap: 8px; margin-bottom: 8px; align-items: end;';

      lineDiv.innerHTML = `
                <div class="form-group" style="margin-bottom: 0;">
                    <label>บัญชี</label>
                    <select class="line-account" onchange="window.GLModules.ap.calculateTotals()" required>
                        <option value="">เลือกบัญชี</option>
                        ${this.accounts.map(function(acc) {return '<option value="' + acc.code + '">' + acc.code + ' - ' + acc.name + '</option>';}).join('')}
                    </select>
                </div>
                <div class="form-group" style="margin-bottom: 0;">
                    <label>เดบิต</label>
                    <input type="number" class="line-debit" step="0.01" min="0" value="0"
                           onchange="window.GLModules.ap.onDebitChange(this)" oninput="window.GLModules.ap.calculateTotals()">
                </div>
                <div class="form-group" style="margin-bottom: 0;">
                    <label>เครดิต</label>
                    <input type="number" class="line-credit" step="0.01" min="0" value="0"
                           onchange="window.GLModules.ap.onCreditChange(this)" oninput="window.GLModules.ap.calculateTotals()">
                </div>
                <div class="form-group" style="margin-bottom: 0;">
                    <label>บันทึก</label>
                    <input type="text" class="line-memo">
                </div>
                <button type="button" class="btn btn-sm btn-danger" onclick="window.GLModules.ap.removeEntryLine(this)">ลบ</button>
            `;

      container.appendChild(lineDiv);
    },

    removeEntryLine(button) {
      button.parentElement.remove();
      this.calculateTotals();
    },

    onDebitChange(input) {
      const parent = input.parentElement.parentElement;
      const creditInput = parent.querySelector('.line-credit');
      if (parseFloat(input.value) > 0) {
        creditInput.value = '0';
        creditInput.disabled = true;
      } else {
        creditInput.disabled = false;
      }
    },

    onCreditChange(input) {
      const parent = input.parentElement.parentElement;
      const debitInput = parent.querySelector('.line-debit');
      if (parseFloat(input.value) > 0) {
        debitInput.value = '0';
        debitInput.disabled = true;
      } else {
        debitInput.disabled = false;
      }
    },

    calculateTotals() {
      const lines = document.querySelectorAll('#entry-lines-container .entry-line');
      let totalDebit = 0;
      let totalCredit = 0;
      lines.forEach(function(line) {
        const debit = parseFloat(line.querySelector('.line-debit').value) || 0;
        const credit = parseFloat(line.querySelector('.line-credit').value) || 0;
        totalDebit += debit;
        totalCredit += credit;
      });

      const debitEl = document.getElementById('total-debit');
      const creditEl = document.getElementById('total-credit');
      const diffEl = document.getElementById('total-diff');

      if (debitEl) debitEl.textContent = formatNumber(totalDebit);
      if (creditEl) creditEl.textContent = formatNumber(totalCredit);
      if (diffEl) {
        diffEl.textContent = formatNumber(Math.abs(totalDebit - totalCredit));
        diffEl.style.color = Math.abs(totalDebit - totalCredit) < 0.01 ? '#10b981' : '#ef4444';
      }
    },

    async saveEntry(autoPost) {
      const date = document.getElementById('entry-date').value;
      const supplierField = document.getElementById('entry-supplier');
      const supplier = supplierField ? supplierField.value : '';
      let supplierName = supplier;
      if (supplier && this.suppliers && this.suppliers.length) {
        const s = this.suppliers.find(function(x) {return String(x.id) === String(supplier);});
        if (s) supplierName = s.name;
      }
      const documentNo = document.getElementById('entry-document-no').value;
      const description = document.getElementById('entry-description').value;

      const lines = [];
      const lineElements = document.querySelectorAll('#entry-lines-container .entry-line');
      lineElements.forEach(function(lineEl) {
        const accountCode = lineEl.querySelector('.line-account').value;
        const debit = parseFloat(lineEl.querySelector('.line-debit').value) || 0;
        const credit = parseFloat(lineEl.querySelector('.line-credit').value) || 0;
        const memo = lineEl.querySelector('.line-memo').value;
        if (accountCode && (debit > 0 || credit > 0)) {
          lines.push({account_code: accountCode, debit: debit, credit: credit, memo: memo});
        }
      });

      if (!date || !supplier || !description) {
        showToast('กรุณากรอกข้อมูลที่จำเป็น', 'error');
        return;
      }

      if (lines.length < 2) {
        showToast('ต้องมีรายการอย่างน้อย 2 รายการ', 'error');
        return;
      }

      let totalDebit = 0, totalCredit = 0;
      lines.forEach(function(l) {totalDebit += l.debit; totalCredit += l.credit;});
      if (Math.abs(totalDebit - totalCredit) > 0.01) {
        showToast('ยอดเดบิตและเครดิตไม่ตรงกัน', 'error');
        return;
      }

      try {
        const payload = {date: date, module: 'ap', document_no: documentNo, description: description + ' - ผู้จำหน่าย: ' + supplierName, supplier_id: supplier || null, lines: lines, auto_post: autoPost};
        const response = await window.GLApp.api.post('/ap/entries', payload);
        if (response.success) {
          showToast('บันทึกรายการเจ้าหนี้เรียบร้อย', 'success');
          document.querySelector('.modal-overlay').remove();
          await this.loadEntries(1);
        } else {
          showToast(response.message || 'ไม่สามารถบันทึกได้', 'error');
        }
      } catch (error) {
        showToast('ข้อผิดพลาด: ' + (error.message || error), 'error');
      }
    }
  };

})();
