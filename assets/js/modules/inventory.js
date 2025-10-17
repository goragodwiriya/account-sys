// modules/inventory.js - Inventory Management Module
(function() {
  'use strict';

  window.GLModules = window.GLModules || {};

  window.GLModules.inventory = {
    currentView: 'items',
    items: [],
    movements: [],
    accounts: [],

    async init(container) {
      await this.loadAccounts();
      this.renderMenu(container);
    },

    async loadAccounts() {
      try {
        var resp = await window.GLApp.api.get('/gl/accounts?is_active=1');
        if (resp.success && resp.data) {
          this.accounts = resp.data.accounts || [];
        }
      } catch (e) {
        console.error('Failed to load accounts:', e);
      }
    },

    renderMenu(container) {
      container.innerHTML = `
        <div class="card">
          <div class="card-header">
            <h2>คลังสินค้า</h2>
          </div>
          <div class="card-body">
            <div style="display: flex; gap: 12px; margin-bottom: 20px;">
              <button class="btn btn-primary" onclick="window.GLModules.inventory.showItems()">รายการสินค้า</button>
              <button class="btn btn-outline" onclick="window.GLModules.inventory.showMovements()">เคลื่อนไหวสินค้า</button>
              <button class="btn btn-outline" onclick="window.GLModules.inventory.showStockReport()">รายงานสต็อก</button>
            </div>
            <div id="inventory-content"></div>
          </div>
        </div>
      `;
      this.showItems();
    },

    async showItems() {
      this.currentView = 'items';
      var div = document.getElementById('inventory-content');
      if (!div) return;

      div.innerHTML = '<div class="loading-spinner"><div class="spinner"></div><p>กำลังโหลด...</p></div>';

      try {
        var resp = await window.GLApp.api.get('/inventory/items');
        if (!resp.success) {
          div.innerHTML = '<p class="text-danger">' + (resp.message || 'โหลดข้อมูลไม่สำเร็จ') + '</p>';
          return;
        }

        this.items = resp.data.items || [];
        var html = '<div style="display:flex; justify-content:space-between; margin-bottom:12px;">' +
          '<h3>รายการสินค้า</h3>' +
          '<button class="btn btn-primary" onclick="window.GLModules.inventory.showItemForm()">+ เพิ่มสินค้า</button>' +
          '</div>';

        html += '<div class="table-container"><table><thead><tr>' +
          '<th>รหัส</th><th>ชื่อ</th><th>หน่วย</th><th>หมวดหมู่</th><th>สต็อก</th><th>ราคาเฉลี่ย</th><th>จัดการ</th>' +
          '</tr></thead><tbody>';

        var self = this;
        this.items.forEach(function(item) {
          html += '<tr data-id="' + item.id + '">' +
            '<td>' + item.code + '</td>' +
            '<td>' + item.name + '</td>' +
            '<td>' + item.unit + '</td>' +
            '<td>' + (item.category || '-') + '</td>' +
            '<td class="text-right">' + formatNumber(item.current_stock, 2) + '</td>' +
            '<td class="text-right">' + formatNumber(item.avg_cost, 2) + '</td>' +
            '<td><div class="btn-group">' +
            '<button class="btn btn-sm btn-outline" onclick="window.GLModules.inventory.showMovementForm(' + item.id + ')">เคลื่อนไหว</button> ' +
            '<button class="btn btn-sm btn-outline" onclick="window.GLModules.inventory.editItem(' + item.id + ')">แก้ไข</button>' +
            '</div></td></tr>';
        });

        html += '</tbody></table></div>';
        div.innerHTML = html;
      } catch (e) {
        div.innerHTML = '<p class="text-danger">' + e.message + '</p>';
      }
    },

    showItemForm(data) {
      data = data || {code: '', name: '', description: '', unit: '', category: '', cost_method: 'average', inventory_account_code: '', cogs_account_code: ''};

      var invAccountOptions = '<option value="">-- เลือกบัญชีสินค้าคงเหลือ --</option>';
      var cogsAccountOptions = '<option value="">-- เลือกบัญชีต้นทุนขาย --</option>';

      this.accounts.forEach(function(acc) {
        var invSelected = acc.code === data.inventory_account_code ? ' selected' : '';
        var cogsSelected = acc.code === data.cogs_account_code ? ' selected' : '';
        invAccountOptions += '<option value="' + acc.code + '"' + invSelected + '>' + acc.code + ' - ' + acc.name + '</option>';
        cogsAccountOptions += '<option value="' + acc.code + '"' + cogsSelected + '>' + acc.code + ' - ' + acc.name + '</option>';
      });

      var content = `
        <form id="item-form">
          <div class="form-row">
            <div class="form-group">
              <label>รหัสสินค้า <span style="color: red;">*</span></label>
              <input id="item-code" value="${data.code || ''}" required ${data.id ? 'readonly' : ''}>
            </div>
            <div class="form-group">
              <label>ชื่อสินค้า <span style="color: red;">*</span></label>
              <input id="item-name" value="${data.name || ''}" required>
            </div>
          </div>
          <div class="form-group">
            <label>คำอธิบาย</label>
            <textarea id="item-description" rows="2">${data.description || ''}</textarea>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>หน่วย <span style="color: red;">*</span></label>
              <input id="item-unit" value="${data.unit || ''}" required placeholder="ชิ้น, กก., ลัง">
            </div>
            <div class="form-group">
              <label>หมวดหมู่</label>
              <input id="item-category" value="${data.category || ''}">
            </div>
            <div class="form-group">
              <label>วิธีคำนวณต้นทุน</label>
              <select id="item-cost-method">
                <option value="average" ${data.cost_method === 'average' ? 'selected' : ''}>ราคาเฉลี่ย (Average)</option>
                <option value="fifo" ${data.cost_method === 'fifo' ? 'selected' : ''}>FIFO</option>
                <option value="lifo" ${data.cost_method === 'lifo' ? 'selected' : ''}>LIFO</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label>บัญชีสินค้าคงเหลือ <span style="color: red;">*</span></label>
            <select id="item-inv-account" required ${data.id ? 'disabled' : ''}>${invAccountOptions}</select>
          </div>
          <div class="form-group">
            <label>บัญชีต้นทุนขาย <span style="color: red;">*</span></label>
            <select id="item-cogs-account" required ${data.id ? 'disabled' : ''}>${cogsAccountOptions}</select>
          </div>
        </form>
      `;

      var self = this;
      var modal = null;

      var buttons = [
        {text: 'ยกเลิก', className: 'btn-outline', onClick: function() {if (modal) modal.close();}},
        {
          text: 'บันทึก', className: 'btn-primary', onClick: async function() {
            if (await self.saveItem(data.id)) {
              if (modal) modal.close();
            }
          }
        }
      ];

      modal = new Modal({
        title: data.id ? 'แก้ไขสินค้า' : 'เพิ่มสินค้า',
        size: 'large',
        content: content,
        buttons: buttons
      });
      modal.show();
    },

    async saveItem(id) {
      var form = document.getElementById('item-form');
      if (!form.checkValidity()) {
        form.reportValidity();
        return false;
      }

      var payload = {
        code: document.getElementById('item-code').value.trim(),
        name: document.getElementById('item-name').value.trim(),
        description: document.getElementById('item-description').value.trim(),
        unit: document.getElementById('item-unit').value.trim(),
        category: document.getElementById('item-category').value.trim(),
        cost_method: document.getElementById('item-cost-method').value,
        inventory_account_code: document.getElementById('item-inv-account').value,
        cogs_account_code: document.getElementById('item-cogs-account').value
      };

      try {
        if (id) {
          await window.GLApp.api.request('/inventory/items/' + id, {method: 'PUT', body: payload});
          showToast('แก้ไขสินค้าสำเร็จ', 'success');
        } else {
          await window.GLApp.api.request('/inventory/items', {method: 'POST', body: payload});
          showToast('เพิ่มสินค้าสำเร็จ', 'success');
        }
        await this.showItems();
        return true;
      } catch (e) {
        showToast(e.message || 'บันทึกไม่สำเร็จ', 'error');
        return false;
      }
    },

    async editItem(id) {
      try {
        var resp = await window.GLApp.api.get('/inventory/items/' + id);
        if (!resp.success) {
          showToast(resp.message || 'โหลดข้อมูลไม่สำเร็จ', 'error');
          return;
        }
        this.showItemForm(resp.data);
      } catch (e) {
        showToast(e.message || 'โหลดข้อมูลไม่สำเร็จ', 'error');
      }
    },

    showMovementForm(itemId) {
      var item = this.items.find(function(i) {return i.id == itemId;});
      if (!item) {
        showToast('ไม่พบสินค้า', 'error');
        return;
      }

      var content = `
        <form id="movement-form">
          <div class="form-group">
            <label>สินค้า</label>
            <input value="${item.code} - ${item.name}" readonly>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>วันที่ <span style="color: red;">*</span></label>
              <input type="date" id="movement-date" value="${getTodayDate()}" required>
            </div>
            <div class="form-group">
              <label>ประเภท <span style="color: red;">*</span></label>
              <select id="movement-type" required>
                <option value="in">รับเข้า (IN)</option>
                <option value="out">เบิกออก (OUT)</option>
                <option value="adjust">ปรับปรุง (ADJUST)</option>
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>จำนวน <span style="color: red;">*</span></label>
              <input type="number" id="movement-qty" step="0.01" min="0.01" required>
            </div>
            <div class="form-group">
              <label>ราคาต่อหน่วย</label>
              <input type="number" id="movement-cost" step="0.01" min="0" value="0">
            </div>
          </div>
          <div class="form-group">
            <label>หมายเหตุ</label>
            <textarea id="movement-notes" rows="2"></textarea>
          </div>
        </form>
      `;

      var self = this;
      var modal = null;

      var buttons = [
        {text: 'ยกเลิก', className: 'btn-outline', onClick: function() {if (modal) modal.close();}},
        {
          text: 'บันทึก', className: 'btn-primary', onClick: async function() {
            if (await self.saveMovement(itemId)) {
              if (modal) modal.close();
            }
          }
        }
      ];

      modal = new Modal({
        title: 'บันทึกเคลื่อนไหวสินค้า',
        size: 'large',
        content: content,
        buttons: buttons
      });
      modal.show();
    },

    async saveMovement(itemId) {
      var form = document.getElementById('movement-form');
      if (!form.checkValidity()) {
        form.reportValidity();
        return false;
      }

      var payload = {
        item_id: itemId,
        movement_date: document.getElementById('movement-date').value,
        type: document.getElementById('movement-type').value,
        quantity: parseFloat(document.getElementById('movement-qty').value),
        unit_cost: parseFloat(document.getElementById('movement-cost').value) || 0,
        notes: document.getElementById('movement-notes').value.trim()
      };

      try {
        await window.GLApp.api.post('/inventory/movements', payload);
        showToast('บันทึกเคลื่อนไหวสินค้าสำเร็จ', 'success');
        await this.showItems();
        return true;
      } catch (e) {
        showToast(e.message || 'บันทึกไม่สำเร็จ', 'error');
        return false;
      }
    },

    async showMovements() {
      this.currentView = 'movements';
      var div = document.getElementById('inventory-content');
      if (!div) return;

      div.innerHTML = '<div class="loading-spinner"><div class="spinner"></div><p>กำลังโหลด...</p></div>';

      try {
        var resp = await window.GLApp.api.get('/inventory/movements');
        if (!resp.success) {
          div.innerHTML = '<p class="text-danger">' + (resp.message || 'โหลดข้อมูลไม่สำเร็จ') + '</p>';
          return;
        }

        this.movements = resp.data.movements || [];
        var html = '<h3>เคลื่อนไหวสินค้า</h3>';
        html += '<div class="table-container"><table><thead><tr>' +
          '<th>เลขที่</th><th>วันที่</th><th>สินค้า</th><th>ประเภท</th><th>จำนวน</th><th>ราคา/หน่วย</th><th>มูลค่ารวม</th>' +
          '</tr></thead><tbody>';

        this.movements.forEach(function(m) {
          var typeBadge = m.type === 'in' ? '<span class="badge badge-success">รับเข้า</span>' :
            m.type === 'out' ? '<span class="badge badge-danger">เบิกออก</span>' :
              '<span class="badge badge-warning">ปรับปรุง</span>';
          html += '<tr>' +
            '<td>' + m.movement_no + '</td>' +
            '<td>' + formatDate(m.movement_date) + '</td>' +
            '<td>' + m.item_code + ' - ' + m.item_name + '</td>' +
            '<td>' + typeBadge + '</td>' +
            '<td class="text-right">' + formatNumber(m.quantity, 2) + '</td>' +
            '<td class="text-right">' + formatNumber(m.unit_cost, 2) + '</td>' +
            '<td class="text-right">' + formatNumber(m.total_cost, 2) + '</td>' +
            '</tr>';
        });

        html += '</tbody></table></div>';
        div.innerHTML = html;
      } catch (e) {
        div.innerHTML = '<p class="text-danger">' + e.message + '</p>';
      }
    },

    async showStockReport() {
      this.currentView = 'stock';
      var div = document.getElementById('inventory-content');
      if (!div) return;

      div.innerHTML = '<div class="loading-spinner"><div class="spinner"></div><p>กำลังโหลด...</p></div>';

      try {
        var resp = await window.GLApp.api.get('/inventory/stock-report');
        if (!resp.success) {
          div.innerHTML = '<p class="text-danger">' + (resp.message || 'โหลดข้อมูลไม่สำเร็จ') + '</p>';
          return;
        }

        var items = resp.data.items || [];
        var html = '<div style="display:flex; justify-content:space-between; margin-bottom:12px;">' +
          '<h3>รายงานสต็อกสินค้า</h3>' +
          '<button class="btn btn-outline" onclick="window.open(\'/api/v1/export/stock-report?format=csv\', \'_blank\')">Export CSV</button>' +
          '</div>';

        html += '<div class="table-container"><table><thead><tr>' +
          '<th>รหัส</th><th>ชื่อ</th><th>หน่วย</th><th>สต็อก</th><th>ราคาเฉลี่ย</th><th>มูลค่า</th>' +
          '</tr></thead><tbody>';

        var totalValue = 0;
        items.forEach(function(item) {
          totalValue += parseFloat(item.stock_value || 0);
          html += '<tr>' +
            '<td>' + item.code + '</td>' +
            '<td>' + item.name + '</td>' +
            '<td>' + item.unit + '</td>' +
            '<td class="text-right">' + formatNumber(item.stock, 2) + '</td>' +
            '<td class="text-right">' + formatNumber(item.avg_cost, 2) + '</td>' +
            '<td class="text-right">' + formatNumber(item.stock_value, 2) + '</td>' +
            '</tr>';
        });

        html += '<tr style="font-weight: bold; background: #f1f5f9;">' +
          '<td colspan="5" class="text-right">รวมมูลค่าสินค้าคงเหลือ:</td>' +
          '<td class="text-right">' + formatNumber(totalValue, 2) + '</td>' +
          '</tr>';

        html += '</tbody></table></div>';
        div.innerHTML = html;
      } catch (e) {
        div.innerHTML = '<p class="text-danger">' + e.message + '</p>';
      }
    }
  };
})();
