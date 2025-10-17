// modules/gl.js - General Ledger Module
// No ES modules - using namespace pattern

(function() {
  'use strict';

  window.GLModules = window.GLModules || {};

  window.GLModules.gl = {
    currentView: 'list',
    entries: [],
    accounts: [],
    currentPage: 1,
    totalPages: 1,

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
                        <h2>รายการบัญชีแยกประเภท</h2>
                        <button class="btn btn-primary" onclick="window.GLModules.gl.showCreateForm()">
                            <span>+ สร้างรายการใหม่</span>
                        </button>
                    </div>
                    <div class="card-body">
                        <div class="form-row mb-3">
                            <div class="form-group">
                                <label>วันที่เริ่มต้น</label>
                                <input type="date" id="filter-date-from" class="form-control">
                            </div>
                            <div class="form-group">
                                <label>วันที่สิ้นสุด</label>
                                <input type="date" id="filter-date-to" class="form-control">
                            </div>
                            <div class="form-group">
                                <label>โมดูล</label>
                                <select id="filter-module" class="form-control">
                                    <option value="">ทั้งหมด</option>
                                    <option value="gl">GL</option>
                                    <option value="sales">Sales</option>
                                    <option value="purchase">Purchase</option>
                                    <option value="ar">AR</option>
                                    <option value="ap">AP</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label>สถานะ</label>
                                <select id="filter-status" class="form-control">
                                    <option value="">ทั้งหมด</option>
                                    <option value="draft">ฉบับร่าง</option>
                                    <option value="posted" selected>บันทึกแล้ว</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label>&nbsp;</label>
                                <button class="btn btn-primary" onclick="window.GLModules.gl.loadEntries(1)" style="width: 100%;">ค้นหา</button>
                            </div>
                        </div>

                        <div id="entries-table-container"></div>
                        <div id="pagination-container"></div>
                    </div>
                </div>
            `;

      await this.loadEntries(1);
    },

    async loadEntries(page) {
      this.currentPage = page;

      const dateFrom = document.getElementById('filter-date-from').value;
      const dateTo = document.getElementById('filter-date-to').value;
      const module = document.getElementById('filter-module').value;
      const status = document.getElementById('filter-status').value;

      let queryParams = '?page=' + page;
      if (dateFrom) queryParams += '&date_from=' + dateFrom;
      if (dateTo) queryParams += '&date_to=' + dateTo;
      if (module) queryParams += '&module=' + module;
      if (status) queryParams += '&status=' + status;

      try {
        const response = await window.GLApp.api.get('/gl/entries' + queryParams);
        if (response.success && response.data) {
          this.entries = response.data.entries || [];
          this.totalPages = response.data.pagination.total_pages;
          this.renderEntriesTable();
          this.renderPagination();
        }
      } catch (error) {
        showToast('ไม่สามารถโหลดข้อมูลได้: ' + error.message, 'error');
      }
    },

    renderEntriesTable() {
      const container = document.getElementById('entries-table-container');

      if (this.entries.length === 0) {
        container.innerHTML = '<p class="text-center text-secondary">ไม่พบข้อมูล</p>';
        return;
      }

      let html = `
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>เลขที่รายการ</th>
                                <th>วันที่</th>
                                <th>โมดูล</th>
                                <th>เอกสารอ้างอิง</th>
                                <th>รายละเอียด</th>
                                <th class="text-right">เดบิต</th>
                                <th class="text-right">เครดิต</th>
                                <th>สถานะ</th>
                                <th class="text-center">จัดการ</th>
                            </tr>
                        </thead>
                        <tbody>
            `;

      this.entries.forEach((entry) => {
        const statusBadge = this.getStatusBadge(entry.status);
        html += `
                    <tr>
                        <td><strong>${entry.entry_no}</strong></td>
                        <td>${formatDate(entry.date)}</td>
                        <td><span class="badge badge-info">${entry.module.toUpperCase()}</span></td>
                        <td>${entry.document_no || '-'}</td>
                        <td>${entry.description}</td>
                        <td class="text-right">${formatNumber(entry.total_debit)}</td>
                        <td class="text-right">${formatNumber(entry.total_credit)}</td>
                        <td>${statusBadge}</td>
                        <td class="text-center">
                            <button class="btn btn-sm btn-outline" onclick="window.GLModules.gl.viewEntry(${entry.id})">ดู</button>
                            ${entry.status === 'draft' ?
            `<button class="btn btn-sm btn-success" onclick="window.GLModules.gl.postEntry(${entry.id})">บันทึก</button>` : ''}
                        </td>
                    </tr>
                `;
      });

      html += '</tbody></table></div>';
      container.innerHTML = html;
    },

    renderPagination() {
      const container = document.getElementById('pagination-container');

      if (this.totalPages <= 1) {
        container.innerHTML = '';
        return;
      }

      let html = '<div class="pagination">';

      html += `<button onclick="window.GLModules.gl.loadEntries(${this.currentPage - 1})"
                     ${this.currentPage === 1 ? 'disabled' : ''}>ก่อนหน้า</button>`;

      for (let i = 1; i <= this.totalPages; i++) {
        if (i === 1 || i === this.totalPages || (i >= this.currentPage - 2 && i <= this.currentPage + 2)) {
          html += `<button onclick="window.GLModules.gl.loadEntries(${i})"
                             class="${i === this.currentPage ? 'active' : ''}">${i}</button>`;
        } else if (i === this.currentPage - 3 || i === this.currentPage + 3) {
          html += '<span>...</span>';
        }
      }

      html += `<button onclick="window.GLModules.gl.loadEntries(${this.currentPage + 1})"
                     ${this.currentPage === this.totalPages ? 'disabled' : ''}>ถัดไป</button>`;

      html += '</div>';
      container.innerHTML = html;
    },

    async viewEntry(id) {
      try {
        const response = await window.GLApp.api.get('/gl/entries/' + id);
        if (response.success && response.data) {
          this.showEntryModal(response.data);
        }
      } catch (error) {
        showToast('ไม่สามารถโหลดข้อมูลได้: ' + error.message, 'error');
      }
    },

    showEntryModal(entry) {
      let linesHtml = '<table style="width: 100%; margin-top: 16px;"><thead><tr><th>รหัสบัญชี</th><th>ชื่อบัญชี</th><th class="text-right">เดบิต</th><th class="text-right">เครดิต</th><th>หมายเหตุ</th></tr></thead><tbody>';

      entry.lines.forEach(function(line) {
        linesHtml += `
                    <tr>
                        <td>${line.account_code}</td>
                        <td>${line.account_name}</td>
                        <td class="text-right">${formatNumber(line.debit)}</td>
                        <td class="text-right">${formatNumber(line.credit)}</td>
                        <td>${line.memo || '-'}</td>
                    </tr>
                `;
      });

      linesHtml += '</tbody></table>';

      const modal = new Modal({
        title: 'รายละเอียดรายการบัญชี',
        content: `
                    <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px;">
                        <div><strong>เลขที่รายการ:</strong> ${entry.entry_no}</div>
                        <div><strong>วันที่:</strong> ${formatDate(entry.date)}</div>
                        <div><strong>โมดูล:</strong> ${entry.module}</div>
                        <div><strong>เอกสารอ้างอิง:</strong> ${entry.document_no || '-'}</div>
                        <div><strong>สถานะ:</strong> ${this.getStatusBadge(entry.status)}</div>
                        <div><strong>ผู้สร้าง:</strong> ${entry.created_by_name}</div>
                    </div>
                    <div style="margin-top: 16px;"><strong>รายละเอียด:</strong> ${entry.description}</div>
                    ${linesHtml}
                `,
        buttons: [
          {text: 'ปิด', className: 'btn-outline'},
          {text: 'พิมพ์', className: 'btn-primary', onClick: () => {window.GLModules.gl.printEntry(entry.id);}}
        ]
      });
      modal.show();
    },

    printEntry(id) {
      // Open a new window with print-friendly HTML for the entry
      this.viewEntry(id).then(() => {
        // viewEntry will call showEntryModal which sets up current data; instead fetch directly
      }).catch(() => {});

      // Fetch entry details directly
      window.GLApp.api.get('/gl/entries/' + id).then((resp) => {
        if (!resp.success || !resp.data) {
          showToast('ไม่สามารถโหลดข้อมูลสำหรับพิมพ์ได้', 'error');
          return;
        }

        const entry = resp.data;
        let html = `<!doctype html><html><head><meta charset="utf-8"><title>ใบเสร็จ/ใบกำกับ - ${entry.entry_no}</title>`;
        html += '<style>body{font-family: Arial, Helvetica, sans-serif; padding:20px;} .header{display:flex;justify-content:space-between;align-items:center;} table{width:100%;border-collapse:collapse;margin-top:16px;} th,td{border:1px solid #ddd;padding:8px;text-align:left;} .text-right{text-align:right;}</style>';
        html += `</head><body>`;
        html += `<div class="header"><div><h2>ใบเสร็จ/ใบกำกับ</h2><div>เลขที่: ${entry.entry_no}</div><div>วันที่: ${formatDate(entry.date)}</div></div><div><strong>โมดูล:</strong> ${entry.module}</div></div>`;
        html += `<div style="margin-top:12px;"><strong>รายละเอียด:</strong> ${entry.description || '-'}</div>`;
        html += `<table><thead><tr><th>ลำดับ</th><th>รหัสบัญชี</th><th>ชื่อบัญชี</th><th class="text-right">เดบิต</th><th class="text-right">เครดิต</th></tr></thead><tbody>`;

        entry.lines.forEach(function(line, idx) {
          html += `<tr><td>${idx + 1}</td><td>${line.account_code}</td><td>${line.account_name || ''}</td><td class="text-right">${formatNumber(line.debit)}</td><td class="text-right">${formatNumber(line.credit)}</td></tr>`;
        });

        html += `</tbody></table>`;
        html += `<div style="margin-top:12px;text-align:right;"><strong>รวมเดบิต: ${formatNumber(entry.total_debit || entry.lines.reduce((s, l) => s + parseFloat(l.debit || 0), 0))}</strong><br>`;
        html += `<strong>รวมเครดิต: ${formatNumber(entry.total_credit || entry.lines.reduce((s, l) => s + parseFloat(l.credit || 0), 0))}</strong></div>`;
        html += `<div style="margin-top:24px;">ผู้บันทึก: ${entry.created_by_name || '-'}</div>`;
        html += `<script>window.onload=function(){window.print();};</script></body></html>`;

        const w = window.open('', '_blank');
        w.document.open();
        w.document.write(html);
        w.document.close();
      }).catch((err) => {
        showToast('ไม่สามารถโหลดข้อมูลสำหรับพิมพ์ได้: ' + (err.message || err), 'error');
      });
    },

    showCreateForm() {
      const modal = new Modal({
        title: 'สร้างรายการบัญชีใหม่',
        size: 'large',
        content: this.getEntryFormHTML(),
        buttons: [
          {text: 'ยกเลิก', className: 'btn-outline', onClick: function() {modal.close();}},
          {
            text: 'บันทึกร่าง', className: 'btn-primary', onClick: function() {
              window.GLModules.gl.saveEntry(false);
            }
          },
          {
            text: 'บันทึกและผ่านรายการ', className: 'btn-success', onClick: function() {
              window.GLModules.gl.saveEntry(true);
            }
          }
        ]
      });
      modal.show();

      // Initialize form
      document.getElementById('entry-date').value = getTodayDate();
      this.addEntryLine();
      this.addEntryLine();
    },

    getEntryFormHTML() {
      return `
                <form id="gl-entry-form">
                    <div class="form-row">
                        <div class="form-group">
                            <label>วันที่ <span style="color: red;">*</span></label>
                            <input type="date" id="entry-date" required>
                        </div>
                        <div class="form-group">
                            <label>โมดูล <span style="color: red;">*</span></label>
                            <select id="entry-module" required>
                                <option value="gl">GL</option>
                                <option value="sales">Sales</option>
                                <option value="purchase">Purchase</option>
                                <option value="ar">AR</option>
                                <option value="ap">AP</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>เอกสารอ้างอิง</label>
                            <input type="text" id="entry-document-no">
                        </div>
                    </div>

                    <div class="form-group">
                        <label>รายละเอียด <span style="color: red;">*</span></label>
                        <textarea id="entry-description" rows="2" required></textarea>
                    </div>

                    <div style="margin: 20px 0;">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                            <strong>รายการบัญชี</strong>
                            <button type="button" class="btn btn-sm btn-primary" onclick="window.GLModules.gl.addEntryLine()">+ เพิ่มรายการ</button>
                        </div>
                        <div id="entry-lines-container"></div>

                        <div style="margin-top: 16px; padding: 12px; background: #f1f5f9; border-radius: 6px;">
                            <div style="display: flex; justify-content: space-between;">
                                <span>รวมเดบิต:</span>
                                <strong id="total-debit">0.00</strong>
                            </div>
                            <div style="display: flex; justify-content: space-between;">
                                <span>รวมเครดิต:</span>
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
                    <select class="line-account" onchange="window.GLModules.gl.calculateTotals()" required>
                        <option value="">เลือกบัญชี</option>
                        ${this.accounts.map(function(acc) {
        return '<option value="' + acc.code + '">' + acc.code + ' - ' + acc.name + '</option>';
      }).join('')}
                    </select>
                </div>
                <div class="form-group" style="margin-bottom: 0;">
                    <label>เดบิต</label>
                    <input type="number" class="line-debit" step="0.01" min="0" value="0"
                           onchange="window.GLModules.gl.onDebitChange(this)" oninput="window.GLModules.gl.calculateTotals()">
                </div>
                <div class="form-group" style="margin-bottom: 0;">
                    <label>เครดิต</label>
                    <input type="number" class="line-credit" step="0.01" min="0" value="0"
                           onchange="window.GLModules.gl.onCreditChange(this)" oninput="window.GLModules.gl.calculateTotals()">
                </div>
                <div class="form-group" style="margin-bottom: 0;">
                    <label>หมายเหตุ</label>
                    <input type="text" class="line-memo">
                </div>
                <button type="button" class="btn btn-sm btn-danger" onclick="window.GLModules.gl.removeEntryLine(this)">ลบ</button>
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
      const lines = document.querySelectorAll('.entry-line');
      let totalDebit = 0;
      let totalCredit = 0;

      lines.forEach(function(line) {
        const debit = parseFloat(line.querySelector('.line-debit').value) || 0;
        const credit = parseFloat(line.querySelector('.line-credit').value) || 0;
        totalDebit += debit;
        totalCredit += credit;
      });

      document.getElementById('total-debit').textContent = formatNumber(totalDebit);
      document.getElementById('total-credit').textContent = formatNumber(totalCredit);

      const diff = totalDebit - totalCredit;
      const diffEl = document.getElementById('total-diff');
      diffEl.textContent = formatNumber(Math.abs(diff));
      diffEl.style.color = Math.abs(diff) < 0.01 ? '#10b981' : '#ef4444';
    },

    async saveEntry(autoPost) {
      const date = document.getElementById('entry-date').value;
      const module = document.getElementById('entry-module').value;
      const documentNo = document.getElementById('entry-document-no').value;
      const description = document.getElementById('entry-description').value;

      // Collect lines
      const lines = [];
      const lineElements = document.querySelectorAll('.entry-line');

      lineElements.forEach(function(lineEl) {
        const accountCode = lineEl.querySelector('.line-account').value;
        const debit = parseFloat(lineEl.querySelector('.line-debit').value) || 0;
        const credit = parseFloat(lineEl.querySelector('.line-credit').value) || 0;
        const memo = lineEl.querySelector('.line-memo').value;

        if (accountCode && (debit > 0 || credit > 0)) {
          lines.push({
            account_code: accountCode,
            debit: debit,
            credit: credit,
            memo: memo
          });
        }
      });

      // Validate
      if (!date || !module || !description) {
        showToast('กรุณากรอกข้อมูลให้ครบถ้วน', 'error');
        return;
      }

      if (lines.length < 2) {
        showToast('ต้องมีรายการบัญชีอย่างน้อย 2 รายการ', 'error');
        return;
      }

      // Calculate totals
      let totalDebit = 0;
      let totalCredit = 0;
      lines.forEach(function(line) {
        totalDebit += line.debit;
        totalCredit += line.credit;
      });

      if (Math.abs(totalDebit - totalCredit) > 0.01) {
        showToast('ยอดเดบิตและเครดิตต้องเท่ากัน', 'error');
        return;
      }

      try {
        const payload = {
          date: date,
          module: module,
          document_no: documentNo,
          description: description,
          lines: lines,
          auto_post: autoPost
        };

        const response = await window.GLApp.api.post('/gl/entries', payload);

        if (response.success) {
          showToast('บันทึกรายการสำเร็จ', 'success');
          document.querySelector('.modal-overlay').remove();
          await window.GLModules.gl.loadEntries(1);
        }
      } catch (error) {
        showToast('เกิดข้อผิดพลาด: ' + error.message, 'error');
      }
    },

    async postEntry(id) {
      if (!confirm('คุณต้องการบันทึกรายการนี้ใช่หรือไม่?')) {
        return;
      }

      try {
        const response = await window.GLApp.api.post('/gl/entries/' + id + '/post', {});
        if (response.success) {
          showToast('บันทึกรายการเรียบร้อยแล้ว', 'success');
          // Reload current entries page to reflect status change
          await this.loadEntries(this.currentPage || 1);
        } else {
          showToast(response.message || 'ไม่สามารถบันทึกรายการได้', 'error');
        }
      } catch (error) {
        showToast('เกิดข้อผิดพลาด: ' + (error.message || error), 'error');
      }
    },

    // Local helper: status badge renderer (uses global if available)
    getStatusBadge(status) {
      if (typeof window.getStatusBadge === 'function') {
        return window.getStatusBadge(status);
      }
      switch ((status || '').toString()) {
        case 'draft':
          return '<span class="badge badge-warning">ฉบับร่าง</span>';
        case 'posted':
        case 'post':
          return '<span class="badge badge-success">บันทึกแล้ว</span>';
        case 'void':
          return '<span class="badge badge-danger">ยกเลิก</span>';
        default:
          return '<span class="badge badge-secondary">' + (status || '-') + '</span>';
      }
    }
  };

})();