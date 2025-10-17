(function() {
  'use strict';

  window.GLModules = window.GLModules || {};

  window.GLModules.sales = {
    currentView: 'list',
    entries: [],
    accounts: [],
    currentPage: 1,
    totalPages: 1,

    getStatusBadge(status) {
      // Prefer GL module's helper if available, otherwise fall back to a simple badge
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

    async renderListView(container) {
      this.currentView = 'list';

      container.innerHTML = `
        <div class="card">
          <div class="card-header">
            <h2>ขาย</h2>
            <button class="btn btn-primary" onclick="window.GLModules.sales.showCreateForm()">+ สร้างใบขาย</button>
          </div>
          <div class="card-body">
            <div id="sales-table-container"></div>
            <div id="sales-pagination-container"></div>
          </div>
        </div>
      `;

      await this.loadEntries(1);
    },

    async loadEntries(page) {
      this.currentPage = page;
      try {
        const response = await window.GLApp.api.get('/sales/entries?page=' + page);
        if (response.success && response.data) {
          this.entries = response.data.entries || [];
          this.totalPages = response.data.pagination ? response.data.pagination.total_pages : 1;
          this.renderEntriesTable();
          this.renderPagination();
        }
      } catch (error) {
        showToast('ไม่สามารถโหลดข้อมูลได้: ' + error.message, 'error');
      }
    },

    renderEntriesTable() {
      const container = document.getElementById('sales-table-container');
      if (!container) return;

      if (this.entries.length === 0) {
        container.innerHTML = '<p class="text-center text-secondary">ไม่พบข้อมูล</p>';
        return;
      }

      let html = '<div class="table-container"><table><thead><tr>' +
        '<th>เลขที่รายการ</th><th>วันที่</th><th>ลูกค้า</th><th>รายละเอียด</th>' +
        '<th class="text-right">เดบิต</th><th class="text-right">เครดิต</th><th>สถานะ</th><th class="text-center">จัดการ</th>' +
        '</tr></thead><tbody>';

      this.entries.forEach((entry) => {
        const statusBadge = this.getStatusBadge(entry.status);
        html += `<tr>` +
          `<td><strong>${entry.entry_no}</strong></td>` +
          `<td>${formatDate(entry.date)}</td>` +
          `<td>${entry.customer_name || '-'}</td>` +
          `<td>${entry.description}</td>` +
          `<td class="text-right">${formatNumber(entry.total_debit)}</td>` +
          `<td class="text-right">${formatNumber(entry.total_credit)}</td>` +
          `<td>${statusBadge}</td>` +
          `<td><div class="btn-group">` +
          `<button class="btn btn-sm btn-outline" onclick="window.GLModules.sales.viewEntry(${entry.id})">ดู</button>` +
          `${entry.status === 'draft' ? `<button class="btn btn-sm btn-success" onclick="window.GLModules.sales.postEntry(${entry.id})">บันทึก</button>` : ''}` +
          `</div></td>` +
          `</tr>`;
      });

      html += '</tbody></table></div>';
      container.innerHTML = html;
    },

    renderPagination() {
      const container = document.getElementById('sales-pagination-container');
      if (!container) return;
      if (this.totalPages <= 1) {
        container.innerHTML = '';
        return;
      }

      let html = '<div class="pagination">';
      html += `<button onclick="window.GLModules.sales.loadEntries(${this.currentPage - 1})" ${this.currentPage === 1 ? 'disabled' : ''}>ก่อนหน้า</button>`;

      for (let i = 1; i <= this.totalPages; i++) {
        if (i === 1 || i === this.totalPages || (i >= this.currentPage - 2 && i <= this.currentPage + 2)) {
          html += `<button onclick="window.GLModules.sales.loadEntries(${i})" class="${i === this.currentPage ? 'active' : ''}">${i}</button>`;
        } else if (i === this.currentPage - 3 || i === this.currentPage + 3) {
          html += '<span>...</span>';
        }
      }

      html += `<button onclick="window.GLModules.sales.loadEntries(${this.currentPage + 1})" ${this.currentPage === this.totalPages ? 'disabled' : ''}>ถัดไป</button>`;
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
        showToast('ไม่สามารถโหลดข้อมูลได้: ' + error.message, 'error');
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
        showToast('เกิดข้อผิดพลาด: ' + (error.message || error), 'error');
      }
    },

    showCreateForm() {
      const modal = new Modal({
        title: 'สร้างใบขายใหม่',
        size: 'large',
        content: this.getSaleFormHTML(),
        buttons: [
          {text: 'ยกเลิก', className: 'btn-outline', onClick: function() {modal.close();}},
          {text: 'บันทึกเป็นร่าง', className: 'btn-primary', onClick: () => {window.GLModules.sales.saveSale(false);}},
          {text: 'บันทึกและผ่านรายการ', className: 'btn-success', onClick: () => {window.GLModules.sales.saveSale(true);}}
        ]
      });
      modal.show();

      // Initialize form
      document.getElementById('sale-date').value = getTodayDate();
      this.addSaleLine();
      this.addSaleLine();
    },

    getSaleFormHTML() {
      return `
        <form id="sales-form">
          <div class="form-row">
            <div class="form-group">
              <label>วันที่ <span style="color: red;">*</span></label>
              <input type="date" id="sale-date" required>
            </div>
            <div class="form-group">
              <label>ชื่อลูกค้า <span style="color: red;">*</span></label>
              <input type="text" id="sale-customer" required>
            </div>
            <div class="form-group">
              <label>เลขที่เอกสาร</label>
              <input type="text" id="sale-document-no">
            </div>
          </div>

          <div class="form-group">
            <label>รายละเอียด <span style="color: red;">*</span></label>
            <textarea id="sale-description" rows="2" required></textarea>
          </div>

          <div style="margin: 20px 0;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
              <strong>รายการบัญชี</strong>
              <button type="button" class="btn btn-sm btn-primary" onclick="window.GLModules.sales.addSaleLine()">+ เพิ่มรายการ</button>
            </div>
            <div id="sale-lines-container"></div>

            <div style="margin-top: 16px; padding: 12px; background: #f1f5f9; border-radius: 6px;">
              <div style="display: flex; justify-content: space-between;">
                <span>รวมเดบิต:</span>
                <strong id="sale-total-debit">0.00</strong>
              </div>
              <div style="display: flex; justify-content: space-between;">
                <span>รวมเครดิต:</span>
                <strong id="sale-total-credit">0.00</strong>
              </div>
              <div style="display: flex; justify-content: space-between; margin-top: 8px; padding-top: 8px; border-top: 1px solid #cbd5e1;">
                <span>ผลต่าง:</span>
                <strong id="sale-total-diff" style="color: #ef4444;">0.00</strong>
              </div>
            </div>
          </div>
        </form>
      `;
    },

    addSaleLine() {
      const container = document.getElementById('sale-lines-container');
      const lineDiv = document.createElement('div');
      lineDiv.className = 'entry-line';
      lineDiv.style.cssText = 'display: grid; grid-template-columns: 2fr 1fr 1fr 2fr auto; gap: 8px; margin-bottom: 8px; align-items: end;';

      lineDiv.innerHTML = `
        <div class="form-group" style="margin-bottom: 0;">
          <label>บัญชี</label>
          <select class="line-account" onchange="window.GLModules.sales.calculateTotals()" required>
            <option value="">เลือกบัญชี</option>
            ${this.accounts.map(function(acc) {return '<option value="' + acc.code + '">' + acc.code + ' - ' + acc.name + '</option>';}).join('')}
          </select>
        </div>
        <div class="form-group" style="margin-bottom: 0;">
          <label>เดบิต</label>
          <input type="number" class="line-debit" step="0.01" min="0" value="0" onchange="window.GLModules.sales.onDebitChange(this)" oninput="window.GLModules.sales.calculateTotals()">
        </div>
        <div class="form-group" style="margin-bottom: 0;">
          <label>เครดิต</label>
          <input type="number" class="line-credit" step="0.01" min="0" value="0" onchange="window.GLModules.sales.onCreditChange(this)" oninput="window.GLModules.sales.calculateTotals()">
        </div>
        <div class="form-group" style="margin-bottom: 0;">
          <label>หมายเหตุ</label>
          <input type="text" class="line-memo">
        </div>
        <button type="button" class="btn btn-sm btn-danger" onclick="window.GLModules.sales.removeSaleLine(this)">ลบ</button>
      `;

      container.appendChild(lineDiv);
    },

    removeSaleLine(button) {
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
      const lines = document.querySelectorAll('#sale-lines-container .entry-line');
      let totalDebit = 0;
      let totalCredit = 0;
      lines.forEach(function(line) {
        const debit = parseFloat(line.querySelector('.line-debit').value) || 0;
        const credit = parseFloat(line.querySelector('.line-credit').value) || 0;
        totalDebit += debit;
        totalCredit += credit;
      });

      const debitEl = document.getElementById('sale-total-debit');
      const creditEl = document.getElementById('sale-total-credit');
      const diffEl = document.getElementById('sale-total-diff');

      if (debitEl) debitEl.textContent = formatNumber(totalDebit);
      if (creditEl) creditEl.textContent = formatNumber(totalCredit);
      if (diffEl) {
        diffEl.textContent = formatNumber(Math.abs(totalDebit - totalCredit));
        diffEl.style.color = Math.abs(totalDebit - totalCredit) < 0.01 ? '#10b981' : '#ef4444';
      }
    },

    async saveSale(autoPost) {
      // collect form
      const date = document.getElementById('sale-date').value;
      const customer = document.getElementById('sale-customer').value;
      const documentNo = document.getElementById('sale-document-no').value;
      const description = document.getElementById('sale-description').value;

      const lines = [];
      const lineElements = document.querySelectorAll('#sale-lines-container .entry-line');
      lineElements.forEach(function(lineEl) {
        const accountCode = lineEl.querySelector('.line-account').value;
        const debit = parseFloat(lineEl.querySelector('.line-debit').value) || 0;
        const credit = parseFloat(lineEl.querySelector('.line-credit').value) || 0;
        const memo = lineEl.querySelector('.line-memo').value;
        if (accountCode && (debit > 0 || credit > 0)) {
          lines.push({account_code: accountCode, debit: debit, credit: credit, memo: memo});
        }
      });

      if (!date || !customer || !description) {
        showToast('กรุณากรอกข้อมูลให้ครบถ้วน', 'error');
        return;
      }

      if (lines.length < 2) {
        showToast('ต้องมีรายการบัญชีอย่างน้อย 2 รายการ', 'error');
        return;
      }

      let totalDebit = 0, totalCredit = 0;
      lines.forEach(function(l) {totalDebit += l.debit; totalCredit += l.credit;});
      if (Math.abs(totalDebit - totalCredit) > 0.01) {
        showToast('ยอดเดบิตและเครดิตต้องเท่ากัน', 'error');
        return;
      }

      try {
        const payload = {date: date, module: 'sales', document_no: documentNo, description: description + ' - ลูกค้า: ' + customer, lines: lines, auto_post: autoPost};
        const response = await window.GLApp.api.post('/sales/entries', payload);
        if (response.success) {
          showToast('บันทึกใบขายสำเร็จ', 'success');
          document.querySelector('.modal-overlay').remove();
          await this.loadEntries(1);
        } else {
          showToast(response.message || 'ไม่สามารถบันทึกใบขายได้', 'error');
        }
      } catch (error) {
        showToast('เกิดข้อผิดพลาด: ' + (error.message || error), 'error');
      }
    }
  };

})();
