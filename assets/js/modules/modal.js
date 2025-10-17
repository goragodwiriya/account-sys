// components/modal.js - Modal Component
// No ES modules

(function() {
  'use strict';

  window.Modal = function(options) {
    this.options = options || {};
    this.title = this.options.title || 'Modal';
    this.content = this.options.content || '';
    this.buttons = this.options.buttons || [];
    this.size = this.options.size || 'medium'; // small, medium, large
    this.overlay = null;
    this.modal = null;
  };

  window.Modal.prototype.show = function() {
    var self = this;

    // Create overlay
    this.overlay = document.createElement('div');
    this.overlay.className = 'modal-overlay';
    this.overlay.addEventListener('click', function(e) {
      if (e.target === self.overlay) {
        self.close();
      }
    });

    // Create modal
    this.modal = document.createElement('div');
    this.modal.className = 'modal';

    // Set size
    var width = '600px';
    if (this.size === 'small') width = '400px';
    if (this.size === 'large') width = '900px';
    this.modal.style.width = width;

    // Modal header
    var header = document.createElement('div');
    header.className = 'modal-header';
    header.innerHTML = `
            <h3>${this.title}</h3>
            <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">&times;</button>
        `;

    // Modal body
    var body = document.createElement('div');
    body.className = 'modal-body';
    body.innerHTML = this.content;

    // Modal footer
    var footer = document.createElement('div');
    footer.className = 'modal-footer';

    if (this.buttons.length === 0) {
      footer.innerHTML = '<button class="btn btn-outline" onclick="this.closest(\'.modal-overlay\').remove()">ปิด</button>';
    } else {
      this.buttons.forEach(function(btn) {
        var button = document.createElement('button');
        button.className = 'btn ' + (btn.className || 'btn-outline');
        button.textContent = btn.text || 'Button';

        if (btn.onClick) {
          button.addEventListener('click', btn.onClick);
        } else {
          button.addEventListener('click', function() {
            self.close();
          });
        }

        footer.appendChild(button);
      });
    }

    this.modal.appendChild(header);
    this.modal.appendChild(body);
    this.modal.appendChild(footer);
    this.overlay.appendChild(this.modal);

    document.body.appendChild(this.overlay);
  };

  window.Modal.prototype.close = function() {
    if (this.overlay && this.overlay.parentNode) {
      this.overlay.remove();
    }
  };

})();

// components/toast.js - Toast notification utilities
// Already implemented in app.js as showToast()

// components/table.js - Table component utilities
(function() {
  'use strict';

  window.TableComponent = {
    create: function(options) {
      var columns = options.columns || [];
      var data = options.data || [];
      var actions = options.actions || null;

      var html = '<div class="table-container"><table><thead><tr>';

      // Headers
      columns.forEach(function(col) {
        var align = col.align || 'left';
        html += '<th class="text-' + align + '">' + col.label + '</th>';
      });

      if (actions) {
        html += '<th class="text-center">จัดการ</th>';
      }

      html += '</tr></thead><tbody>';

      // Rows
      if (data.length === 0) {
        html += '<tr><td colspan="' + (columns.length + (actions ? 1 : 0)) + '" class="text-center text-secondary">ไม่พบข้อมูล</td></tr>';
      } else {
        data.forEach(function(row, index) {
          html += '<tr>';

          columns.forEach(function(col) {
            var value = row[col.field];
            var align = col.align || 'left';

            if (col.render) {
              value = col.render(value, row, index);
            } else if (col.type === 'number') {
              value = formatNumber(value);
            } else if (col.type === 'date') {
              value = formatDate(value);
            }

            html += '<td class="text-' + align + '">' + (value !== null && value !== undefined ? value : '-') + '</td>';
          });

          if (actions) {
            html += '<td class="text-center">';
            actions.forEach(function(action) {
              html += '<button class="btn btn-sm ' + (action.className || 'btn-outline') + '" onclick="' + action.onClick + '(' + (action.useIndex ? index : 'this') + ')">' + action.label + '</button> ';
            });
            html += '</td>';
          }

          html += '</tr>';
        });
      }

      html += '</tbody></table></div>';

      return html;
    }
  };

})();

// components/form.js - Form validation utilities
(function() {
  'use strict';

  window.FormValidator = {
    validate: function(formId) {
      var form = document.getElementById(formId);
      if (!form) return false;

      var isValid = true;
      var inputs = form.querySelectorAll('input[required], select[required], textarea[required]');

      inputs.forEach(function(input) {
        if (!input.value.trim()) {
          input.style.borderColor = '#ef4444';
          isValid = false;
        } else {
          input.style.borderColor = '';
        }
      });

      return isValid;
    },

    getFormData: function(formId) {
      var form = document.getElementById(formId);
      if (!form) return {};

      var data = {};
      var inputs = form.querySelectorAll('input, select, textarea');

      inputs.forEach(function(input) {
        if (input.type === 'checkbox') {
          data[input.name || input.id] = input.checked;
        } else if (input.type === 'radio') {
          if (input.checked) {
            data[input.name || input.id] = input.value;
          }
        } else {
          data[input.name || input.id] = input.value;
        }
      });

      return data;
    },

    clearForm: function(formId) {
      var form = document.getElementById(formId);
      if (!form) return;

      var inputs = form.querySelectorAll('input, select, textarea');
      inputs.forEach(function(input) {
        if (input.type === 'checkbox' || input.type === 'radio') {
          input.checked = false;
        } else {
          input.value = '';
        }
      });
    }
  };

})();