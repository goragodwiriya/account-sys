// modules/period.js - Period Closing Module
(function() {
  'use strict';

  window.GLModules = window.GLModules || {};

  window.GLModules.period = {
    periods: [],

    async init(container) {
      this.renderView(container);
      await this.loadPeriods();
    },

    renderView(container) {
      container.innerHTML = `
        <div class="card">
          <div class="card-header">
            <h2>ปิดงวดบัญชี</h2>
          </div>
          <div class="card-body">
            <div class="form-group" style="max-width: 200px;">
              <label>ปี</label>
              <select id="period-year" onchange="window.GLModules.period.loadPeriods()">
                <option value="2024">2024</option>
                <option value="2025" selected>2025</option>
                <option value="2026">2026</option>
              </select>
            </div>
            <div id="periods-list"></div>
          </div>
        </div>
      `;
    },

    async loadPeriods() {
      var year = document.getElementById('period-year').value;
      var div = document.getElementById('periods-list');
      if (!div) return;

      div.innerHTML = '<div class="loading-spinner"><div class="spinner"></div><p>กำลังโหลด...</p></div>';

      try {
        var resp = await window.GLApp.api.get('/period/periods?year=' + year);
        if (!resp.success) {
          div.innerHTML = '<p class="text-danger">' + (resp.message || 'โหลดข้อมูลไม่สำเร็จ') + '</p>';
          return;
        }

        this.periods = resp.data.periods || [];
        this.renderPeriods();
      } catch (e) {
        div.innerHTML = '<p class="text-danger">' + e.message + '</p>';
      }
    },

    renderPeriods() {
      var div = document.getElementById('periods-list');
      if (!div) return;

      var html = '<div class="table-container"><table><thead><tr>' +
        '<th>งวด</th><th>วันที่เริ่มต้น</th><th>วันที่สิ้นสุด</th><th>สถานะ</th><th>ปิดโดย</th><th>วันที่ปิด</th><th>จัดการ</th>' +
        '</tr></thead><tbody>';

      var self = this;
      this.periods.forEach(function(period) {
        var statusBadge = '';
        if (period.status === 'open') {
          statusBadge = '<span class="badge badge-success">เปิด</span>';
        } else if (period.status === 'closed') {
          statusBadge = '<span class="badge badge-warning">ปิด</span>';
        } else if (period.status === 'locked') {
          statusBadge = '<span class="badge badge-danger">ล็อค</span>';
        }

        html += '<tr>' +
          '<td>' + period.period + '</td>' +
          '<td>' + formatDate(period.start_date) + '</td>' +
          '<td>' + formatDate(period.end_date) + '</td>' +
          '<td>' + statusBadge + '</td>' +
          '<td>' + (period.closed_by_name || '-') + '</td>' +
          '<td>' + (period.closed_at ? formatDate(period.closed_at) : '-') + '</td>' +
          '<td><div class="btn-group">';

        if (period.status === 'open') {
          html += '<button class="btn btn-sm btn-primary" onclick="window.GLModules.period.closePeriod(' + period.id + ')">ปิดงวด</button>';
        } else if (period.status === 'closed') {
          html += '<button class="btn btn-sm btn-outline" onclick="window.GLModules.period.reopenPeriod(' + period.id + ')">เปิดใหม่</button> ';
          html += '<button class="btn btn-sm btn-danger" onclick="window.GLModules.period.lockPeriod(' + period.id + ')">ล็อค</button>';
        } else {
          html += '<span class="text-secondary">ล็อคแล้ว</span>';
        }

        html += '</div></td></tr>';
      });

      html += '</tbody></table></div>';

      html += '<div class="card mt-4" style="background: #fef3c7; border: 1px solid #f59e0b;">' +
        '<div class="card-body">' +
        '<h4 style="color: #92400e; margin-bottom: 8px;">⚠️ คำเตือน</h4>' +
        '<ul style="margin: 0; padding-left: 20px; color: #92400e;">' +
        '<li>การปิดงวดบัญชีจะทำการปิดบัญชีรายได้และค่าใช้จ่ายไปยังกำไรสะสม</li>' +
        '<li>ตรวจสอบให้แน่ใจว่ารายการทั้งหมดในงวดถูกบันทึกแล้ว</li>' +
        '<li>สามารถเปิดงวดใหม่ได้หากยังไม่ล็อค</li>' +
        '<li>เมื่อล็อคแล้วจะไม่สามารถแก้ไขได้</li>' +
        '</ul>' +
        '</div></div>';

      div.innerHTML = html;
    },

    async closePeriod(periodId) {
      if (!confirm('คุณต้องการปิดงวดบัญชีนี้ใช่หรือไม่?\n\nระบบจะทำการ:\n- ตรวจสอบรายการร่าง\n- ปิดบัญชีรายได้และค่าใช้จ่าย\n- โอนกำไร/ขาดทุนไปกำไรสะสม')) {
        return;
      }

      try {
        var resp = await window.GLApp.api.post('/period/close', {period_id: periodId});
        if (resp.success) {
          var netIncome = resp.data.net_income || 0;
          var message = 'ปิดงวดบัญชีเรียบร้อย\n';
          if (netIncome > 0) {
            message += 'กำไรสุทธิ: ' + formatNumber(netIncome, 2) + ' บาท';
          } else if (netIncome < 0) {
            message += 'ขาดทุนสุทธิ: ' + formatNumber(Math.abs(netIncome), 2) + ' บาท';
          }
          showToast(message, 'success');
          await this.loadPeriods();
        }
      } catch (e) {
        showToast(e.message || 'ปิดงวดไม่สำเร็จ', 'error');
      }
    },

    async reopenPeriod(periodId) {
      if (!confirm('คุณต้องการเปิดงวดบัญชีนี้ใหม่ใช่หรือไม่?\n\nระบบจะทำการ:\n- ยกเลิกรายการปิดบัญชี\n- เปิดให้แก้ไขรายการได้')) {
        return;
      }

      try {
        await window.GLApp.api.post('/period/reopen', {period_id: periodId});
        showToast('เปิดงวดบัญชีใหม่เรียบร้อย', 'success');
        await this.loadPeriods();
      } catch (e) {
        showToast(e.message || 'เปิดงวดไม่สำเร็จ', 'error');
      }
    },

    async lockPeriod(periodId) {
      if (!confirm('คุณต้องการล็อคงวดบัญชีนี้ใช่หรือไม่?\n\n⚠️ เมื่อล็อคแล้วจะไม่สามารถแก้ไขหรือเปิดใหม่ได้')) {
        return;
      }

      try {
        await window.GLApp.api.post('/period/lock', {period_id: periodId});
        showToast('ล็อคงวดบัญชีเรียบร้อย', 'success');
        await this.loadPeriods();
      } catch (e) {
        showToast(e.message || 'ล็อคงวดไม่สำเร็จ', 'error');
      }
    }
  };
})();
