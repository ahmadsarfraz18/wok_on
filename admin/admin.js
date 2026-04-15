/* ═══════════════════════════════════════════
   WOK ON - ADMIN PANEL LOGIC
   ═══════════════════════════════════════════ */

(function () {
  'use strict';

  // ─── State ───
  let adminToken = localStorage.getItem('wok-admin-token') || null;
  let menuItems = [];
  let categories = [];
  let currentSection = 'dashboard';
  let editingItemId = null;

  const categoryEmoji = {
    starter: '🔥', chicken: '🍗', beef: '🥩',
    seafood: '🦐', dumplings: '🥟', noodles: '🍜', extra: '➕'
  };

  const availableImages = [
    'dynamite-prawn.jpg','dynamite-chicken.jpg','butterfly-prawn.jpg',
    'korean-fried-chicken.jpg','wok-fire-chicken.jpg','chicken-chilli-dry.jpg',
    'kung-pao.png','manchurian.png','sichuan-chicken.png','sweet-sour.png',
    'kindo.png','garlic-chicken.png','signature-beef.jpg','mongolian-beef.jpg',
    'beef-chilli.jpg','crispy-beef.jpg','thai-fish.jpg','garlic-prawn.jpg',
    'sichuan-prawn.jpg','steam-dumplings.jpg','fried-dumplings.jpg',
    'chowmein.jpg','stirfry.jpg','fried-rice.jpg','sauce.jpg','box.jpg'
  ];

  // ─── API ───
  async function adminApi(path, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };
    if (adminToken) {
      headers['x-admin-token'] = adminToken;
    }
    try {
      const res = await fetch('/api/admin' + path, { ...options, headers });
      const data = await res.json();
      if (res.status === 401) {
        handleUnauthorized();
        return { success: false, error: 'Unauthorized' };
      }
      return data;
    } catch (err) {
      console.error('Admin API Error:', err);
      return { success: false, error: err.message };
    }
  }

  function handleUnauthorized() {
    adminToken = null;
    localStorage.removeItem('wok-admin-token');
    showLogin();
  }

  // ─── Init ───
  async function init() {
    setupEventListeners();

    if (adminToken) {
      const verify = await adminApi('/verify');
      if (verify.success) {
        showApp();
      } else {
        showLogin();
      }
    } else {
      showLogin();
    }
  }

  function showLogin() {
    document.getElementById('login-page').style.display = 'flex';
    document.getElementById('admin-app').style.display = 'none';
  }

  async function showApp() {
    document.getElementById('login-page').style.display = 'none';
    document.getElementById('admin-app').style.display = 'flex';
    await loadDashboard();
    await loadMenu();
  }

  // ─── Login ───
  async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value.trim();
    const errorEl = document.getElementById('login-error');
    const btn = document.getElementById('login-btn');

    errorEl.style.display = 'none';
    btn.textContent = 'Signing in...';
    btn.disabled = true;

    const res = await adminApi('/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });

    if (res.success) {
      adminToken = res.data.token;
      localStorage.setItem('wok-admin-token', adminToken);
      showToast('✅ Welcome to Admin Panel!', 'success');
      showApp();
    } else {
      errorEl.textContent = res.error || 'Invalid credentials';
      errorEl.style.display = 'block';
    }

    btn.textContent = 'Sign In';
    btn.disabled = false;
  }

  async function handleLogout() {
    await adminApi('/logout', { method: 'POST' });
    adminToken = null;
    localStorage.removeItem('wok-admin-token');
    showLogin();
    showToast('👋 Logged out successfully', 'success');
  }

  // ─── Navigation ───
  function navigateTo(section) {
    currentSection = section;

    document.querySelectorAll('.admin-section').forEach(s => s.classList.remove('active'));
    const sectionEl = document.getElementById('section-' + section);
    if (sectionEl) sectionEl.classList.add('active');

    document.querySelectorAll('.sidebar-link').forEach(l => {
      l.classList.toggle('active', l.dataset.section === section);
    });

    // Close mobile sidebar
    document.getElementById('sidebar').classList.remove('open');

    if (section === 'dashboard') loadDashboard();
    if (section === 'orders') loadOrders();
    if (section === 'menu') loadMenu();
  }

  // ─── Dashboard ───
  async function loadDashboard() {
    const res = await adminApi('/dashboard');
    if (!res.success) return;
    const d = res.data;

    document.getElementById('stat-total-orders').textContent = d.totalOrders;
    document.getElementById('stat-revenue').textContent = 'Rs. ' + d.totalRevenue.toLocaleString();
    document.getElementById('stat-menu-items').textContent = d.totalItems;
    document.getElementById('stat-out-of-stock').textContent = d.outOfStock;
    document.getElementById('stat-today').textContent = d.todayOrders;
    document.getElementById('stat-categories').textContent = d.categories;
    document.getElementById('stat-available').textContent = d.availableItems;

    // Status bars
    const statusBars = document.getElementById('status-bars');
    const statuses = d.ordersByStatus;
    const maxOrders = Math.max(1, ...Object.values(statuses));
    const statusColors = {
      confirmed: 'var(--admin-blue)',
      preparing: 'var(--admin-yellow)',
      ready: 'var(--admin-green)',
      delivered: 'var(--admin-purple)',
      cancelled: 'var(--admin-red)'
    };

    statusBars.innerHTML = Object.entries(statuses).map(([status, count]) => `
      <div class="status-bar-row">
        <span class="status-bar-label">${status}</span>
        <div class="status-bar-track">
          <div class="status-bar-fill" style="width:${(count / maxOrders * 100)}%; background:${statusColors[status]}"></div>
        </div>
        <span class="status-bar-count">${count}</span>
      </div>
    `).join('');
  }

  // ─── Menu Management ───
  async function loadMenu() {
    const res = await adminApi('/menu');
    if (!res.success) return;
    menuItems = res.data.items;
    categories = res.data.categories;

    // Populate filter
    const filter = document.getElementById('menu-category-filter');
    const currentVal = filter.value;
    filter.innerHTML = '<option value="all">All Categories</option>' +
      categories.map(c => `<option value="${c.id}">${c.icon} ${c.name}</option>`).join('');
    filter.value = currentVal || 'all';

    renderMenuTable();
  }

  function renderMenuTable() {
    const tbody = document.getElementById('menu-admin-tbody');
    const filter = document.getElementById('menu-category-filter').value;

    let items = menuItems;
    if (filter !== 'all') {
      items = items.filter(i => i.category === filter);
    }

    tbody.innerHTML = items.map(item => {
      const cat = categories.find(c => c.id === item.category);
      const catName = cat ? cat.name : item.category;
      const catIcon = cat ? cat.icon : '';
      const hasImage = availableImages.includes(item.image);
      const emoji = categoryEmoji[item.category] || '🍽️';
      const isAvailable = item.available !== false;

      const imgHtml = hasImage
        ? `<img src="/images/${item.image}" alt="${item.name}">`
        : `<div class="item-thumb-emoji">${emoji}</div>`;

      return `
        <tr class="${isAvailable ? '' : 'out-of-stock-row'}" data-id="${item.id}">
          <td>
            <div class="item-cell">
              <div class="item-thumb">${imgHtml}</div>
              <span class="item-name">${item.name}</span>
            </div>
          </td>
          <td><span class="cat-badge">${catIcon} ${catName}</span></td>
          <td><span class="price-cell">Rs. ${item.price}</span></td>
          <td>
            <label class="toggle-switch">
              <input type="checkbox" ${isAvailable ? 'checked' : ''} data-id="${item.id}" class="stock-toggle">
              <span class="toggle-slider"></span>
            </label>
            <div class="stock-label ${isAvailable ? 'available' : 'out-of-stock'}">${isAvailable ? 'Available' : 'Out of Stock'}</div>
          </td>
          <td>
            <button class="btn-edit-price" data-id="${item.id}" data-name="${item.name}" data-price="${item.price}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              Edit Price
            </button>
          </td>
        </tr>
      `;
    }).join('');

    // Attach toggle handlers
    tbody.querySelectorAll('.stock-toggle').forEach(toggle => {
      toggle.addEventListener('change', async () => {
        const itemId = toggle.dataset.id;
        const available = toggle.checked;
        const res = await adminApi(`/menu/${itemId}/availability`, {
          method: 'PUT',
          body: JSON.stringify({ available })
        });
        if (res.success) {
          showToast(available ? '✅ Item marked available' : '🚫 Item marked out of stock', 'success');
          await loadMenu();
          await loadDashboard();
        } else {
          showToast('❌ Failed to update: ' + (res.error || ''), 'error');
          toggle.checked = !available;
        }
      });
    });

    // Attach price edit handlers
    tbody.querySelectorAll('.btn-edit-price').forEach(btn => {
      btn.addEventListener('click', () => {
        editingItemId = btn.dataset.id;
        document.getElementById('price-modal-name').textContent = btn.dataset.name;
        document.getElementById('price-input').value = btn.dataset.price;
        document.getElementById('price-modal').style.display = 'flex';
        document.getElementById('price-input').focus();
      });
    });
  }

  async function savePriceEdit() {
    const priceVal = parseInt(document.getElementById('price-input').value, 10);
    if (!priceVal || priceVal <= 0) {
      showToast('❌ Enter a valid price', 'error');
      return;
    }

    const res = await adminApi(`/menu/${editingItemId}/price`, {
      method: 'PUT',
      body: JSON.stringify({ price: priceVal })
    });

    if (res.success) {
      showToast('✅ Price updated to Rs. ' + priceVal, 'success');
      document.getElementById('price-modal').style.display = 'none';
      editingItemId = null;
      await loadMenu();
    } else {
      showToast('❌ Failed: ' + (res.error || ''), 'error');
    }
  }

  // ─── Orders ───
  async function loadOrders() {
    const res = await adminApi('/orders');
    if (!res.success) return;
    const orders = res.data;

    const container = document.getElementById('orders-list');

    if (orders.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <span class="empty-icon">📦</span>
          <p>No orders yet. Orders will appear here once customers place them.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = orders.map(order => {
      const date = new Date(order.createdAt);
      const timeStr = date.toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })
        + ' ' + date.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' });

      const statusOptions = ['confirmed', 'preparing', 'ready', 'delivered', 'cancelled'];

      return `
        <div class="order-card" data-order-id="${order.id}">
          <div class="order-header">
            <div>
              <span class="order-id">#${order.id}</span>
              <span class="order-time">${timeStr}</span>
            </div>
            <span class="order-status-badge status-${order.status}">${order.status}</span>
          </div>
          <div class="order-body">
            <div class="order-items">
              <h4>Items Ordered</h4>
              ${order.items.map(i => `
                <div class="order-item-row">
                  <span>${i.name} × ${i.quantity}</span>
                  <span>Rs. ${i.subtotal.toLocaleString()}</span>
                </div>
              `).join('')}
            </div>
            <div class="order-customer">
              <h4>Customer</h4>
              <div class="customer-detail"><strong>${order.customer.name}</strong></div>
              <div class="customer-detail">📞 ${order.customer.phone}</div>
              ${order.customer.address ? `<div class="customer-detail">📍 ${order.customer.address}</div>` : ''}
              ${order.customer.notes ? `<div class="customer-detail">📝 ${order.customer.notes}</div>` : ''}
            </div>
          </div>
          <div class="order-footer">
            <span class="order-total">Rs. ${order.total.toLocaleString()}</span>
            <select class="order-status-select" data-order-id="${order.id}">
              ${statusOptions.map(s => `<option value="${s}" ${s === order.status ? 'selected' : ''}>${s.charAt(0).toUpperCase() + s.slice(1)}</option>`).join('')}
            </select>
          </div>
        </div>
      `;
    }).join('');

    // Attach status change handlers
    container.querySelectorAll('.order-status-select').forEach(select => {
      select.addEventListener('change', async () => {
        const orderId = select.dataset.orderId;
        const status = select.value;
        const res = await adminApi(`/orders/${orderId}/status`, {
          method: 'PUT',
          body: JSON.stringify({ status })
        });
        if (res.success) {
          showToast(`✅ Order #${orderId} → ${status}`, 'success');
          await loadOrders();
          await loadDashboard();
        } else {
          showToast('❌ Failed to update status', 'error');
        }
      });
    });
  }

  // ─── Toast ───
  function showToast(msg, type = 'success') {
    const container = document.getElementById('admin-toast-container');
    const toast = document.createElement('div');
    toast.className = `admin-toast ${type}`;
    toast.textContent = msg;
    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('removing');
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // ─── Event Listeners ───
  function setupEventListeners() {
    // Login
    document.getElementById('login-form').addEventListener('submit', handleLogin);

    // Logout
    document.getElementById('logout-btn').addEventListener('click', handleLogout);

    // Sidebar nav
    document.querySelectorAll('.sidebar-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        navigateTo(link.dataset.section);
      });
    });

    // Mobile menu toggle
    document.getElementById('mobile-menu-toggle').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('open');
    });

    // Refresh buttons
    document.getElementById('refresh-dashboard').addEventListener('click', loadDashboard);
    document.getElementById('refresh-orders').addEventListener('click', loadOrders);

    // Category filter
    document.getElementById('menu-category-filter').addEventListener('change', renderMenuTable);

    // Price modal
    document.getElementById('price-cancel').addEventListener('click', () => {
      document.getElementById('price-modal').style.display = 'none';
      editingItemId = null;
    });

    document.getElementById('price-save').addEventListener('click', savePriceEdit);

    // Close modal on overlay click
    document.getElementById('price-modal').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) {
        e.currentTarget.style.display = 'none';
        editingItemId = null;
      }
    });

    // Enter key in price input
    document.getElementById('price-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        savePriceEdit();
      }
    });

    // Escape key to close modal
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.getElementById('price-modal').style.display = 'none';
        editingItemId = null;
      }
    });
  }

  // ─── Boot ───
  document.addEventListener('DOMContentLoaded', init);

})();
