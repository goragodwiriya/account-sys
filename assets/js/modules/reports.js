// modules/reports.js - Reports Module
// No ES modules

(function() {
  'use strict';

  window.GLModules = window.GLModules || {};

  window.GLModules.reports = {
    async init(container) {
      this.renderMenu(container);
    },

    renderMenu(container) {
      container.innerHTML = `
                <div class="card">
                    <div class="card-header">
                        <h2>รายงาน</h2>
                    </div>
                    <div class="card-body">
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 16px;">
                            <div class="card" style="cursor: pointer;" onclick="window.GLModules.reports.showTrialBalance()">
                                <div class="card-body">
                                    <h3 style="color: var(--primary-color); margin-bottom: 8px;">งบทดลอง</h3>
                                    <p class="text-secondary">Trial Balance Report</p>
                                </div>
                            </div>

                            <div class="card" style="cursor: pointer;" onclick="window.GLModules.reports.showBalanceSheet()">
                                <div class="card-body">
                                    <h3 style="color: var(--primary-color); margin-bottom: 8px;">งบดุล</h3>
                                    <p class="text-secondary">Balance Sheet</p>
                                </div>
                            </div>

                            <div class="card" style="cursor: pointer;" onclick="window.GLModules.reports.showIncomeStatement()">
                                <div class="card-body">
                                    <h3 style="color: var(--primary-color); margin-bottom: 8px;">งบกำไรขาดทุน</h3>
                                    <p class="text-secondary">Income Statement</p>
                                </div>
                            </div>

                            <div class="card" style="cursor: pointer;" onclick="window.GLModules.reports.showGLReport()">
                                <div class="card-body">
                                    <h3 style="color: var(--primary-color); margin-bottom: 8px;">รายงานบัญชีแยกประเภท</h3>
                                    <p class="text-secondary">General Ledger Report</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
    },

    showTrialBalance() {
      var modal = new Modal({
        title: 'งบทดลอง (Trial Balance)',
        size: 'large',
        content: `
                    <div class="form-row">
                        <div class="form-group">
                            <label>วันที่เริ่มต้น</label>
                            <input type="date" id="tb-start-date" value="${this.getFirstDayOfMonth()}">
                        </div>
                        <div class="form-group">
                            <label>วันที่สิ้นสุด</label>
                            <input type="date" id="tb-end-date" value="${getTodayDate()}">
                        </div>
                    </div>
                    <div id="trial-balance-result"></div>
                `,
        buttons: [
          {text: 'ปิด', className: 'btn-outline'},
          {
            text: 'แสดงรายงาน', className: 'btn-primary', onClick: function() {
              window.GLModules.reports.loadTrialBalance();
            }
          }
        ]
      });
      modal.show();
    },

    async loadTrialBalance() {
      var startDate = document.getElementById('tb-start-date').value;
      var endDate = document.getElementById('tb-end-date').value;
      var resultDiv = document.getElementById('trial-balance-result');

      if (!startDate || !endDate) {
        showToast('กรุณาระบุวันที่', 'error');
        return;
      }

      resultDiv.innerHTML = '<div class="loading-spinner"><div class="spinner"></div><p>กำลังโหลด...</p></div>';

      try {
        var response = await window.GLApp.api.get('/gl/trial-balance?start_date=' + startDate + '&end_date=' + endDate);

        if (response.success && response.data) {
          this.renderTrialBalance(response.data, startDate, endDate);
        }
      } catch (error) {
        resultDiv.innerHTML = '<p class="text-danger">เกิดข้อผิดพลาด: ' + error.message + '</p>';
      }
    },

    renderTrialBalance(data, startDate, endDate) {
      var resultDiv = document.getElementById('trial-balance-result');
      var accounts = data.accounts || [];
      var totals = data.totals || {debit: 0, credit: 0};

      var html = `
                <div style="margin-top: 24px; padding: 20px; background: white; border: 1px solid #e2e8f0; border-radius: 6px;">
                    <div style="text-align: center; margin-bottom: 20px;">
                        <h3>งบทดลอง</h3>
                        <p>ระหว่างวันที่ ${formatDate(startDate)} ถึง ${formatDate(endDate)}</p>
                        <div style="margin-top: 12px;">
                            <button class="btn btn-sm btn-outline" onclick="window.open('/api/v1/export/trial-balance?format=csv&start_date=${startDate}&end_date=${endDate}', '_blank')">Export CSV</button>
                            <button class="btn btn-sm btn-outline" onclick="window.open('/api/v1/export/trial-balance?format=excel&start_date=${startDate}&end_date=${endDate}', '_blank')">Export Excel</button>
                        </div>
                    </div>

                    <table style="width: 100%; font-size: 14px;">
                        <thead>
                            <tr style="background: #f1f5f9;">
                                <th style="padding: 12px; text-align: left; border: 1px solid #e2e8f0;">รหัสบัญชี</th>
                                <th style="padding: 12px; text-align: left; border: 1px solid #e2e8f0;">ชื่อบัญชี</th>
                                <th style="padding: 12px; text-align: right; border: 1px solid #e2e8f0;">เดบิต</th>
                                <th style="padding: 12px; text-align: right; border: 1px solid #e2e8f0;">เครดิต</th>
                            </tr>
                        </thead>
                        <tbody>
            `;

      accounts.forEach(function(account) {
        html += `
                    <tr>
                        <td style="padding: 8px; border: 1px solid #e2e8f0;">${account.code}</td>
                        <td style="padding: 8px; border: 1px solid #e2e8f0;">${account.name}</td>
                        <td style="padding: 8px; border: 1px solid #e2e8f0; text-align: right;">${formatNumber(account.debit_balance || 0)}</td>
                        <td style="padding: 8px; border: 1px solid #e2e8f0; text-align: right;">${formatNumber(account.credit_balance || 0)}</td>
                    </tr>
                `;
      });

      html += `
                        </tbody>
                        <tfoot>
                            <tr style="font-weight: bold; background: #f8fafc;">
                                <td colspan="2" style="padding: 12px; border: 1px solid #e2e8f0; text-align: right;">รวม:</td>
                                <td style="padding: 12px; border: 1px solid #e2e8f0; text-align: right;">${formatNumber(totals.debit)}</td>
                                <td style="padding: 12px; border: 1px solid #e2e8f0; text-align: right;">${formatNumber(totals.credit)}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            `;

      resultDiv.innerHTML = html;
    },

    showBalanceSheet() {
      var modal = new Modal({
        title: 'งบดุล (Balance Sheet)',
        size: 'large',
        content: `
                    <div class="form-group">
                        <label>ณ วันที่</label>
                        <input type="date" id="bs-date" value="${getTodayDate()}">
                    </div>
                    <div id="balance-sheet-result"></div>
                `,
        buttons: [
          {text: 'ปิด', className: 'btn-outline'},
          {
            text: 'แสดงรายงาน', className: 'btn-primary', onClick: function() {
              window.GLModules.reports.loadBalanceSheet();
            }
          }
        ]
      });
      modal.show();
    },

    async loadBalanceSheet() {
      var asOfDate = document.getElementById('bs-date').value;
      var resultDiv = document.getElementById('balance-sheet-result');

      if (!asOfDate) {
        showToast('กรุณาระบุวันที่', 'error');
        return;
      }

      resultDiv.innerHTML = '<div class="loading-spinner"><div class="spinner"></div><p>กำลังโหลด...</p></div>';

      try {
        var response = await window.GLApp.api.get('/reports/balance-sheet?as_of_date=' + asOfDate);

        if (response.success && response.data) {
          this.renderBalanceSheet(response.data);
        }
      } catch (error) {
        resultDiv.innerHTML = '<p class="text-danger">เกิดข้อผิดพลาด: ' + error.message + '</p>';
      }
    },

    renderBalanceSheet(data) {
      var resultDiv = document.getElementById('balance-sheet-result');
      var assets = data.assets || [];
      var liabilities = data.liabilities || [];
      var equity = data.equity || [];
      var totals = data.totals || {assets: 0, liabilities: 0, equity: 0};

      var html = `
                <div style="margin-top: 24px; padding: 20px; background: white; border: 1px solid #e2e8f0; border-radius: 6px;">
                    <div style="text-align: center; margin-bottom: 20px;">
                        <h3>งบดุล</h3>
                        <p>ณ วันที่ ${formatDate(data.as_of_date)}</p>
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                        <div>
                            <h4 style="margin-bottom: 12px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">สินทรัพย์</h4>
                            ${this.renderBalanceSheetSection(assets)}
                            <div style="margin-top: 12px; padding: 12px; background: #f1f5f9; font-weight: bold;">
                                รวมสินทรัพย์: <span style="float: right;">${formatNumber(totals.assets)}</span>
                            </div>
                        </div>

                        <div>
                            <h4 style="margin-bottom: 12px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">หนี้สินและส่วนของเจ้าของ</h4>

                            <h5 style="margin-top: 16px; margin-bottom: 8px;">หนี้สิน</h5>
                            ${this.renderBalanceSheetSection(liabilities)}
                            <div style="margin-top: 8px; padding: 8px; background: #f8fafc;">
                                รวมหนี้สิน: <span style="float: right;">${formatNumber(totals.liabilities)}</span>
                            </div>

                            <h5 style="margin-top: 16px; margin-bottom: 8px;">ส่วนของเจ้าของ</h5>
                            ${this.renderBalanceSheetSection(equity)}
                            <div style="margin-top: 8px; padding: 8px; background: #f8fafc;">
                                รวมส่วนของเจ้าของ: <span style="float: right;">${formatNumber(totals.equity)}</span>
                            </div>

                            <div style="margin-top: 12px; padding: 12px; background: #f1f5f9; font-weight: bold;">
                                รวมหนี้สินและส่วนของเจ้าของ: <span style="float: right;">${formatNumber(totals.liabilities + totals.equity)}</span>
                            </div>
                        </div>
                    </div>
                </div>
            `;

      resultDiv.innerHTML = html;
    },

    renderBalanceSheetSection(accounts) {
      if (accounts.length === 0) {
        return '<p class="text-secondary" style="font-size: 14px; padding: 8px;">-</p>';
      }

      var html = '<div style="font-size: 14px;">';
      accounts.forEach(function(account) {
        html += `
                    <div style="padding: 6px 0; display: flex; justify-content: space-between;">
                        <span>${account.name}</span>
                        <span>${formatNumber(account.balance)}</span>
                    </div>
                `;
      });
      html += '</div>';
      return html;
    },

    showIncomeStatement() {
      var modal = new Modal({
        title: 'งบกำไรขาดทุน (Income Statement)',
        size: 'large',
        content: `
                    <div class="form-row">
                        <div class="form-group">
                            <label>วันที่เริ่มต้น</label>
                            <input type="date" id="is-start-date" value="${this.getFirstDayOfMonth()}">
                        </div>
                        <div class="form-group">
                            <label>วันที่สิ้นสุด</label>
                            <input type="date" id="is-end-date" value="${getTodayDate()}">
                        </div>
                    </div>
                    <div id="income-statement-result"></div>
                `,
        buttons: [
          {text: 'ปิด', className: 'btn-outline'},
          {
            text: 'แสดงรายงาน', className: 'btn-primary', onClick: function() {
              window.GLModules.reports.loadIncomeStatement();
            }
          }
        ]
      });
      modal.show();
    },

    async loadIncomeStatement() {
      var startDate = document.getElementById('is-start-date').value;
      var endDate = document.getElementById('is-end-date').value;
      var resultDiv = document.getElementById('income-statement-result');

      if (!startDate || !endDate) {
        showToast('กรุณาระบุวันที่', 'error');
        return;
      }

      resultDiv.innerHTML = '<div class="loading-spinner"><div class="spinner"></div><p>กำลังโหลด...</p></div>';

      try {
        var response = await window.GLApp.api.get('/reports/income-statement?start_date=' + startDate + '&end_date=' + endDate);

        if (response.success && response.data) {
          this.renderIncomeStatement(response.data);
        }
      } catch (error) {
        resultDiv.innerHTML = '<p class="text-danger">เกิดข้อผิดพลาด: ' + error.message + '</p>';
      }
    },

    renderIncomeStatement(data) {
      var resultDiv = document.getElementById('income-statement-result');
      var revenue = data.revenue || [];
      var expenses = data.expenses || [];
      var totals = data.totals || {revenue: 0, expenses: 0, net_income: 0};

      var html = `
                <div style="margin-top: 24px; padding: 20px; background: white; border: 1px solid #e2e8f0; border-radius: 6px;">
                    <div style="text-align: center; margin-bottom: 20px;">
                        <h3>งบกำไรขาดทุน</h3>
                        <p>สำหรับงวดระหว่างวันที่ ${formatDate(data.start_date)} ถึง ${formatDate(data.end_date)}</p>
                    </div>

                    <div style="font-size: 14px;">
                        <h4 style="margin-bottom: 12px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">รายได้</h4>
                        ${this.renderIncomeSection(revenue)}
                        <div style="margin-top: 8px; padding: 12px; background: #f1f5f9; font-weight: bold;">
                            รวมรายได้: <span style="float: right;">${formatNumber(totals.revenue)}</span>
                        </div>

                        <h4 style="margin: 24px 0 12px 0; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0;">ค่าใช้จ่าย</h4>
                        ${this.renderIncomeSection(expenses)}
                        <div style="margin-top: 8px; padding: 12px; background: #f1f5f9; font-weight: bold;">
                            รวมค่าใช้จ่าย: <span style="float: right;">${formatNumber(totals.expenses)}</span>
                        </div>

                        <div style="margin-top: 24px; padding: 16px; background: ${totals.net_income >= 0 ? '#d1fae5' : '#fee2e2'}; font-weight: bold; font-size: 16px;">
                            ${totals.net_income >= 0 ? 'กำไรสุทธิ' : 'ขาดทุนสุทธิ'}:
                            <span style="float: right; color: ${totals.net_income >= 0 ? '#065f46' : '#991b1b'};">
                                ${formatNumber(Math.abs(totals.net_income))}
                            </span>
                        </div>
                    </div>
                </div>
            `;

      resultDiv.innerHTML = html;
    },

    renderIncomeSection(accounts) {
      if (accounts.length === 0) {
        return '<p class="text-secondary" style="padding: 8px;">-</p>';
      }

      var html = '<div>';
      accounts.forEach(function(account) {
        html += `
                    <div style="padding: 6px 0; display: flex; justify-content: space-between;">
                        <span>${account.name}</span>
                        <span>${formatNumber(account.amount)}</span>
                    </div>
                `;
      });
      html += '</div>';
      return html;
    },

    showGLReport() {
      var modal = new Modal({
        title: 'บัญชีแยกประเภท (General Ledger)',
        size: 'large',
        content: `
                    <div class="form-row">
            <div class="form-group">
              <label>รหัสบัญชี</label>
              <select id="gl-account" style="width:100%; padding:8px;"><option value="">กำลังโหลดรายการบัญชี...</option></select>
            </div>
                        <div class="form-group">
                            <label>วันที่เริ่มต้น</label>
                            <input type="date" id="gl-start-date" value="${this.getFirstDayOfMonth()}">
                        </div>
                        <div class="form-group">
                            <label>วันที่สิ้นสุด</label>
                            <input type="date" id="gl-end-date" value="${getTodayDate()}">
                        </div>
                    </div>
                    <div id="gl-report-result"></div>
                `,
        buttons: [
          {text: 'ปิด', className: 'btn-outline'},
          {text: 'แสดงรายงาน', className: 'btn-primary', onClick: function() {window.GLModules.reports.loadGLReport();}}
        ]
      });
      modal.show();
      // Load account list into the select so user can choose
      this.loadGLAccounts();
    },

    async loadGLReport() {
      var account = document.getElementById('gl-account').value.trim();
      var start = document.getElementById('gl-start-date').value;
      var end = document.getElementById('gl-end-date').value;
      var resultDiv = document.getElementById('gl-report-result');

      if (!account || !start || !end) {
        showToast('กรุณาระบุข้อมูลให้ครบ', 'error');
        return;
      }

      resultDiv.innerHTML = '<div class="loading-spinner"><div class="spinner"></div><p>กำลังโหลด...</p></div>';
      try {
        var response = await window.GLApp.api.get('/reports/gl/' + encodeURIComponent(account) + '?start_date=' + start + '&end_date=' + end);
        if (!response.success) {
          resultDiv.innerHTML = '<p class="text-danger">' + (response.message || 'Load failed') + '</p>';
          return;
        }

        var lines = response.data.lines || [];
        var html = `<div style="margin-top:12px;"><table style="width:100%; font-size:14px;"><thead><tr><th>วันที่</th><th>เลขที่เอกสาร</th><th>คำอธิบาย</th><th class="text-right">เดบิต</th><th class="text-right">เครดิต</th><th class="text-right">ยอดสะสม</th></tr></thead><tbody>`;
        lines.forEach(function(l) {
          html += `<tr><td>${formatDate(l.date)}</td><td>${l.entry_no}</td><td>${l.description || l.supplier_name || ''}</td><td style="text-align:right;">${formatNumber(l.debit)}</td><td style="text-align:right;">${formatNumber(l.credit)}</td><td style="text-align:right;">${formatNumber(l.running_balance)}</td></tr>`;
        });
        html += `</tbody></table></div>`;
        resultDiv.innerHTML = html;
      } catch (err) {
        resultDiv.innerHTML = '<p class="text-danger">เกิดข้อผิดพลาด: ' + err.message + '</p>';
      }
    },

    async loadGLAccounts() {
      var sel = document.getElementById('gl-account');
      if (!sel) return;
      try {
        var resp = await window.GLApp.api.get('/gl/accounts?is_active=1');
        if (!resp.success) {
          sel.innerHTML = '<option value="">ไม่สามารถโหลดบัญชีได้</option>';
          return;
        }
        var accounts = resp.data.accounts || [];
        var html = '<option value="">-- เลือกรหัสบัญชี --</option>';
        accounts.forEach(function(a) {
          html += '<option value="' + a.code + '">' + a.code + ' - ' + a.name + '</option>';
        });
        sel.innerHTML = html;
      } catch (err) {
        sel.innerHTML = '<option value="">โหลดบัญชีผิดพลาด</option>';
      }
    },

    getFirstDayOfMonth() {
      var today = new Date();
      var firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
      return formatDateInput(firstDay);
    }
  };

})();