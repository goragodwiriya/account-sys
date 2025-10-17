// modules/settings.js - Settings/Lists module with full CRUD
(function() {
  'use strict';
  window.GLModules = window.GLModules || {};

  window.GLModules.settings = {
    accounts: [], // Cache for account dropdowns
    roles: [], // Cache for roles

    async init(container) {
      await this.loadAccountsCache();
      await this.loadRolesCache();
      this.renderMenu(container);
    },

    async loadAccountsCache() {
      try {
        var resp = await window.GLApp.api.get('/gl/accounts?is_active=1');
        if (resp.success && resp.data) {
          this.accounts = resp.data.accounts || [];
        }
      } catch (e) {
        console.error('Failed to load accounts cache:', e);
      }
    },

    async loadRolesCache() {
      try {
        var resp = await window.GLApp.api.get('/users/roles');
        if (resp.success && resp.data) {
          this.roles = resp.data.roles || [];
        }
      } catch (e) {
        console.error('Failed to load roles cache:', e);
      }
    },

    renderMenu(container) {
      container.innerHTML = `
        <div class="card">
          <div class="card-header"><h2>ตั้งค่า / รายชื่อ</h2></div>
          <div class="card-body">
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px,1fr)); gap:12px;">
              <div class="card" style="cursor:pointer;" onclick="window.GLModules.settings.showSystemSettings()">
                <div class="card-body"><h3>ตั้งค่าระบบ</h3><p class="text-secondary">การตั้งค่าทั่วไป</p></div>
              </div>
              <div class="card" style="cursor:pointer;" onclick="window.GLModules.settings.showSuppliers()">
                <div class="card-body"><h3>ซัพพลายเออร์</h3><p class="text-secondary">รายชื่อผู้ขาย</p></div>
              </div>
              <div class="card" style="cursor:pointer;" onclick="window.GLModules.settings.showCustomers()">
                <div class="card-body"><h3>ลูกค้า</h3><p class="text-secondary">รายชื่อลูกค้า</p></div>
              </div>
              <div class="card" style="cursor:pointer;" onclick="window.GLModules.settings.showAccounts()">
                <div class="card-body"><h3>บัญชี (Chart of Accounts)</h3><p class="text-secondary">รายการบัญชี</p></div>
              </div>
              <div class="card" style="cursor:pointer;" onclick="window.GLModules.settings.showUsers()">
                <div class="card-body"><h3>ผู้ใช้งาน</h3><p class="text-secondary">รายชื่อผู้ใช้งาน</p></div>
              </div>
            </div>
          </div>
        </div>
      `;
    },

    // ============================================
    // SYSTEM SETTINGS
    // ============================================
    async showSystemSettings() {
      // Show in main content area instead of modal
      var container = document.getElementById('content-area');
      if (!container) return;

      container.innerHTML = `
        <div class="card">
          <div class="card-header">
            <h2>ตั้งค่าระบบ</h2>
            <button class="btn btn-outline" onclick="window.GLModules.settings.init(document.getElementById('content-area'))">← กลับ</button>
          </div>
          <div class="card-body">
            <div style="display: flex; gap: 12px; margin-bottom: 20px; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px;">
              <button class="btn btn-primary" id="tab-basic" onclick="window.GLModules.settings.showBasicSettings()">ตั้งค่าพื้นฐาน</button>
              <button class="btn btn-outline" id="tab-advanced" onclick="window.GLModules.settings.showAdvancedSettings()">ตั้งค่าขั้นสูง</button>
              <button class="btn btn-outline" id="tab-all" onclick="window.GLModules.settings.showAllSettings()">การตั้งค่าทั้งหมด</button>
            </div>
            <div id="system-settings-content">Loading...</div>
          </div>
        </div>
      `;

      await this.loadSystemSettings();
    },

    async loadSystemSettings() {
      try {
        var resp = await window.GLApp.api.get('/settings');
        if (!resp.success) {
          return;
        }
        this.settingsData = resp.data.settings || [];
        this.settingsMap = resp.data.settings_map || {};

        // Show basic settings by default
        this.showBasicSettings();
      } catch (e) {
        console.error('Load settings error:', e);
      }
    },

    showBasicSettings() {
      this.setActiveTab('basic');
      var div = document.getElementById('system-settings-content');
      if (!div) return;

      var settingsMap = this.settingsMap || {};

      var html = '<div class="card" style="background: #f8fafc; border: 1px solid #e2e8f0; margin-bottom: 20px;">';
      html += '<div class="card-body">';
      html += '<h4 style="margin: 0 0 8px 0;">💡 คำแนะนำ</h4>';
      html += '<p style="margin: 0; color: #64748b;">ตั้งค่าข้อมูลบริษัทและการตั้งค่าบัญชีพื้นฐาน ค่าเหล่านี้จะถูกใช้ในการคำนวณภาษีและแสดงผลในรายงาน</p>';
      html += '</div></div>';

      html += '<form id="system-settings-form">';

      // Company Information
      html += '<div class="card"><div class="card-header"><h3>ข้อมูลบริษัท</h3></div><div class="card-body">';
      html += '<div class="form-row">';
      html += '<div class="form-group"><label>ชื่อบริษัท (ไทย) <span style="color: #64748b; font-size: 12px;">- แสดงในรายงาน</span></label><input id="setting-company_name" value="' + (settingsMap.company_name?.value || '') + '" placeholder="บริษัท ตัวอย่าง จำกัด"></div>';
      html += '<div class="form-group"><label>ชื่อบริษัท (อังกฤษ)</label><input id="setting-company_name_en" value="' + (settingsMap.company_name_en?.value || '') + '" placeholder="Example Company Limited"></div>';
      html += '</div>';
      html += '<div class="form-row">';
      html += '<div class="form-group"><label>เลขประจำตัวผู้เสียภาษี</label><input id="setting-tax_id" value="' + (settingsMap.tax_id?.value || '') + '" placeholder="0105558000000"></div>';
      html += '<div class="form-group"><label>โทรศัพท์</label><input id="setting-phone" value="' + (settingsMap.phone?.value || '') + '" placeholder="02-1234567"></div>';
      html += '</div>';
      html += '<div class="form-group"><label>ที่อยู่</label><textarea id="setting-address" rows="2" placeholder="999 ถ.วิภาวดีรังสิต แขวงจตุจักร เขตจตุจักร กรุงเทพฯ 10900">' + (settingsMap.address?.value || '') + '</textarea></div>';
      html += '</div></div>';

      // Accounting Settings
      html += '<div class="card"><div class="card-header"><h3>การตั้งค่าบัญชี</h3></div><div class="card-body">';
      html += '<div class="form-row">';
      html += '<div class="form-group"><label>อัตราภาษีมูลค่าเพิ่ม (VAT %) <span style="color: #64748b; font-size: 12px;">- ใช้คำนวณภาษี</span></label><input type="number" id="setting-vat_rate" step="0.01" value="' + (settingsMap.vat_rate?.value || '7') + '"></div>';
      html += '<div class="form-group"><label>อัตราภาษีหัก ณ ที่จ่าย (WHT %)</label><input type="number" id="setting-wht_rate" step="0.01" value="' + (settingsMap.wht_rate?.value || '3') + '"></div>';
      html += '<div class="form-group"><label>ทศนิยม <span style="color: #64748b; font-size: 12px;">- จำนวนตำแหน่งทศนิยม</span></label><input type="number" id="setting-decimal_places" min="0" max="4" value="' + (settingsMap.decimal_places?.value || '2') + '"></div>';
      html += '</div>';
      html += '<div class="form-row">';
      html += '<div class="form-group"><label>สกุลเงิน</label><input id="setting-currency" value="' + (settingsMap.currency?.value || 'THB') + '" placeholder="THB"></div>';
      html += '<div class="form-group"><label>เริ่มต้นปีบัญชี (MM-DD) <span style="color: #64748b; font-size: 12px;">- เช่น 01-01</span></label><input id="setting-fiscal_year_start" value="' + (settingsMap.fiscal_year_start?.value || '01-01') + '" placeholder="01-01"></div>';
      html += '</div>';
      html += '</div></div>';

      html += '<div style="margin-top: 24px; display: flex; justify-content: flex-end; gap: 8px;">';
      html += '<button type="button" class="btn btn-primary" onclick="window.GLModules.settings.saveSystemSettings()">💾 บันทึกการตั้งค่า</button>';
      html += '</div>';

      html += '</form>';

      div.innerHTML = html;
    },

    showAdvancedSettings() {
      this.setActiveTab('advanced');
      var div = document.getElementById('system-settings-content');
      if (!div) return;

      var settingsMap = this.settingsMap || {};

      var html = '<div class="card" style="background: #fef3c7; border: 1px solid #f59e0b; margin-bottom: 20px;">';
      html += '<div class="card-body">';
      html += '<h4 style="margin: 0 0 8px 0;">⚠️ คำเตือน</h4>';
      html += '<p style="margin: 0; color: #92400e;">การตั้งค่าขั้นสูงอาจส่งผลต่อประสิทธิภาพและความปลอดภัยของระบบ กรุณาเปลี่ยนแปลงเฉพาะเมื่อคุณเข้าใจผลกระทบ</p>';
      html += '</div></div>';

      html += '<form id="system-settings-form">';

      html += '<div class="card"><div class="card-header"><h3>การตั้งค่าระบบ</h3></div><div class="card-body">';
      html += '<div class="form-row">';
      html += '<div class="form-group"><label>จำนวนรายการต่อหน้า <span style="color: #64748b; font-size: 12px;">- ในตารางข้อมูล</span></label><input type="number" id="setting-items_per_page" min="10" max="100" value="' + (settingsMap.items_per_page?.value || '25') + '"><small style="color: #64748b;">แนะนำ: 25-50 รายการ</small></div>';
      html += '<div class="form-group"><label>ระยะเวลา Session (นาที) <span style="color: #64748b; font-size: 12px;">- ก่อนออกจากระบบอัตโนมัติ</span></label><input type="number" id="setting-session_timeout" min="15" max="1440" value="' + (settingsMap.session_timeout?.value || '1440') + '"><small style="color: #64748b;">แนะนำ: 1440 นาที (24 ชั่วโมง)</small></div>';
      html += '</div>';
      html += '</div></div>';

      html += '<div style="margin-top: 24px; display: flex; justify-content: flex-end; gap: 8px;">';
      html += '<button type="button" class="btn btn-primary" onclick="window.GLModules.settings.saveSystemSettings()">💾 บันทึกการตั้งค่า</button>';
      html += '</div>';

      html += '</form>';

      div.innerHTML = html;
    },

    showAllSettings() {
      this.setActiveTab('all');
      var div = document.getElementById('system-settings-content');
      if (!div) return;

      var settings = this.settingsData || [];

      var html = '<div class="card" style="background: #dbeafe; border: 1px solid #3b82f6; margin-bottom: 20px;">';
      html += '<div class="card-body">';
      html += '<h4 style="margin: 0 0 8px 0;">ℹ️ การตั้งค่าทั้งหมด</h4>';
      html += '<p style="margin: 0; color: #1e40af;">แสดงการตั้งค่าทั้งหมดในระบบ คุณสามารถเพิ่ม แก้ไข หรือลบการตั้งค่าเองได้</p>';
      html += '<p style="margin: 8px 0 0 0; color: #1e40af;"><strong>วิธีใช้งาน:</strong> เมื่อเพิ่มการตั้งค่าใหม่ คุณสามารถเรียกใช้ผ่าน API <code>/api/v1/settings/by-key/{key}</code> หรือใน code ด้วย <code>SELECT setting_value FROM system_settings WHERE setting_key = ?</code></p>';
      html += '</div></div>';

      html += '<div style="margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center;">';
      html += '<h3>รายการการตั้งค่า (' + settings.length + ')</h3>';
      html += '<button class="btn btn-primary" onclick="window.GLModules.settings.showSettingForm()">+ เพิ่มการตั้งค่าใหม่</button>';
      html += '</div>';

      html += '<div class="table-container"><table><thead><tr><th>Key</th><th>Value</th><th>คำอธิบาย</th><th>แก้ไขโดย</th><th>วันที่แก้ไข</th><th>จัดการ</th></tr></thead><tbody>';

      var self = this;
      if (settings.length === 0) {
        html += '<tr><td colspan="6" style="text-align: center; padding: 40px; color: #64748b;">ยังไม่มีการตั้งค่า คลิก "เพิ่มการตั้งค่าใหม่" เพื่อเริ่มต้น</td></tr>';
      } else {
        settings.forEach(function(s) {
          html += '<tr data-id="' + s.id + '">' +
            '<td><code style="background: #f1f5f9; padding: 2px 6px; border-radius: 3px;">' + s.setting_key + '</code></td>' +
            '<td style="max-width: 200px; overflow: hidden; text-overflow: ellipsis;">' + (s.setting_value || '-') + '</td>' +
            '<td>' + (s.description || '-') + '</td>' +
            '<td>' + (s.updated_by_name || '-') + '</td>' +
            '<td>' + (s.updated_at ? formatDate(s.updated_at) : '-') + '</td>' +
            '<td><div class="btn-group">' +
            '<button class="btn btn-sm btn-outline" onclick="window.GLModules.settings.editSetting(' + s.id + ')">แก้ไข</button> ' +
            '<button class="btn btn-sm btn-danger" onclick="window.GLModules.settings.deleteSetting(' + s.id + ')">ลบ</button>' +
            '</div></td></tr>';
        });
      }

      html += '</tbody></table></div>';

      // Usage example
      html += '<div class="card" style="margin-top: 24px; background: #f8fafc;">';
      html += '<div class="card-header"><h4>📖 ตัวอย่างการใช้งาน</h4></div>';
      html += '<div class="card-body">';
      html += '<p><strong>1. เรียกใช้ผ่าน API (JavaScript):</strong></p>';
      html += '<pre style="background: #1e293b; color: #e2e8f0; padding: 12px; border-radius: 6px; overflow-x: auto;">const resp = await window.GLApp.api.get(\'/settings/by-key/vat_rate\');\nconst vatRate = parseFloat(resp.data.setting_value);\nconsole.log(\'VAT Rate:\', vatRate); // 7</pre>';
      html += '<p style="margin-top: 16px;"><strong>2. เรียกใช้ใน PHP Backend:</strong></p>';
      html += '<pre style="background: #1e293b; color: #e2e8f0; padding: 12px; border-radius: 6px; overflow-x: auto;">$stmt = $this->db->prepare("SELECT setting_value FROM system_settings WHERE setting_key = ?");\n$stmt->execute([\'vat_rate\']);\n$vatRate = floatval($stmt->fetch()[\'setting_value\'] ?? 7);</pre>';
      html += '<p style="margin-top: 16px;"><strong>3. Bulk Update (หลายค่าพร้อมกัน):</strong></p>';
      html += '<pre style="background: #1e293b; color: #e2e8f0; padding: 12px; border-radius: 6px; overflow-x: auto;">await window.GLApp.api.post(\'/settings/bulk-update\', {\n  settings: {\n    vat_rate: \'7\',\n    wht_rate: \'3\',\n    company_name: \'บริษัท ใหม่ จำกัด\'\n  }\n});</pre>';
      html += '</div></div>';

      div.innerHTML = html;
    },

    setActiveTab(tab) {
      // Update button styles
      document.getElementById('tab-basic')?.classList.remove('btn-primary');
      document.getElementById('tab-basic')?.classList.add('btn-outline');
      document.getElementById('tab-advanced')?.classList.remove('btn-primary');
      document.getElementById('tab-advanced')?.classList.add('btn-outline');
      document.getElementById('tab-all')?.classList.remove('btn-primary');
      document.getElementById('tab-all')?.classList.add('btn-outline');

      var activeBtn = document.getElementById('tab-' + tab);
      if (activeBtn) {
        activeBtn.classList.remove('btn-outline');
        activeBtn.classList.add('btn-primary');
      }
    },

    async saveSystemSettings() {
      var settings = {};

      // Collect all visible settings
      var inputs = document.querySelectorAll('#system-settings-form input, #system-settings-form textarea');
      inputs.forEach(function(input) {
        if (input.id && input.id.startsWith('setting-')) {
          var key = input.id.replace('setting-', '');
          settings[key] = input.value.trim();
        }
      });

      if (Object.keys(settings).length === 0) {
        showToast('ไม่มีการตั้งค่าที่จะบันทึก', 'warning');
        return;
      }

      try {
        await window.GLApp.api.post('/settings/bulk-update', {settings: settings});
        showToast('✅ บันทึกการตั้งค่าเรียบร้อย', 'success');

        // Reload settings data
        var resp = await window.GLApp.api.get('/settings');
        if (resp.success) {
          this.settingsData = resp.data.settings || [];
          this.settingsMap = resp.data.settings_map || {};
        }
      } catch (e) {
        showToast('❌ ' + (e.message || 'บันทึกไม่สำเร็จ'), 'error');
      }
    },

    showSettingForm(data) {
      data = data || {setting_key: '', setting_value: '', description: ''};

      var keyExample = data.setting_key || 'email_enabled';
      var content = '<div class="card" style="background: #f8fafc; border: 1px solid #e2e8f0; margin-bottom: 16px;">';
      content += '<div class="card-body">';
      content += '<h4 style="margin: 0 0 8px 0;">💡 วิธีใช้งาน</h4>';
      content += '<p style="margin: 0; color: #64748b; font-size: 14px;">';
      content += '<strong>Key:</strong> ชื่อเฉพาะของการตั้งค่า (ใช้ snake_case เช่น email_enabled)<br>';
      content += '<strong>Value:</strong> ค่าของการตั้งค่า (เก็บเป็น string เสมอ)<br>';
      content += '<strong>คำอธิบาย:</strong> อธิบายว่าการตั้งค่านี้ใช้ทำอะไร';
      content += '</p></div></div>';

      content += '<form id="setting-form">';
      content += '<div class="form-group">';
      content += '<label>Key <span style="color: red;">*</span></label>';
      content += '<input id="setting-key" value="' + (data.setting_key || '') + '" required ' + (data.id ? 'readonly style="background: #f1f5f9;"' : '') + ' placeholder="email_enabled">';
      if (!data.id) {
        content += '<small style="color: #64748b;">ใช้ snake_case (ตัวพิมพ์เล็ก คั่นด้วย _)</small>';
      }
      content += '</div>';
      content += '<div class="form-group">';
      content += '<label>Value <span style="color: red;">*</span></label>';
      content += '<input id="setting-value" value="' + (data.setting_value || '') + '" required placeholder="true">';
      content += '<small style="color: #64748b;">ตัวอย่าง: "true", "7", "THB", "01-01"</small>';
      content += '</div>';
      content += '<div class="form-group">';
      content += '<label>คำอธิบาย</label>';
      content += '<textarea id="setting-description" rows="2" placeholder="เปิดใช้งานการส่งอีเมลแจ้งเตือน">' + (data.description || '') + '</textarea>';
      content += '</div>';
      content += '</form>';

      content += '<div class="card" style="background: #dbeafe; border: 1px solid #3b82f6; margin-top: 16px;">';
      content += '<div class="card-body">';
      content += '<h4 style="margin: 0 0 8px 0;">📖 ตัวอย่างการเรียกใช้</h4>';
      content += '<p style="margin: 0; color: #1e40af; font-size: 13px;">';
      content += '<strong>JavaScript:</strong><br>';
      content += '<code style="background: #1e293b; color: #e2e8f0; padding: 2px 6px; border-radius: 3px;">const resp = await window.GLApp.api.get(\'/settings/by-key/' + keyExample + '\');</code><br>';
      content += '<code style="background: #1e293b; color: #e2e8f0; padding: 2px 6px; border-radius: 3px;">const value = resp.data.setting_value;</code>';
      content += '</p></div></div>';

      var self = this;
      var modal = null;

      var buttons = [
        {text: 'ยกเลิก', className: 'btn-outline', onClick: function() {if (modal) modal.close();}},
        {
          text: '💾 บันทึก', className: 'btn-primary', onClick: async function() {
            if (await self.saveSetting(data.id)) {
              if (modal) modal.close();
            }
          }
        }
      ];

      modal = new Modal({
        title: data.id ? '✏️ แก้ไขการตั้งค่า' : '➕ เพิ่มการตั้งค่าใหม่',
        size: 'medium',
        content: content,
        buttons: buttons
      });
      modal.show();
    },

    async saveSetting(id) {
      var form = document.getElementById('setting-form');
      if (!form.checkValidity()) {
        form.reportValidity();
        return false;
      }

      var payload = {
        setting_key: document.getElementById('setting-key').value.trim(),
        setting_value: document.getElementById('setting-value').value.trim(),
        description: document.getElementById('setting-description').value.trim()
      };

      try {
        if (id) {
          await window.GLApp.api.request('/settings/' + id, {method: 'PUT', body: payload});
          showToast('✅ แก้ไขการตั้งค่าสำเร็จ', 'success');
        } else {
          await window.GLApp.api.request('/settings', {method: 'POST', body: payload});
          showToast('✅ เพิ่มการตั้งค่าสำเร็จ', 'success');
        }

        // Reload settings data
        var resp = await window.GLApp.api.get('/settings');
        if (resp.success) {
          this.settingsData = resp.data.settings || [];
          this.settingsMap = resp.data.settings_map || {};
          this.showAllSettings(); // Refresh the view
        }
        return true;
      } catch (e) {
        showToast('❌ ' + (e.message || 'บันทึกไม่สำเร็จ'), 'error');
        return false;
      }
    },

    async editSetting(id) {
      try {
        var resp = await window.GLApp.api.get('/settings/' + id);
        if (!resp.success) {
          showToast(resp.message || 'โหลดข้อมูลไม่สำเร็จ', 'error');
          return;
        }
        this.showSettingForm(resp.data);
      } catch (e) {
        showToast(e.message || 'โหลดข้อมูลไม่สำเร็จ', 'error');
      }
    },

    async deleteSetting(id) {
      if (!confirm('⚠️ ต้องการลบการตั้งค่านี้หรือไม่?\n\nการลบจะไม่สามารถกู้คืนได้')) return;

      try {
        await window.GLApp.api.request('/settings/' + id, {method: 'DELETE'});
        showToast('✅ ลบการตั้งค่าเรียบร้อย', 'success');

        // Reload settings data
        var resp = await window.GLApp.api.get('/settings');
        if (resp.success) {
          this.settingsData = resp.data.settings || [];
          this.settingsMap = resp.data.settings_map || {};
          this.showAllSettings(); // Refresh the view
        }
      } catch (e) {
        showToast('❌ ' + (e.message || 'ลบไม่สำเร็จ'), 'error');
      }
    },

    // ============================================
    // SUPPLIERS CRUD
    // ============================================
    async showSuppliers() {
      var modal = new Modal({
        title: 'รายชื่อซัพพลายเออร์',
        size: 'large',
        content: '<div id="settings-suppliers">Loading...</div>',
        buttons: [{text: 'ปิด', className: 'btn-outline'}]
      });
      modal.show();
      await this.loadSuppliers();
    },

    async loadSuppliers() {
      var div = document.getElementById('settings-suppliers');
      if (!div) return;
      div.innerHTML = '<div class="loading-spinner"><div class="spinner"></div><p>กำลังโหลด...</p></div>';
      try {
        var resp = await window.GLApp.api.get('/suppliers');
        if (!resp.success) {
          div.innerHTML = '<p class="text-danger">' + (resp.message || 'Load failed') + '</p>';
          return;
        }
        var rows = resp.data.suppliers || [];
        var html = '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">' +
          '<h4>รายการซัพพลายเออร์</h4>' +
          '<button class="btn btn-sm btn-primary" id="add-supplier-btn">+ เพิ่ม</button>' +
          '</div>';
        html += '<div class="table-container"><table><thead><tr><th>รหัส</th><th>ชื่อ</th><th>โทรศัพท์</th><th>อีเมล</th><th>จัดการ</th></tr></thead><tbody>';
        var self = this;
        rows.forEach(function(r) {
          html += '<tr data-id="' + r.id + '">' +
            '<td>' + r.code + '</td>' +
            '<td>' + r.name + '</td>' +
            '<td>' + (r.phone || '-') + '</td>' +
            '<td>' + (r.email || '-') + '</td>' +
            '<td><div class="btn-group">' +
            '<button class="btn btn-sm btn-outline" data-action="edit">แก้ไข</button> ' +
            '<button class="btn btn-sm btn-danger" data-action="delete">ลบ</button>' +
            '</div></td></tr>';
        });
        html += '</tbody></table></div>';
        div.innerHTML = html;

        var addBtn = document.getElementById('add-supplier-btn');
        if (addBtn) addBtn.addEventListener('click', function() {
          self.showSupplierForm();
        });
        div.querySelectorAll('button[data-action="edit"]').forEach(function(btn) {
          btn.addEventListener('click', function(e) {
            var id = e.target.closest('tr').getAttribute('data-id');
            self.editSupplier(id);
          });
        });
        div.querySelectorAll('button[data-action="delete"]').forEach(function(btn) {
          btn.addEventListener('click', function(e) {
            var id = e.target.closest('tr').getAttribute('data-id');
            if (confirm('ต้องการลบซัพพลายเออร์นี้หรือไม่?')) {
              self.deleteSupplier(id);
            }
          });
        });
      } catch (e) {
        div.innerHTML = '<p class="text-danger">' + e.message + '</p>';
      }
    },

    showSupplierForm(data) {
      data = data || {
        code: '',
        name: '',
        tax_id: '',
        address: '',
        phone: '',
        email: '',
        contact_person: '',
        credit_days: '',
        ap_account_code: ''
      };

      var apAccountOptions = '<option value="">-- เลือกบัญชีเจ้าหนี้ --</option>';
      this.accounts.forEach(function(acc) {
        var selected = acc.code === data.ap_account_code ? ' selected' : '';
        apAccountOptions += '<option value="' + acc.code + '"' + selected + '>' + acc.code + ' - ' + acc.name + '</option>';
      });

      var content = `
        <form id="supplier-form">
          <div class="form-row">
            <div class="form-group">
              <label>รหัส <span style="color: red;">*</span></label>
              <input id="supplier-code" value="${data.code || ''}" required>
            </div>
            <div class="form-group">
              <label>ชื่อ <span style="color: red;">*</span></label>
              <input id="supplier-name" value="${data.name || ''}" required>
            </div>
          </div>
          <div class="form-group">
            <label>บัญชีเจ้าหนี้ (AP) <span style="color: red;">*</span></label>
            <select id="supplier-ap-account" required>${apAccountOptions}</select>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>เลขประจำตัวผู้เสียภาษี</label>
              <input id="supplier-tax-id" value="${data.tax_id || ''}">
            </div>
            <div class="form-group">
              <label>เครดิตวัน</label>
              <input id="supplier-credit" type="number" min="0" value="${data.credit_days || ''}">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>โทรศัพท์</label>
              <input id="supplier-phone" type="tel" value="${data.phone || ''}">
            </div>
            <div class="form-group">
              <label>อีเมล</label>
              <input id="supplier-email" type="email" value="${data.email || ''}">
            </div>
          </div>
          <div class="form-group">
            <label>ที่อยู่</label>
            <textarea id="supplier-address" rows="2">${data.address || ''}</textarea>
          </div>
          <div class="form-group">
            <label>ผู้ติดต่อ</label>
            <input id="supplier-contact" value="${data.contact_person || ''}">
          </div>
        </form>
      `;

      var self = this;
      var modal = null;

      var buttons = [
        {text: 'ยกเลิก', className: 'btn-outline', onClick: function() {if (modal) modal.close();}},
        {
          text: 'บันทึก',
          className: 'btn-primary',
          onClick: async function() {
            if (await self.saveSupplier(data.id)) {
              if (modal) modal.close();
            }
          }
        }
      ];

      modal = new Modal({
        title: data.id ? 'แก้ไขซัพพลายเออร์' : 'เพิ่มซัพพลายเออร์',
        size: 'large',
        content: content,
        buttons: buttons
      });
      modal.show();
    },

    async saveSupplier(id) {
      var form = document.getElementById('supplier-form');
      if (!form.checkValidity()) {
        form.reportValidity();
        return false;
      }

      var payload = {
        code: document.getElementById('supplier-code').value.trim(),
        name: document.getElementById('supplier-name').value.trim(),
        ap_account_code: document.getElementById('supplier-ap-account').value,
        tax_id: document.getElementById('supplier-tax-id').value.trim(),
        phone: document.getElementById('supplier-phone').value.trim(),
        email: document.getElementById('supplier-email').value.trim(),
        address: document.getElementById('supplier-address').value.trim(),
        contact_person: document.getElementById('supplier-contact').value.trim(),
        credit_days: document.getElementById('supplier-credit').value
      };

      if (!payload.code || !payload.name || !payload.ap_account_code) {
        showToast('กรุณากรอกข้อมูลที่จำเป็น', 'error');
        return false;
      }

      try {
        if (id) {
          await window.GLApp.api.request('/suppliers/' + id, {method: 'PUT', body: payload});
          showToast('แก้ไขซัพพลายเออร์สำเร็จ', 'success');
        } else {
          await window.GLApp.api.request('/suppliers', {method: 'POST', body: payload});
          showToast('เพิ่มซัพพลายเออร์สำเร็จ', 'success');
        }
        await this.loadSuppliers();
        return true;
      } catch (e) {
        showToast(e.message || 'บันทึกไม่สำเร็จ', 'error');
        return false;
      }
    },

    async editSupplier(id) {
      try {
        var resp = await window.GLApp.api.get('/suppliers/' + id);
        if (!resp.success) {
          showToast(resp.message || 'โหลดข้อมูลไม่สำเร็จ', 'error');
          return;
        }
        this.showSupplierForm(resp.data);
      } catch (e) {
        showToast(e.message || 'โหลดข้อมูลไม่สำเร็จ', 'error');
      }
    },

    async deleteSupplier(id) {
      try {
        await window.GLApp.api.request('/suppliers/' + id, {method: 'DELETE'});
        showToast('ลบซัพพลายเออร์เรียบร้อย', 'success');
        await this.loadSuppliers();
      } catch (e) {
        showToast(e.message || 'ลบไม่สำเร็จ', 'error');
      }
    },

    // ============================================
    // CUSTOMERS CRUD
    // ============================================
    async showCustomers() {
      var modal = new Modal({
        title: 'รายชื่อลูกค้า',
        size: 'large',
        content: '<div id="settings-customers">Loading...</div>',
        buttons: [{text: 'ปิด', className: 'btn-outline'}]
      });
      modal.show();
      await this.loadCustomers();
    },

    async loadCustomers() {
      var div = document.getElementById('settings-customers');
      if (!div) return;
      div.innerHTML = '<div class="loading-spinner"><div class="spinner"></div><p>กำลังโหลด...</p></div>';
      try {
        var resp = await window.GLApp.api.get('/customers');
        if (!resp.success) {
          div.innerHTML = '<p class="text-danger">' + (resp.message || 'Load failed') + '</p>';
          return;
        }
        var rows = resp.data.customers || [];
        var html = '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">' +
          '<h4>รายการลูกค้า</h4>' +
          '<button class="btn btn-sm btn-primary" id="add-customer-btn">+ เพิ่ม</button>' +
          '</div>';
        html += '<div class="table-container"><table><thead><tr><th>รหัส</th><th>ชื่อ</th><th>โทรศัพท์</th><th>อีเมล</th><th>จัดการ</th></tr></thead><tbody>';
        var self = this;
        rows.forEach(function(r) {
          html += '<tr data-id="' + r.id + '">' +
            '<td>' + r.code + '</td>' +
            '<td>' + r.name + '</td>' +
            '<td>' + (r.phone || '-') + '</td>' +
            '<td>' + (r.email || '-') + '</td>' +
            '<td><div class="btn-group">' +
            '<button class="btn btn-sm btn-outline" data-action="edit">แก้ไข</button> ' +
            '<button class="btn btn-sm btn-danger" data-action="delete">ลบ</button>' +
            '</div></td></tr>';
        });
        html += '</tbody></table></div>';
        div.innerHTML = html;

        var addBtn = document.getElementById('add-customer-btn');
        if (addBtn) addBtn.addEventListener('click', function() {
          self.showCustomerForm();
        });
        div.querySelectorAll('button[data-action="edit"]').forEach(function(btn) {
          btn.addEventListener('click', function(e) {
            var id = e.target.closest('tr').getAttribute('data-id');
            self.editCustomer(id);
          });
        });
        div.querySelectorAll('button[data-action="delete"]').forEach(function(btn) {
          btn.addEventListener('click', function(e) {
            var id = e.target.closest('tr').getAttribute('data-id');
            if (confirm('ต้องการลบลูกค้านี้หรือไม่?')) {
              self.deleteCustomer(id);
            }
          });
        });
      } catch (e) {
        div.innerHTML = '<p class="text-danger">' + e.message + '</p>';
      }
    },

    showCustomerForm(data) {
      data = data || {
        code: '',
        name: '',
        tax_id: '',
        address: '',
        phone: '',
        email: '',
        contact_person: '',
        credit_limit: '',
        credit_days: '',
        ar_account_code: ''
      };

      var arAccountOptions = '<option value="">-- เลือกบัญชีลูกหนี้ --</option>';
      this.accounts.forEach(function(acc) {
        var selected = acc.code === data.ar_account_code ? ' selected' : '';
        arAccountOptions += '<option value="' + acc.code + '"' + selected + '>' + acc.code + ' - ' + acc.name + '</option>';
      });

      var content = `
        <form id="customer-form">
          <div class="form-row">
            <div class="form-group">
              <label>รหัส <span style="color: red;">*</span></label>
              <input id="customer-code" value="${data.code || ''}" required>
            </div>
            <div class="form-group">
              <label>ชื่อ <span style="color: red;">*</span></label>
              <input id="customer-name" value="${data.name || ''}" required>
            </div>
          </div>
          <div class="form-group">
            <label>บัญชีลูกหนี้ (AR) <span style="color: red;">*</span></label>
            <select id="customer-ar-account" required>${arAccountOptions}</select>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>เลขประจำตัวผู้เสียภาษี</label>
              <input id="customer-tax-id" value="${data.tax_id || ''}">
            </div>
            <div class="form-group">
              <label>วงเงินเครดิต</label>
              <input id="customer-credit-limit" type="number" min="0" step="0.01" value="${data.credit_limit || ''}">
            </div>
            <div class="form-group">
              <label>เครดิตวัน</label>
              <input id="customer-credit-days" type="number" min="0" value="${data.credit_days || ''}">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>โทรศัพท์</label>
              <input id="customer-phone" type="tel" value="${data.phone || ''}">
            </div>
            <div class="form-group">
              <label>อีเมล</label>
              <input id="customer-email" type="email" value="${data.email || ''}">
            </div>
          </div>
          <div class="form-group">
            <label>ที่อยู่</label>
            <textarea id="customer-address" rows="2">${data.address || ''}</textarea>
          </div>
          <div class="form-group">
            <label>ผู้ติดต่อ</label>
            <input id="customer-contact" value="${data.contact_person || ''}">
          </div>
        </form>
      `;

      var self = this;
      var modal = null;

      var buttons = [
        {text: 'ยกเลิก', className: 'btn-outline', onClick: function() {if (modal) modal.close();}},
        {
          text: 'บันทึก',
          className: 'btn-primary',
          onClick: async function() {
            if (await self.saveCustomer(data.id)) {
              if (modal) modal.close();
            }
          }
        }
      ];

      modal = new Modal({
        title: data.id ? 'แก้ไขลูกค้า' : 'เพิ่มลูกค้า',
        size: 'large',
        content: content,
        buttons: buttons
      });
      modal.show();
    },

    async saveCustomer(id) {
      var form = document.getElementById('customer-form');
      if (!form.checkValidity()) {
        form.reportValidity();
        return false;
      }

      var payload = {
        code: document.getElementById('customer-code').value.trim(),
        name: document.getElementById('customer-name').value.trim(),
        ar_account_code: document.getElementById('customer-ar-account').value,
        tax_id: document.getElementById('customer-tax-id').value.trim(),
        phone: document.getElementById('customer-phone').value.trim(),
        email: document.getElementById('customer-email').value.trim(),
        address: document.getElementById('customer-address').value.trim(),
        contact_person: document.getElementById('customer-contact').value.trim(),
        credit_limit: document.getElementById('customer-credit-limit').value,
        credit_days: document.getElementById('customer-credit-days').value
      };

      if (!payload.code || !payload.name || !payload.ar_account_code) {
        showToast('กรุณากรอกข้อมูลที่จำเป็น', 'error');
        return false;
      }

      try {
        if (id) {
          await window.GLApp.api.request('/customers/' + id, {method: 'PUT', body: payload});
          showToast('แก้ไขลูกค้าสำเร็จ', 'success');
        } else {
          await window.GLApp.api.request('/customers', {method: 'POST', body: payload});
          showToast('เพิ่มลูกค้าสำเร็จ', 'success');
        }
        await this.loadCustomers();
        return true;
      } catch (e) {
        showToast(e.message || 'บันทึกไม่สำเร็จ', 'error');
        return false;
      }
    },

    async editCustomer(id) {
      try {
        var resp = await window.GLApp.api.get('/customers/' + id);
        if (!resp.success) {
          showToast(resp.message || 'โหลดข้อมูลไม่สำเร็จ', 'error');
          return;
        }
        this.showCustomerForm(resp.data);
      } catch (e) {
        showToast(e.message || 'โหลดข้อมูลไม่สำเร็จ', 'error');
      }
    },

    async deleteCustomer(id) {
      try {
        await window.GLApp.api.request('/customers/' + id, {method: 'DELETE'});
        showToast('ลบลูกค้าเรียบร้อย', 'success');
        await this.loadCustomers();
      } catch (e) {
        showToast(e.message || 'ลบไม่สำเร็จ', 'error');
      }
    },

    // ============================================
    // ACCOUNTS CRUD
    // ============================================
    async showAccounts() {
      var modal = new Modal({
        title: 'บัญชี (Chart of Accounts)',
        size: 'large',
        content: '<div id="settings-accounts">Loading...</div>',
        buttons: [{text: 'ปิด', className: 'btn-outline'}]
      });
      modal.show();
      await this.loadAccounts();
    },

    async loadAccounts() {
      var div = document.getElementById('settings-accounts');
      if (!div) return;
      div.innerHTML = '<div class="loading-spinner"><div class="spinner"></div><p>กำลังโหลด...</p></div>';
      try {
        var resp = await window.GLApp.api.get('/gl/accounts');
        if (!resp.success) {
          div.innerHTML = '<p class="text-danger">' + (resp.message || 'Load failed') + '</p>';
          return;
        }
        var rows = resp.data.accounts || [];
        var html = '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">' +
          '<h4>รายการบัญชี</h4>' +
          '<button class="btn btn-sm btn-primary" id="add-account-btn">+ เพิ่ม</button>' +
          '</div>';
        html += '<div class="table-container"><table><thead><tr><th>รหัส</th><th>ชื่อ</th><th>ประเภท</th><th>ยอดคงเหลือด้าน</th><th>สถานะ</th><th>จัดการ</th></tr></thead><tbody>';
        var self = this;
        rows.forEach(function(r) {
          var statusBadge = r.is_active ? '<span class="badge badge-success">ใช้งาน</span>' : '<span class="badge badge-secondary">ไม่ใช้งาน</span>';
          var systemBadge = r.is_system ? ' <span class="badge badge-info">ระบบ</span>' : '';
          html += '<tr data-id="' + r.id + '">' +
            '<td>' + r.code + '</td>' +
            '<td>' + r.name + systemBadge + '</td>' +
            '<td>' + r.type + '</td>' +
            '<td>' + (r.balance_side || '-') + '</td>' +
            '<td>' + statusBadge + '</td>' +
            '<td><div class="btn-group">' +
            '<button class="btn btn-sm btn-outline" data-action="edit">แก้ไข</button> ';
          if (!r.is_system) {
            html += '<button class="btn btn-sm btn-danger" data-action="delete">ลบ</button>';
          }
          html += '</div></td></tr>';
        });
        html += '</tbody></table></div>';
        div.innerHTML = html;

        var addBtn = document.getElementById('add-account-btn');
        if (addBtn) addBtn.addEventListener('click', function() {
          self.showAccountForm();
        });
        div.querySelectorAll('button[data-action="edit"]').forEach(function(btn) {
          btn.addEventListener('click', function(e) {
            var id = e.target.closest('tr').getAttribute('data-id');
            self.editAccount(id);
          });
        });
        div.querySelectorAll('button[data-action="delete"]').forEach(function(btn) {
          btn.addEventListener('click', function(e) {
            var id = e.target.closest('tr').getAttribute('data-id');
            if (confirm('ต้องการลบบัญชีนี้หรือไม่?')) {
              self.deleteAccount(id);
            }
          });
        });
      } catch (e) {
        div.innerHTML = '<p class="text-danger">' + e.message + '</p>';
      }
    },

    showAccountForm(data) {
      data = data || {
        code: '',
        name: '',
        name_en: '',
        type: '',
        category: '',
        balance_side: '',
        is_active: 1
      };

      var content = `
        <form id="account-form">
          <div class="form-row">
            <div class="form-group">
              <label>รหัสบัญชี <span style="color: red;">*</span></label>
              <input id="account-code" value="${data.code || ''}" required ${data.id ? 'readonly' : ''}>
            </div>
            <div class="form-group">
              <label>ชื่อบัญชี (ไทย) <span style="color: red;">*</span></label>
              <input id="account-name" value="${data.name || ''}" required>
            </div>
          </div>
          <div class="form-group">
            <label>ชื่อบัญชี (อังกฤษ)</label>
            <input id="account-name-en" value="${data.name_en || ''}">
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>ประเภท <span style="color: red;">*</span></label>
              <select id="account-type" required>
                <option value="">-- เลือกประเภท --</option>
                <option value="asset" ${data.type === 'asset' ? 'selected' : ''}>สินทรัพย์ (Asset)</option>
                <option value="liability" ${data.type === 'liability' ? 'selected' : ''}>หนี้สิน (Liability)</option>
                <option value="equity" ${data.type === 'equity' ? 'selected' : ''}>ทุน (Equity)</option>
                <option value="revenue" ${data.type === 'revenue' ? 'selected' : ''}>รายได้ (Revenue)</option>
                <option value="expense" ${data.type === 'expense' ? 'selected' : ''}>ค่าใช้จ่าย (Expense)</option>
              </select>
            </div>
            <div class="form-group">
              <label>ยอดคงเหลือด้าน <span style="color: red;">*</span></label>
              <select id="account-balance-side" required>
                <option value="">-- เลือก --</option>
                <option value="debit" ${data.balance_side === 'debit' ? 'selected' : ''}>เดบิต (Debit)</option>
                <option value="credit" ${data.balance_side === 'credit' ? 'selected' : ''}>เครดิต (Credit)</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label>หมวดหมู่</label>
            <input id="account-category" value="${data.category || ''}" placeholder="เช่น cash, receivable, inventory">
          </div>
          <div class="form-group">
            <label>
              <input type="checkbox" id="account-active" ${data.is_active ? 'checked' : ''}>
              ใช้งาน
            </label>
          </div>
        </form>
      `;

      var self = this;
      var modal = null;

      var buttons = [
        {text: 'ยกเลิก', className: 'btn-outline', onClick: function() {if (modal) modal.close();}},
        {
          text: 'บันทึก',
          className: 'btn-primary',
          onClick: async function() {
            if (await self.saveAccount(data.id)) {
              if (modal) modal.close();
            }
          }
        }
      ];

      modal = new Modal({
        title: data.id ? 'แก้ไขบัญชี' : 'เพิ่มบัญชี',
        size: 'large',
        content: content,
        buttons: buttons
      });
      modal.show();
    },

    async saveAccount(id) {
      var form = document.getElementById('account-form');
      if (!form.checkValidity()) {
        form.reportValidity();
        return false;
      }

      var payload = {
        code: document.getElementById('account-code').value.trim(),
        name: document.getElementById('account-name').value.trim(),
        name_en: document.getElementById('account-name-en').value.trim(),
        type: document.getElementById('account-type').value,
        balance_side: document.getElementById('account-balance-side').value,
        category: document.getElementById('account-category').value.trim(),
        is_active: document.getElementById('account-active').checked ? 1 : 0
      };

      if (!payload.code || !payload.name || !payload.type || !payload.balance_side) {
        showToast('กรุณากรอกข้อมูลที่จำเป็น', 'error');
        return false;
      }

      try {
        if (id) {
          await window.GLApp.api.request('/gl/accounts/' + id, {method: 'PUT', body: payload});
          showToast('แก้ไขบัญชีสำเร็จ', 'success');
        } else {
          await window.GLApp.api.request('/gl/accounts', {method: 'POST', body: payload});
          showToast('เพิ่มบัญชีสำเร็จ', 'success');
        }
        await this.loadAccounts();
        await this.loadAccountsCache(); // Refresh cache
        return true;
      } catch (e) {
        showToast(e.message || 'บันทึกไม่สำเร็จ', 'error');
        return false;
      }
    },

    async editAccount(id) {
      try {
        var resp = await window.GLApp.api.get('/gl/accounts/' + id);
        if (!resp.success) {
          showToast(resp.message || 'โหลดข้อมูลไม่สำเร็จ', 'error');
          return;
        }
        this.showAccountForm(resp.data);
      } catch (e) {
        showToast(e.message || 'โหลดข้อมูลไม่สำเร็จ', 'error');
      }
    },

    async deleteAccount(id) {
      try {
        await window.GLApp.api.request('/gl/accounts/' + id, {method: 'DELETE'});
        showToast('ลบบัญชีเรียบร้อย', 'success');
        await this.loadAccounts();
        await this.loadAccountsCache(); // Refresh cache
      } catch (e) {
        showToast(e.message || 'ลบไม่สำเร็จ', 'error');
      }
    },

    // ============================================
    // USERS CRUD
    // ============================================
    async showUsers() {
      var modal = new Modal({
        title: 'ผู้ใช้งาน',
        size: 'large',
        content: '<div id="settings-users">Loading...</div>',
        buttons: [{text: 'ปิด', className: 'btn-outline'}]
      });
      modal.show();
      await this.loadUsers();
    },

    async loadUsers() {
      var div = document.getElementById('settings-users');
      if (!div) return;
      div.innerHTML = '<div class="loading-spinner"><div class="spinner"></div><p>กำลังโหลด...</p></div>';
      try {
        var resp = await window.GLApp.api.get('/users');
        if (!resp.success) {
          div.innerHTML = '<p class="text-danger">' + (resp.message || 'Load failed') + '</p>';
          return;
        }
        var rows = resp.data.users || [];
        var html = '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">' +
          '<h4>รายการผู้ใช้งาน</h4>' +
          '<button class="btn btn-sm btn-primary" id="add-user-btn">+ เพิ่ม</button>' +
          '</div>';
        html += '<div class="table-container"><table><thead><tr><th>ชื่อผู้ใช้</th><th>ชื่อ-นามสกุล</th><th>อีเมล</th><th>บทบาท</th><th>สถานะ</th><th>จัดการ</th></tr></thead><tbody>';
        var self = this;
        rows.forEach(function(r) {
          var statusBadge = r.is_active ? '<span class="badge badge-success">ใช้งาน</span>' : '<span class="badge badge-secondary">ไม่ใช้งาน</span>';
          html += '<tr data-id="' + r.id + '">' +
            '<td>' + r.username + '</td>' +
            '<td>' + (r.full_name || '-') + '</td>' +
            '<td>' + (r.email || '-') + '</td>' +
            '<td>' + (r.role_name || '-') + '</td>' +
            '<td>' + statusBadge + '</td>' +
            '<td><div class="btn-group">' +
            '<button class="btn btn-sm btn-outline" data-action="edit">แก้ไข</button> ' +
            '<button class="btn btn-sm btn-danger" data-action="delete">ลบ</button>' +
            '</div></td></tr>';
        });
        html += '</tbody></table></div>';
        div.innerHTML = html;

        var addBtn = document.getElementById('add-user-btn');
        if (addBtn) addBtn.addEventListener('click', function() {
          self.showUserForm();
        });
        div.querySelectorAll('button[data-action="edit"]').forEach(function(btn) {
          btn.addEventListener('click', function(e) {
            var id = e.target.closest('tr').getAttribute('data-id');
            self.editUser(id);
          });
        });
        div.querySelectorAll('button[data-action="delete"]').forEach(function(btn) {
          btn.addEventListener('click', function(e) {
            var id = e.target.closest('tr').getAttribute('data-id');
            if (confirm('ต้องการลบผู้ใช้งานนี้หรือไม่?')) {
              self.deleteUser(id);
            }
          });
        });
      } catch (e) {
        div.innerHTML = '<p class="text-danger">' + e.message + '</p>';
      }
    },

    showUserForm(data) {
      data = data || {
        username: '',
        email: '',
        full_name: '',
        role_id: '',
        is_active: 1
      };

      var roleOptions = '<option value="">-- เลือกบทบาท --</option>';
      this.roles.forEach(function(role) {
        var selected = role.id == data.role_id ? ' selected' : '';
        roleOptions += '<option value="' + role.id + '"' + selected + '>' + role.name_th + ' (' + role.name + ')</option>';
      });

      var content = `
        <form id="user-form">
          <div class="form-row">
            <div class="form-group">
              <label>ชื่อผู้ใช้ <span style="color: red;">*</span></label>
              <input id="user-username" value="${data.username || ''}" required minlength="3" ${data.id ? 'readonly' : ''}>
            </div>
            <div class="form-group">
              <label>อีเมล <span style="color: red;">*</span></label>
              <input id="user-email" type="email" value="${data.email || ''}" required>
            </div>
          </div>
          <div class="form-group">
            <label>ชื่อ-นามสกุล <span style="color: red;">*</span></label>
            <input id="user-fullname" value="${data.full_name || ''}" required>
          </div>
          <div class="form-group">
            <label>รหัสผ่าน ${data.id ? '(เว้นว่างหากไม่ต้องการเปลี่ยน)' : '<span style="color: red;">*</span>'}</label>
            <input id="user-password" type="password" ${data.id ? '' : 'required'} minlength="6" placeholder="${data.id ? 'ไม่เปลี่ยนรหัสผ่าน' : 'อย่างน้อย 6 ตัวอักษร'}">
          </div>
          <div class="form-group">
            <label>บทบาท <span style="color: red;">*</span></label>
            <select id="user-role" required>${roleOptions}</select>
          </div>
          <div class="form-group">
            <label>
              <input type="checkbox" id="user-active" ${data.is_active ? 'checked' : ''}>
              ใช้งาน
            </label>
          </div>
        </form>
      `;

      var self = this;
      var modal = null;

      var buttons = [
        {text: 'ยกเลิก', className: 'btn-outline', onClick: function() {if (modal) modal.close();}},
        {
          text: 'บันทึก',
          className: 'btn-primary',
          onClick: async function() {
            if (await self.saveUser(data.id)) {
              if (modal) modal.close();
            }
          }
        }
      ];

      modal = new Modal({
        title: data.id ? 'แก้ไขผู้ใช้งาน' : 'เพิ่มผู้ใช้งาน',
        size: 'large',
        content: content,
        buttons: buttons
      });
      modal.show();
    },

    async saveUser(id) {
      var form = document.getElementById('user-form');
      if (!form.checkValidity()) {
        form.reportValidity();
        return false;
      }

      var password = document.getElementById('user-password').value;

      // Validate password for new users
      if (!id && !password) {
        showToast('กรุณาระบุรหัสผ่าน', 'error');
        return false;
      }

      if (password && password.length < 6) {
        showToast('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร', 'error');
        return false;
      }

      var payload = {
        username: document.getElementById('user-username').value.trim(),
        email: document.getElementById('user-email').value.trim(),
        full_name: document.getElementById('user-fullname').value.trim(),
        role_id: document.getElementById('user-role').value,
        is_active: document.getElementById('user-active').checked ? 1 : 0
      };

      if (password) {
        payload.password = password;
      }

      if (!payload.username || !payload.email || !payload.full_name || !payload.role_id) {
        showToast('กรุณากรอกข้อมูลที่จำเป็น', 'error');
        return false;
      }

      try {
        if (id) {
          await window.GLApp.api.request('/users/' + id, {method: 'PUT', body: payload});
          showToast('แก้ไขผู้ใช้งานสำเร็จ', 'success');
        } else {
          await window.GLApp.api.request('/users', {method: 'POST', body: payload});
          showToast('เพิ่มผู้ใช้งานสำเร็จ', 'success');
        }
        await this.loadUsers();
        return true;
      } catch (e) {
        showToast(e.message || 'บันทึกไม่สำเร็จ', 'error');
        return false;
      }
    },

    async editUser(id) {
      try {
        var resp = await window.GLApp.api.get('/users/' + id);
        if (!resp.success) {
          showToast(resp.message || 'โหลดข้อมูลไม่สำเร็จ', 'error');
          return;
        }
        this.showUserForm(resp.data);
      } catch (e) {
        showToast(e.message || 'โหลดข้อมูลไม่สำเร็จ', 'error');
      }
    },

    async deleteUser(id) {
      try {
        await window.GLApp.api.request('/users/' + id, {method: 'DELETE'});
        showToast('ลบผู้ใช้งานเรียบร้อย', 'success');
        await this.loadUsers();
      } catch (e) {
        showToast(e.message || 'ลบไม่สำเร็จ', 'error');
      }
    }
  };
})();
