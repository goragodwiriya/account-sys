// app.js - Main Application Controller
// No ES modules - using IIFE pattern

(function() {
  'use strict';

  // Use simple relative path for API
  // This works in any directory structure without complex detection
  // The browser will automatically resolve relative paths correctly
  // Examples:
  //   http://localhost/account/        -> api/v1 resolves to /account/api/v1
  //   http://localhost/                -> api/v1 resolves to /api/v1
  //   http://localhost:8000/           -> api/v1 resolves to /api/v1
  //   http://example.com/myapp/        -> api/v1 resolves to /myapp/api/v1

  // Global App State
  window.GLApp = {
    apiUrl: 'api/v1',  // Simple relative path - browser handles the rest
    token: null,
    csrfToken: null,
    currentUser: null,
    currentModule: 'dashboard'
  };

  // API Helper
  window.GLApp.api = {
    async request(endpoint, options = {}) {
      const url = window.GLApp.apiUrl + endpoint;
      const headers = {
        'Content-Type': 'application/json'
      };

      if (window.GLApp.token) {
        headers['Authorization'] = 'Bearer ' + window.GLApp.token;
      }

      if (window.GLApp.csrfToken && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(options.method)) {
        headers['X-CSRF-Token'] = window.GLApp.csrfToken;
      }

      const config = {
        method: options.method || 'GET',
        headers: headers,
        ...options
      };

      if (options.body) {
        config.body = JSON.stringify(options.body);
      }

      try {
        const response = await fetch(url, config);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'เกิดข้อผิดพลาด');
        }

        return data;
      } catch (error) {
        console.error('API Error:', error);
        throw error;
      }
    },

    get(endpoint) {
      return this.request(endpoint, {method: 'GET'});
    },

    post(endpoint, body) {
      return this.request(endpoint, {method: 'POST', body: body});
    },

    put(endpoint, body) {
      return this.request(endpoint, {method: 'PUT', body: body});
    },

    patch(endpoint, body) {
      return this.request(endpoint, {method: 'PATCH', body: body});
    },

    delete(endpoint) {
      return this.request(endpoint, {method: 'DELETE'});
    }
  };

  // Storage Helper
  window.GLApp.storage = {
    set(key, value) {
      try {
        const data = JSON.stringify(value);
        // Use sessionStorage instead of localStorage
        sessionStorage.setItem(key, data);
      } catch (e) {
        console.error('Storage error:', e);
      }
    },

    get(key) {
      try {
        const data = sessionStorage.getItem(key);
        return data ? JSON.parse(data) : null;
      } catch (e) {
        console.error('Storage error:', e);
        return null;
      }
    },

    remove(key) {
      sessionStorage.removeItem(key);
    },

    clear() {
      sessionStorage.clear();
    }
  };

  // Initialize App
  function init() {
    // Check for saved session
    const savedToken = window.GLApp.storage.get('auth_token');
    const savedCsrf = window.GLApp.storage.get('csrf_token');
    const savedUser = window.GLApp.storage.get('current_user');

    if (savedToken && savedCsrf && savedUser) {
      window.GLApp.token = savedToken;
      window.GLApp.csrfToken = savedCsrf;
      window.GLApp.currentUser = savedUser;
      showMainApp();
    } else {
      showLoginScreen();
    }

    setupEventListeners();
  }

  function setupEventListeners() {
    // Login form
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', handleLogin);
    }

    // Logout button
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', handleLogout);
    }

    // Navigation
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(function(link) {
      link.addEventListener('click', handleNavigation);
    });
  }

  async function handleLogin(e) {
    e.preventDefault();

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const errorDiv = document.getElementById('login-error');

    errorDiv.style.display = 'none';

    try {
      const result = await window.GLApp.api.post('/auth/login', {
        username: username,
        password: password
      });

      if (result.success && result.data) {
        window.GLApp.token = result.data.token;
        window.GLApp.csrfToken = result.data.csrf_token;
        window.GLApp.currentUser = result.data.user;

        // Save to storage
        window.GLApp.storage.set('auth_token', result.data.token);
        window.GLApp.storage.set('csrf_token', result.data.csrf_token);
        window.GLApp.storage.set('current_user', result.data.user);

        // Update CSRF meta tag
        document.querySelector('meta[name="csrf-token"]').setAttribute('content', result.data.csrf_token);

        showMainApp();
        showToast('เข้าสู่ระบบสำเร็จ', 'success');
      }
    } catch (error) {
      errorDiv.textContent = error.message || 'เกิดข้อผิดพลาด';
      errorDiv.style.display = 'block';
    }
  }

  async function handleLogout() {
    try {
      await window.GLApp.api.post('/auth/logout', {});
    } catch (error) {
      console.error('Logout error:', error);
    }

    window.GLApp.token = null;
    window.GLApp.csrfToken = null;
    window.GLApp.currentUser = null;
    window.GLApp.storage.clear();

    showLoginScreen();
    showToast('ออกจากระบบสำเร็จ', 'info');
  }

  function handleNavigation(e) {
    e.preventDefault();

    const module = e.target.getAttribute('data-module');
    if (!module) return;

    // Update active nav link
    document.querySelectorAll('.nav-link').forEach(function(link) {
      link.classList.remove('active');
    });
    e.target.classList.add('active');

    // Load module
    loadModule(module);
  }

  function loadModule(module) {
    window.GLApp.currentModule = module;
    const contentArea = document.getElementById('content-area');

    showLoading();

    // Module loading logic
    switch (module) {
      case 'dashboard':
        loadDashboard();
        break;
      case 'gl':
        if (window.GLModules && window.GLModules.gl) {
          window.GLModules.gl.init(contentArea);
        }
        break;
      case 'sales':
        if (window.GLModules && window.GLModules.sales) {
          window.GLModules.sales.init(contentArea);
        }
        break;
      case 'purchase':
        if (window.GLModules && window.GLModules.purchase) {
          window.GLModules.purchase.init(contentArea);
        }
        break;
      case 'ar':
        if (window.GLModules && window.GLModules.ar) {
          window.GLModules.ar.init(contentArea);
        }
        break;
      case 'ap':
        if (window.GLModules && window.GLModules.ap) {
          window.GLModules.ap.init(contentArea);
        }
        break;
      case 'inventory':
        if (window.GLModules && window.GLModules.inventory) {
          window.GLModules.inventory.init(contentArea);
        }
        break;
      case 'reports':
        if (window.GLModules && window.GLModules.reports) {
          window.GLModules.reports.init(contentArea);
        }
        break;
      case 'period':
        if (window.GLModules && window.GLModules.period) {
          window.GLModules.period.init(contentArea);
        }
        break;
      case 'settings':
        if (window.GLModules && window.GLModules.settings) {
          window.GLModules.settings.init(contentArea);
        }
        break;
      default:
        loadDashboard();
    }

    hideLoading();
  }

  async function loadDashboard() {
    const contentArea = document.getElementById('content-area');
    contentArea.innerHTML = `
            <div class="card">
                <div class="card-header">
                    <h2>📊 Dashboard - สรุปภาพรวม</h2>
                </div>
                <div class="card-body">
                    <!-- Quick Stats Cards -->
                    <div class="dashboard-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 16px; margin-bottom: 24px;">
                        <div class="dashboard-card" style="padding: 24px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border-radius: 6px; cursor: pointer;" onclick="loadModule('gl')">
                            <h3 style="margin-bottom: 8px;">บัญชีแยกประเภท</h3>
                            <p style="opacity: 0.9; font-size: 14px;">รายการบัญชีทั้งหมด</p>
                            <div id="gl-count" style="font-size: 32px; font-weight: bold; margin-top: 12px;">-</div>
                        </div>
                        <div class="dashboard-card" style="padding: 24px; background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; border-radius: 6px; cursor: pointer;" onclick="loadModule('sales')">
                            <h3 style="margin-bottom: 8px;">ขาย</h3>
                            <p style="opacity: 0.9; font-size: 14px;">ใบขายเดือนนี้</p>
                            <div id="sales-count" style="font-size: 32px; font-weight: bold; margin-top: 12px;">-</div>
                        </div>
                        <div class="dashboard-card" style="padding: 24px; background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%); color: white; border-radius: 6px; cursor: pointer;" onclick="loadModule('purchase')">
                            <h3 style="margin-bottom: 8px;">ซื้อ</h3>
                            <p style="opacity: 0.9; font-size: 14px;">ใบซื้อเดือนนี้</p>
                            <div id="purchase-count" style="font-size: 32px; font-weight: bold; margin-top: 12px;">-</div>
                        </div>
                        <div class="dashboard-card" style="padding: 24px; background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%); color: white; border-radius: 6px; cursor: pointer;" onclick="loadModule('inventory')">
                            <h3 style="margin-bottom: 8px;">คลังสินค้า</h3>
                            <p style="opacity: 0.9; font-size: 14px;">รายการสินค้า</p>
                            <div id="inventory-count" style="font-size: 32px; font-weight: bold; margin-top: 12px;">-</div>
                        </div>
                    </div>

                    <!-- Financial Summary -->
                    <div class="card" style="margin-bottom: 24px;">
                        <div class="card-header">
                            <h3>💰 สรุปการเงินเดือนนี้</h3>
                        </div>
                        <div class="card-body" id="dashboard-summary">
                            <p class="text-secondary">กำลังโหลดข้อมูล...</p>
                        </div>
                    </div>

                    <!-- Charts Row -->
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(400px, 1fr)); gap: 16px; margin-bottom: 24px;">
                        <!-- Revenue vs Expense Chart -->
                        <div class="card">
                            <div class="card-header">
                                <h3>📈 รายได้ vs ค่าใช้จ่าย (6 เดือนล่าสุด)</h3>
                            </div>
                            <div class="card-body">
                                <canvas id="revenueExpenseChart" style="max-height: 300px;"></canvas>
                            </div>
                        </div>

                        <!-- Account Type Distribution -->
                        <div class="card">
                            <div class="card-header">
                                <h3>🥧 สัดส่วนบัญชี</h3>
                            </div>
                            <div class="card-body">
                                <canvas id="accountTypeChart" style="max-height: 300px;"></canvas>
                            </div>
                        </div>
                    </div>

                    <!-- Recent Activities -->
                    <div class="card">
                        <div class="card-header">
                            <h3>🕐 รายการล่าสุด</h3>
                        </div>
                        <div class="card-body" id="recent-activities">
                            <p class="text-secondary">กำลังโหลดข้อมูล...</p>
                        </div>
                    </div>
                </div>
            </div>
        `;

    // Load dashboard data
    loadDashboardData();
  }

  async function loadDashboardData() {
    try {
      // Get dashboard stats from Dashboard API
      var statsResp = await window.GLApp.api.get('/dashboard/stats');
      if (statsResp.success && statsResp.data) {
        var stats = statsResp.data;

        // Update counts
        document.getElementById('gl-count').textContent = stats.gl_entries_total || 0;
        document.getElementById('sales-count').textContent = stats.sales_this_month || 0;
        document.getElementById('purchase-count').textContent = stats.purchase_this_month || 0;
        document.getElementById('inventory-count').textContent = stats.inventory_items || 0;

        // Update financial summary
        var html = '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px;">';
        html += '<div style="padding: 20px; background: #d1fae5; border-radius: 6px; border-left: 4px solid #10b981;"><div style="font-size: 14px; color: #065f46; margin-bottom: 8px;">💵 รายได้เดือนนี้</div><div style="font-size: 28px; font-weight: bold; color: #065f46;">' + formatNumber(stats.revenue_this_month) + '</div><div style="font-size: 12px; color: #059669; margin-top: 4px;">บาท</div></div>';
        html += '<div style="padding: 20px; background: #fee2e2; border-radius: 6px; border-left: 4px solid #ef4444;"><div style="font-size: 14px; color: #991b1b; margin-bottom: 8px;">💸 ค่าใช้จ่ายเดือนนี้</div><div style="font-size: 28px; font-weight: bold; color: #991b1b;">' + formatNumber(stats.expense_this_month) + '</div><div style="font-size: 12px; color: #dc2626; margin-top: 4px;">บาท</div></div>';
        html += '<div style="padding: 20px; background: ' + (stats.net_income_this_month >= 0 ? '#dbeafe' : '#fef3c7') + '; border-radius: 6px; border-left: 4px solid ' + (stats.net_income_this_month >= 0 ? '#3b82f6' : '#f59e0b') + ';"><div style="font-size: 14px; color: ' + (stats.net_income_this_month >= 0 ? '#1e40af' : '#92400e') + '; margin-bottom: 8px;">' + (stats.net_income_this_month >= 0 ? '📈 กำไรสุทธิ' : '📉 ขาดทุนสุทธิ') + '</div><div style="font-size: 28px; font-weight: bold; color: ' + (stats.net_income_this_month >= 0 ? '#1e40af' : '#92400e') + ';">' + formatNumber(Math.abs(stats.net_income_this_month)) + '</div><div style="font-size: 12px; color: ' + (stats.net_income_this_month >= 0 ? '#2563eb' : '#d97706') + '; margin-top: 4px;">บาท</div></div>';
        html += '</div>';
        document.getElementById('dashboard-summary').innerHTML = html;
      }

      // Load charts
      await loadRevenueExpenseChart();
      await loadAccountTypeChart();
      await loadRecentActivities();

    } catch (e) {
      console.error('Dashboard load error:', e);
      document.getElementById('dashboard-summary').innerHTML = '<p class="text-danger">ไม่สามารถโหลดข้อมูลได้</p>';
    }
  }

  async function loadRevenueExpenseChart() {
    try {
      var resp = await window.GLApp.api.get('/dashboard/monthly-trend?months=6');
      if (resp.success && resp.data) {
        var trend = resp.data.trend || [];
        var months = [];
        var revenueData = [];
        var expenseData = [];

        trend.forEach(function(item) {
          months.push(item.month_th);
          revenueData.push(item.revenue);
          expenseData.push(item.expense);
        });

        var ctx = document.getElementById('revenueExpenseChart');
        if (ctx && typeof Chart !== 'undefined') {
          new Chart(ctx, {
            type: 'line',
            data: {
              labels: months,
              datasets: [{
                label: 'รายได้',
                data: revenueData,
                borderColor: '#10b981',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#10b981',
                pointBorderColor: '#ffffff',
                pointBorderWidth: 2
              }, {
                label: 'ค่าใช้จ่าย',
                data: expenseData,
                borderColor: '#ef4444',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#ef4444',
                pointBorderColor: '#ffffff',
                pointBorderWidth: 2
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: true,
              interaction: {
                intersect: false,
                mode: 'index'
              },
              plugins: {
                legend: {
                  position: 'top',
                  labels: {
                    usePointStyle: true,
                    padding: 20
                  }
                },
                tooltip: {
                  backgroundColor: 'rgba(0, 0, 0, 0.8)',
                  titleColor: '#ffffff',
                  bodyColor: '#ffffff',
                  borderColor: '#e5e7eb',
                  borderWidth: 1,
                  callbacks: {
                    label: function(context) {
                      return context.dataset.label + ': ' + formatNumber(context.parsed.y) + ' บาท';
                    }
                  }
                }
              },
              scales: {
                y: {
                  beginAtZero: true,
                  ticks: {
                    callback: function(value) {
                      return formatNumber(value, 0);
                    }
                  }
                }
              }
            }
          });
        }
      }
    } catch (e) {
      console.error('Chart load error:', e);
      var ctx = document.getElementById('revenueExpenseChart');
      if (ctx) {
        ctx.parentElement.innerHTML = '<p class="text-secondary" style="text-align: center; padding: 40px;">ไม่สามารถโหลดกราฟได้</p>';
      }
    }
  }

  async function loadAccountTypeChart() {
    try {
      var resp = await window.GLApp.api.get('/dashboard/stats');
      if (resp.success && resp.data && resp.data.account_types) {
        var accountTypes = resp.data.account_types || [];
        var labels = [];
        var data = [];
        var colors = [];

        var typeNames = {
          'asset': 'สินทรัพย์',
          'liability': 'หนี้สิน',
          'equity': 'ทุน',
          'revenue': 'รายได้',
          'expense': 'ค่าใช้จ่าย'
        };
        var typeColors = {
          'asset': '#3b82f6',
          'liability': '#ef4444',
          'equity': '#8b5cf6',
          'revenue': '#10b981',
          'expense': '#f59e0b'
        };

        accountTypes.forEach(function(item) {
          labels.push(typeNames[item.type] || item.type);
          data.push(parseInt(item.count));
          colors.push(typeColors[item.type] || '#64748b');
        });

        var ctx = document.getElementById('accountTypeChart');
        if (ctx && typeof Chart !== 'undefined') {
          new Chart(ctx, {
            type: 'doughnut',
            data: {
              labels: labels,
              datasets: [{
                data: data,
                backgroundColor: colors,
                borderWidth: 3,
                borderColor: '#ffffff',
                hoverBorderWidth: 4,
                hoverBorderColor: '#ffffff'
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: true,
              cutout: '60%',
              plugins: {
                legend: {
                  position: 'right',
                  labels: {
                    usePointStyle: true,
                    padding: 15,
                    font: {
                      size: 12
                    }
                  }
                },
                tooltip: {
                  backgroundColor: 'rgba(0, 0, 0, 0.8)',
                  titleColor: '#ffffff',
                  bodyColor: '#ffffff',
                  borderColor: '#e5e7eb',
                  borderWidth: 1,
                  callbacks: {
                    label: function(context) {
                      var total = context.dataset.data.reduce(function(a, b) {return a + b;}, 0);
                      var percentage = ((context.parsed / total) * 100).toFixed(1);
                      return context.label + ': ' + context.parsed + ' บัญชี (' + percentage + '%)';
                    }
                  }
                }
              }
            }
          });
        }
      }
    } catch (e) {
      console.error('Chart load error:', e);
      var ctx = document.getElementById('accountTypeChart');
      if (ctx) {
        ctx.parentElement.innerHTML = '<p class="text-secondary" style="text-align: center; padding: 40px;">ไม่สามารถโหลดกราฟได้</p>';
      }
    }
  }

  async function loadRecentActivities() {
    try {
      var resp = await window.GLApp.api.get('/dashboard/recent-activities?limit=10');
      if (resp.success && resp.data) {
        var activities = resp.data.activities || [];
        var html = '<div class="table-container"><table><thead><tr><th>วันที่</th><th>เลขที่</th><th>โมดูล</th><th>รายละเอียด</th><th>เดบิต</th><th>เครดิต</th><th>สถานะ</th><th>ผู้สร้าง</th></tr></thead><tbody>';

        if (activities.length === 0) {
          html += '<tr><td colspan="8" style="text-align: center; padding: 40px; color: #64748b;">ยังไม่มีรายการ</td></tr>';
        } else {
          activities.forEach(function(activity) {
            var statusBadge = activity.status === 'posted' ? '<span class="badge badge-success">บันทึกแล้ว</span>' :
              activity.status === 'void' ? '<span class="badge badge-danger">ยกเลิก</span>' :
                '<span class="badge badge-warning">ร่าง</span>';
            var moduleNames = {
              'gl': '📊 บัญชี',
              'sales': '💰 ขาย',
              'purchase': '🛒 ซื้อ',
              'ar': '💳 ลูกหนี้',
              'ap': '💸 เจ้าหนี้',
              'inventory': '📦 คลัง'
            };
            html += '<tr>' +
              '<td>' + formatDate(activity.date) + '</td>' +
              '<td><code style="font-size: 11px;">' + activity.entry_no + '</code></td>' +
              '<td>' + (moduleNames[activity.module] || activity.module) + '</td>' +
              '<td style="max-width: 250px; overflow: hidden; text-overflow: ellipsis;" title="' + (activity.description || '') + '">' + (activity.description || '-') + '</td>' +
              '<td class="text-right">' + formatNumber(activity.total_debit) + '</td>' +
              '<td class="text-right">' + formatNumber(activity.total_credit) + '</td>' +
              '<td>' + statusBadge + '</td>' +
              '<td style="font-size: 12px; color: #64748b;">' + (activity.created_by_name || '-') + '</td>' +
              '</tr>';
          });
        }

        html += '</tbody></table></div>';

        // Add refresh button
        html += '<div style="text-align: center; margin-top: 16px;">';
        html += '<button class="btn btn-sm btn-outline" onclick="loadRecentActivities()">🔄 รีเฟรช</button> ';
        html += '<button class="btn btn-sm btn-outline" onclick="loadModule(\'gl\')">ดูทั้งหมด</button>';
        html += '</div>';

        document.getElementById('recent-activities').innerHTML = html;
      }
    } catch (e) {
      console.error('Activities load error:', e);
      document.getElementById('recent-activities').innerHTML = '<p class="text-danger" style="text-align: center; padding: 40px;">ไม่สามารถโหลดรายการได้</p>';
    }
  }

  function showLoginScreen() {
    document.getElementById('login-screen').style.display = 'flex';
    document.getElementById('main-app').style.display = 'none';
  }

  function showMainApp() {
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('main-app').style.display = 'block';

    // Update user info
    if (window.GLApp.currentUser) {
      document.getElementById('current-user-name').textContent = window.GLApp.currentUser.full_name;
      document.getElementById('current-user-role').textContent = window.GLApp.currentUser.role_name || '';
    }

    // Load default module
    loadModule('dashboard');
  }

  function showLoading() {
    const spinner = document.getElementById('loading-spinner');
    if (spinner) {
      spinner.style.display = 'flex';
    }
  }

  function hideLoading() {
    const spinner = document.getElementById('loading-spinner');
    if (spinner) {
      spinner.style.display = 'none';
    }
  }

  // Toast notification helper
  window.showToast = function(message, type) {
    type = type || 'info';
    const container = document.getElementById('toast-container');

    const toast = document.createElement('div');
    toast.className = 'toast toast-' + type;
    toast.innerHTML = `
            <div style="flex: 1;">
                <strong>${getToastTitle(type)}</strong>
                <p style="margin: 4px 0 0 0; font-size: 14px;">${message}</p>
            </div>
            <button onclick="this.parentElement.remove()" style="background: none; border: none; font-size: 20px; cursor: pointer; color: inherit;">&times;</button>
        `;

    container.appendChild(toast);

    setTimeout(function() {
      toast.remove();
    }, 5000);
  };

  function getToastTitle(type) {
    switch (type) {
      case 'success': return 'สำเร็จ';
      case 'error': return 'ข้อผิดพลาด';
      case 'warning': return 'คำเตือน';
      case 'info': return 'แจ้งเตือน';
      default: return 'แจ้งเตือน';
    }
  }

  // Format number helper
  window.formatNumber = function(num, decimals) {
    decimals = decimals !== undefined ? decimals : 2;
    return parseFloat(num).toLocaleString('th-TH', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  };

  // Format date helper
  window.formatDate = function(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Format date for input
  window.formatDateInput = function(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return year + '-' + month + '-' + day;
  };

  // Get today's date in YYYY-MM-DD format
  window.getTodayDate = function() {
    const today = new Date();
    return window.formatDateInput(today);
  };

  // Expose loadModule as global function
  window.loadModule = loadModule;

  // Expose loadRecentActivities as global function
  window.loadRecentActivities = loadRecentActivities;

  // Start application when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();