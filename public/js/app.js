/* ═══════════════════════════════════════════════════
   WOK ON - Fusion Cuisine | Application Logic v2.0
   ═══════════════════════════════════════════════════ */

(function () {
  'use strict';

  // ─── State ───
  const state = {
    menuData: null,
    cart: [],
    cartTotal: 0,
    cartCount: 0,
    currentPage: 'home',
    currentCategory: 'all',
    searchQuery: '',
    sessionId: getOrCreateSessionId(),
  };

  // Emoji mapping for items without photos
  const categoryEmoji = {
    starter: '🔥',
    chicken: '🍗',
    beef: '🥩',
    seafood: '🦐',
    dumplings: '🥟',
    noodles: '🍜',
    extra: '➕'
  };

  // Known images (generated + downloaded)
  const availableImages = [
    'dynamite-prawn.jpg',
    'dynamite-chicken.jpg',
    'butterfly-prawn.jpg',
    'korean-fried-chicken.jpg',
    'wok-fire-chicken.jpg',
    'chicken-chilli-dry.jpg',
    'kung-pao.png',
    'manchurian.png',
    'sichuan-chicken.png',
    'sweet-sour.png',
    'kindo.png',
    'garlic-chicken.png',
    'signature-beef.jpg',
    'mongolian-beef.jpg',
    'beef-chilli.jpg',
    'crispy-beef.jpg',
    'thai-fish.jpg',
    'garlic-prawn.jpg',
    'sichuan-prawn.jpg',
    'steam-dumplings.jpg',
    'fried-dumplings.jpg',
    'chowmein.jpg',
    'stirfry.jpg',
    'fried-rice.jpg',
    'sauce.jpg',
    'box.jpg'
  ];

  // ─── Session ───
  function getOrCreateSessionId() {
    let id = localStorage.getItem('wok-on-session');
    if (!id) {
      id = 'sess_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      localStorage.setItem('wok-on-session', id);
    }
    return id;
  }

  // ─── API Helpers ───
  async function api(path, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      'x-session-id': state.sessionId,
      ...options.headers
    };
    try {
      const res = await fetch('/api' + path, { ...options, headers });
      return await res.json();
    } catch (err) {
      console.error('API Error:', err);
      return { success: false, error: err.message };
    }
  }

  // ─── Initialize App ───
  async function init() {
    // Load menu data
    const menuRes = await api('/menu');
    if (menuRes.success) {
      state.menuData = menuRes.data;
    }

    // Load cart
    const cartRes = await api('/cart');
    if (cartRes.success) {
      state.cart = cartRes.data.items;
      state.cartTotal = cartRes.data.total;
      state.cartCount = cartRes.data.count;
    }

    // Render everything
    renderHomeCategoriesGrid();
    renderPopularDishes();
    renderCategoryTabs();
    renderMenuGrid();
    updateCartBadge();
    setupEventListeners();
    setupAdminEventListeners();

    // Hide loader with smooth transition
    setTimeout(() => {
      const loader = document.getElementById('app-loader');
      loader.classList.add('hidden');
      // Remove from DOM after transition
      setTimeout(() => loader.remove(), 600);
    }, 1600);

    // Create particles
    createParticles();

    // Intersection Observer for scroll animations
    setupScrollAnimations();
  }

  // ─── Particles ───
  function createParticles() {
    const container = document.getElementById('hero-particles');
    if (!container) return;

    for (let i = 0; i < 25; i++) {
      const particle = document.createElement('div');
      const size = Math.random() * 4 + 1;
      particle.style.cssText = `
        position: absolute;
        width: ${size}px;
        height: ${size}px;
        background: rgba(255, 107, 43, ${Math.random() * 0.25 + 0.05});
        border-radius: 50%;
        left: ${Math.random() * 100}%;
        top: ${Math.random() * 100}%;
        animation: float ${Math.random() * 5 + 3}s ease-in-out infinite;
        animation-delay: ${Math.random() * 4}s;
        pointer-events: none;
      `;
      container.appendChild(particle);
    }
  }

  // ─── Scroll Animations ───
  function setupScrollAnimations() {
    if (!('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    // Observe cards after they're rendered
    setTimeout(() => {
      document.querySelectorAll('.menu-card, .category-preview-card').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(20px)';
        el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
        observer.observe(el);
      });
    }, 100);
  }

  // ─── Navigation & Pages ───
  function navigateTo(page) {
    state.currentPage = page;

    // Update pages
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const pageEl = document.getElementById('page-' + page);
    if (pageEl) pageEl.classList.add('active');

    // Update nav links
    document.querySelectorAll('.nav-link, .mobile-menu-link').forEach(link => {
      link.classList.toggle('active', link.dataset.page === page);
    });

    // Close mobile menu
    document.getElementById('mobile-menu').classList.remove('open');
    document.getElementById('hamburger').classList.remove('active');

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Show/hide footer (hide on admin)
    const footer = document.querySelector('.site-footer');
    if (footer) footer.style.display = page === 'admin' ? 'none' : '';

    // Render cart if needed
    if (page === 'cart') {
      renderCart();
    }

    // Init admin if needed
    if (page === 'admin') {
      adminInit();
    }

    // Re-trigger animations on menu page
    if (page === 'menu') {
      setTimeout(() => {
        document.querySelectorAll('#menu-grid .menu-card').forEach((el, i) => {
          el.style.opacity = '0';
          el.style.transform = 'translateY(20px)';
          el.style.transition = `opacity 0.4s ease ${i * 0.05}s, transform 0.4s ease ${i * 0.05}s`;
          requestAnimationFrame(() => {
            el.style.opacity = '1';
            el.style.transform = 'translateY(0)';
          });
        });
      }, 50);
    }
  }

  // ─── Render: Home Category Grid ───
  function renderHomeCategoriesGrid() {
    const grid = document.getElementById('home-categories-grid');
    if (!grid || !state.menuData) return;

    grid.innerHTML = state.menuData.categories.map(cat => {
      const count = state.menuData.items.filter(i => i.category === cat.id).length;
      return `
        <div class="category-preview-card" data-category="${cat.id}">
          <span class="category-preview-icon">${cat.icon}</span>
          <div class="category-preview-name">${cat.name}</div>
          <div class="category-preview-count">${count} items</div>
        </div>
      `;
    }).join('');

    grid.querySelectorAll('.category-preview-card').forEach(card => {
      card.addEventListener('click', () => {
        state.currentCategory = card.dataset.category;
        navigateTo('menu');
        setTimeout(() => {
          updateCategoryTabs();
          renderMenuGrid();
        }, 100);
      });
    });
  }

  // ─── Render: Popular Dishes ───
  function renderPopularDishes() {
    const grid = document.getElementById('popular-grid');
    if (!grid || !state.menuData) return;

    const popular = state.menuData.items.filter(i => i.badge);
    const top6 = popular.slice(0, 6);

    grid.innerHTML = top6.map(item => createMenuCardHTML(item)).join('');
    attachAddToCartHandlers(grid);
  }

  // ─── Render: Category Tabs ───
  function renderCategoryTabs() {
    const tabs = document.getElementById('category-tabs');
    if (!tabs || !state.menuData) return;

    const allTab = `
      <button class="cat-tab active" data-category="all">
        <span class="cat-tab-icon">🍽️</span>
        <span class="cat-tab-name">All</span>
      </button>
    `;

    const catTabs = state.menuData.categories.map(cat => `
      <button class="cat-tab" data-category="${cat.id}">
        <span class="cat-tab-icon">${cat.icon}</span>
        <span class="cat-tab-name">${cat.name}</span>
      </button>
    `).join('');

    tabs.innerHTML = allTab + catTabs;

    tabs.querySelectorAll('.cat-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        state.currentCategory = tab.dataset.category;
        updateCategoryTabs();
        renderMenuGrid();
      });
    });
  }

  function updateCategoryTabs() {
    document.querySelectorAll('.cat-tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.category === state.currentCategory);
    });
  }

  // ─── Render: Menu Grid ───
  function renderMenuGrid() {
    const grid = document.getElementById('menu-grid');
    const noResults = document.getElementById('no-results');
    if (!grid || !state.menuData) return;

    let items = state.menuData.items;

    // Filter by category
    if (state.currentCategory !== 'all') {
      items = items.filter(i => i.category === state.currentCategory);
    }

    // Filter by search
    if (state.searchQuery) {
      const q = state.searchQuery.toLowerCase();
      items = items.filter(i =>
        i.name.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q)
      );
    }

    if (items.length === 0) {
      grid.innerHTML = '';
      noResults.style.display = 'block';
    } else {
      noResults.style.display = 'none';
      grid.innerHTML = items.map(item => createMenuCardHTML(item)).join('');
      attachAddToCartHandlers(grid);

      // Staggered entrance animation
      grid.querySelectorAll('.menu-card').forEach((el, i) => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(24px)';
        el.style.transition = `opacity 0.45s ease ${i * 0.06}s, transform 0.45s ease ${i * 0.06}s`;
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            el.style.opacity = '1';
            el.style.transform = 'translateY(0)';
          });
        });
      });
    }
  }

  // ─── Create Menu Card HTML ───
  function createMenuCardHTML(item) {
    const category = state.menuData.categories.find(c => c.id === item.category);
    const categoryName = category ? category.name : '';
    const hasImage = availableImages.includes(item.image);
    const emoji = categoryEmoji[item.category] || '🍽️';
    const isOutOfStock = item.available === false;

    let badgeClass = '';
    if (item.badge) {
      badgeClass = 'badge-' + item.badge.toLowerCase().replace(/['\s]/g, '-');
    }

    const imgHTML = hasImage
      ? `<img class="menu-card-img" src="/images/${item.image}" alt="${item.name}" loading="lazy" onerror="this.parentElement.innerHTML='<div class=\\'menu-card-img-placeholder\\'>${emoji}</div>'">`
      : `<div class="menu-card-img-placeholder">${emoji}</div>`;

    const stockBadge = isOutOfStock ? `<span class="menu-card-badge badge-out-of-stock">Out of Stock</span>` : '';
    const stockOverlay = isOutOfStock ? `<div class="menu-card-stock-overlay"></div>` : '';

    return `
      <div class="menu-card${isOutOfStock ? ' out-of-stock' : ''}" data-id="${item.id}">
        <div class="menu-card-img-wrap">
          ${isOutOfStock ? stockBadge : (item.badge ? `<span class="menu-card-badge ${badgeClass}">${item.badge}</span>` : '')}
          ${imgHTML}
          ${stockOverlay}
        </div>
        <div class="menu-card-body">
          <div class="menu-card-category">${categoryName}</div>
          <h3 class="menu-card-name">${item.name}</h3>
          <p class="menu-card-desc">${item.description}</p>
          <div class="menu-card-footer">
            <div class="menu-card-price">
              <span class="menu-card-price-currency">Rs. </span>${item.price}
            </div>
            ${isOutOfStock
              ? `<button class="add-to-cart-btn out-of-stock-btn" disabled>Unavailable</button>`
              : `<button class="add-to-cart-btn" data-id="${item.id}">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>
                  Add
                </button>`
            }
          </div>
        </div>
      </div>
    `;
  }

  // ─── Attach Add To Cart Handlers ───
  function attachAddToCartHandlers(container) {
    container.querySelectorAll('.add-to-cart-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const itemId = btn.dataset.id;

        // Button animation
        btn.style.transform = 'scale(0.9)';
        btn.innerHTML = `
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>
          Added!
        `;
        btn.style.pointerEvents = 'none';

        await addToCart(itemId);

        setTimeout(() => {
          btn.style.transform = '';
          btn.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>
            Add
          `;
          btn.style.pointerEvents = '';
        }, 1200);
      });
    });
  }

  // ─── Cart Operations ───
  async function addToCart(itemId) {
    const res = await api('/cart/add', {
      method: 'POST',
      body: JSON.stringify({ itemId, quantity: 1 })
    });

    if (res.success) {
      state.cart = res.data.items;
      state.cartTotal = res.data.total;
      state.cartCount = res.data.count;
      updateCartBadge();

      const item = state.menuData.items.find(i => i.id === itemId);
      showToast(`🛒 <strong>${item.name}</strong> added to cart!`);

      // Animate badge
      animateCartBadge();
    }
  }

  async function updateCartQuantity(itemId, quantity) {
    const res = await api('/cart/update', {
      method: 'PUT',
      body: JSON.stringify({ itemId, quantity })
    });

    if (res.success) {
      state.cart = res.data.items;
      state.cartTotal = res.data.total;
      state.cartCount = res.data.count;
      updateCartBadge();
      renderCart();
    }
  }

  async function removeFromCartApi(itemId) {
    const res = await api('/cart/remove/' + itemId, { method: 'DELETE' });

    if (res.success) {
      state.cart = res.data.items;
      state.cartTotal = res.data.total;
      state.cartCount = res.data.count;
      updateCartBadge();
      renderCart();

      showToast('🗑️ Item removed from cart');
    }
  }

  async function clearCartApi() {
    const res = await api('/cart/clear', { method: 'DELETE' });

    if (res.success) {
      state.cart = [];
      state.cartTotal = 0;
      state.cartCount = 0;
      updateCartBadge();
      renderCart();

      showToast('🗑️ Cart cleared');
    }
  }

  // ─── Update Cart Badge ───
  function updateCartBadge() {
    const badges = [
      document.getElementById('cart-badge'),
      document.getElementById('mobile-cart-badge')
    ];

    badges.forEach(badge => {
      if (!badge) return;
      badge.textContent = state.cartCount;
      badge.classList.toggle('visible', state.cartCount > 0);
    });
  }

  function animateCartBadge() {
    const badges = [
      document.getElementById('cart-badge'),
      document.getElementById('mobile-cart-badge')
    ];

    badges.forEach(badge => {
      if (!badge) return;
      badge.style.transform = 'scale(1.4)';
      setTimeout(() => {
        badge.style.transform = state.cartCount > 0 ? 'scale(1)' : 'scale(0)';
      }, 200);
    });
  }

  // ─── Render: Cart ───
  function renderCart() {
    const emptyEl = document.getElementById('cart-empty');
    const contentEl = document.getElementById('cart-content');
    const checkoutEl = document.getElementById('checkout-section');

    if (state.cart.length === 0) {
      emptyEl.style.display = 'block';
      contentEl.style.display = 'none';
      checkoutEl.style.display = 'none';
      return;
    }

    emptyEl.style.display = 'none';
    contentEl.style.display = 'block';
    checkoutEl.style.display = 'none';

    // Render cart items
    const list = document.getElementById('cart-items-list');
    list.innerHTML = state.cart.map((item, index) => {
      const emoji = categoryEmoji[item.category] || '🍽️';
      const hasImage = availableImages.includes(item.image);
      const imgHTML = hasImage
        ? `<img src="/images/${item.image}" alt="${item.name}">`
        : `<div class="cart-item-img-placeholder">${emoji}</div>`;

      return `
        <div class="cart-item" data-id="${item.id}" style="animation: pageIn 0.3s ease ${index * 0.05}s both;">
          <div class="cart-item-img">${imgHTML}</div>
          <div class="cart-item-info">
            <div class="cart-item-name">${item.name}</div>
            <div class="cart-item-price">Rs. ${item.price} each</div>
          </div>
          <div class="cart-item-controls">
            <div class="qty-controls">
              <button class="qty-btn qty-minus" data-id="${item.id}">−</button>
              <span class="qty-display">${item.quantity}</span>
              <button class="qty-btn qty-plus" data-id="${item.id}">+</button>
            </div>
            <div class="cart-item-total">Rs. ${item.price * item.quantity}</div>
            <button class="cart-item-remove" data-id="${item.id}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
            </button>
          </div>
        </div>
      `;
    }).join('');

    // Attach handlers
    list.querySelectorAll('.qty-minus').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = state.cart.find(i => i.id === btn.dataset.id);
        if (item && item.quantity > 1) {
          updateCartQuantity(btn.dataset.id, item.quantity - 1);
        } else {
          removeFromCartApi(btn.dataset.id);
        }
      });
    });

    list.querySelectorAll('.qty-plus').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = state.cart.find(i => i.id === btn.dataset.id);
        if (item) {
          updateCartQuantity(btn.dataset.id, item.quantity + 1);
        }
      });
    });

    list.querySelectorAll('.cart-item-remove').forEach(btn => {
      btn.addEventListener('click', () => removeFromCartApi(btn.dataset.id));
    });

    // Update summary
    const subtotal = state.cartTotal;
    const tax = Math.round(subtotal * 0.05);
    const delivery = subtotal >= 2000 ? 0 : 150;
    const total = subtotal + tax + delivery;

    document.getElementById('summary-subtotal').textContent = `Rs. ${subtotal.toLocaleString()}`;
    document.getElementById('summary-tax').textContent = `Rs. ${tax.toLocaleString()}`;
    document.getElementById('summary-delivery').textContent = delivery === 0 ? 'FREE' : `Rs. ${delivery}`;
    document.getElementById('summary-total').textContent = `Rs. ${total.toLocaleString()}`;

    const freeNote = document.getElementById('free-delivery-note');
    freeNote.style.display = subtotal >= 2000 ? 'flex' : 'none';
  }

  // ─── Checkout ───
  function showCheckout() {
    const contentEl = document.getElementById('cart-content');
    const checkoutEl = document.getElementById('checkout-section');

    contentEl.style.display = 'none';
    checkoutEl.style.display = 'block';

    // Fill preview
    const preview = document.getElementById('checkout-items-preview');
    preview.innerHTML = state.cart.map(item => `
      <div class="checkout-preview-item">
        <span>${item.name} × ${item.quantity}</span>
        <span>Rs. ${(item.price * item.quantity).toLocaleString()}</span>
      </div>
    `).join('');

    const subtotal = state.cartTotal;
    const tax = Math.round(subtotal * 0.05);
    const delivery = subtotal >= 2000 ? 0 : 150;
    const total = subtotal + tax + delivery;

    document.getElementById('checkout-total').textContent = `Rs. ${total.toLocaleString()}`;

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ─── Place Order ───
  async function placeOrder(formData) {
    // Disable button and show loading
    const placeBtn = document.getElementById('place-order-btn');
    if (placeBtn) {
      placeBtn.disabled = true;
      placeBtn.innerHTML = '⏳ Placing Order...';
    }

    const res = await api('/orders', {
      method: 'POST',
      body: JSON.stringify(formData)
    });

    if (res.success) {
      const order = res.data;

      // Update state
      state.cart = [];
      state.cartTotal = 0;
      state.cartCount = 0;
      updateCartBadge();

      // Show modal
      document.getElementById('order-id-display').textContent = '#' + order.id;

      const details = document.getElementById('order-modal-details');
      details.innerHTML = `
        ${order.items.map(i => `
          <div class="order-detail-row">
            <span>${i.name} × ${i.quantity}</span>
            <span>Rs. ${i.subtotal.toLocaleString()}</span>
          </div>
        `).join('')}
        <div class="order-detail-row">
          <span>Subtotal</span>
          <span>Rs. ${order.subtotal.toLocaleString()}</span>
        </div>
        <div class="order-detail-row">
          <span>Tax (5%)</span>
          <span>Rs. ${order.tax.toLocaleString()}</span>
        </div>
        <div class="order-detail-row">
          <span>Delivery</span>
          <span>${order.deliveryFee === 0 ? 'FREE' : 'Rs. ' + order.deliveryFee}</span>
        </div>
        <div class="order-detail-row total-row">
          <span>Total</span>
          <span>Rs. ${order.total.toLocaleString()}</span>
        </div>
      `;

      document.getElementById('order-modal').style.display = 'flex';
    } else {
      showToast('❌ Order failed: ' + (res.error || 'Unknown error'));
    }

    // Re-enable button
    if (placeBtn) {
      placeBtn.disabled = false;
      placeBtn.innerHTML = '🔥 Place Order';
    }
  }

  // ─── Toast Notifications ───
  function showToast(message) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `
      <span class="toast-icon">✅</span>
      <span class="toast-text">${message}</span>
    `;
    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('removing');
      setTimeout(() => toast.remove(), 400);
    }, 2800);
  }

  // ─── Event Listeners ───
  function setupEventListeners() {
    // Nav links
    document.querySelectorAll('[data-page]').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        navigateTo(link.dataset.page);
      });
    });

    // Hero buttons
    document.getElementById('hero-order-btn')?.addEventListener('click', () => navigateTo('menu'));
    document.getElementById('hero-menu-btn')?.addEventListener('click', () => navigateTo('menu'));
    document.getElementById('view-full-menu-btn')?.addEventListener('click', () => navigateTo('menu'));

    // Mobile navigation
    document.getElementById('hamburger')?.addEventListener('click', () => {
      document.getElementById('hamburger').classList.toggle('active');
      document.getElementById('mobile-menu').classList.toggle('open');
    });

    document.getElementById('mobile-cart-btn')?.addEventListener('click', () => navigateTo('cart'));

    // Search with debounce
    const searchInput = document.getElementById('menu-search');
    if (searchInput) {
      let searchTimeout;
      searchInput.addEventListener('input', () => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
          state.searchQuery = searchInput.value.trim();
          renderMenuGrid();
        }, 300);
      });
    }

    // Cart actions
    document.getElementById('cart-browse-btn')?.addEventListener('click', () => navigateTo('menu'));
    document.getElementById('clear-cart-btn')?.addEventListener('click', clearCartApi);
    document.getElementById('checkout-btn')?.addEventListener('click', showCheckout);
    document.getElementById('back-to-cart-btn')?.addEventListener('click', () => {
      document.getElementById('checkout-section').style.display = 'none';
      document.getElementById('cart-content').style.display = 'block';
      renderCart();
    });

    // Checkout form
    document.getElementById('checkout-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('checkout-name').value.trim();
      const phone = document.getElementById('checkout-phone').value.trim();
      const address = document.getElementById('checkout-address').value.trim();
      const notes = document.getElementById('checkout-notes').value.trim();

      if (!name || !phone) {
        showToast('❌ Please fill in name and phone number');
        return;
      }

      await placeOrder({ name, phone, address, notes });
    });

    // Order modal
    document.getElementById('order-done-btn')?.addEventListener('click', () => {
      document.getElementById('order-modal').style.display = 'none';
      document.getElementById('checkout-form').reset();
      navigateTo('menu');
    });

    // Close modal on overlay click
    document.getElementById('order-modal')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) {
        e.currentTarget.style.display = 'none';
        document.getElementById('checkout-form').reset();
        navigateTo('menu');
      }
    });

    // Navbar scroll effect
    let lastScroll = 0;
    window.addEventListener('scroll', () => {
      const scrollY = window.scrollY;
      document.getElementById('navbar').classList.toggle('scrolled', scrollY > 50);
      lastScroll = scrollY;
    });

    // Brand click goes home
    document.getElementById('nav-brand')?.addEventListener('click', (e) => {
      e.preventDefault();
      navigateTo('home');
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const modal = document.getElementById('order-modal');
        if (modal && modal.style.display !== 'none') {
          modal.style.display = 'none';
          document.getElementById('checkout-form').reset();
          navigateTo('menu');
        }
      }
    });
  }

  // ═══════════════════════════════════════════
  // ADMIN PANEL LOGIC (INTEGRATED)
  // ═══════════════════════════════════════════

  // ─── Admin State ───
  const adminState = {
    token: localStorage.getItem('wok-admin-token') || null,
    menuItems: [],
    categories: [],
    currentAdminSection: 'dashboard',
    editingItemId: null,
    isLoggedIn: false,
  };

  // ─── Admin API ───
  async function adminApi(path, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };
    if (adminState.token) {
      headers['x-admin-token'] = adminState.token;
    }
    try {
      const res = await fetch('/api/admin' + path, { ...options, headers });
      const data = await res.json();
      if (res.status === 401) {
        adminHandleUnauthorized();
        return { success: false, error: 'Unauthorized' };
      }
      return data;
    } catch (err) {
      console.error('Admin API Error:', err);
      return { success: false, error: err.message };
    }
  }

  function adminHandleUnauthorized() {
    adminState.token = null;
    adminState.isLoggedIn = false;
    localStorage.removeItem('wok-admin-token');
    adminShowLogin();
  }

  // ─── Admin Login/Logout ───
  function adminShowLogin() {
    adminState.isLoggedIn = false;
    const loginSection = document.getElementById('admin-login-section');
    const dashSection = document.getElementById('admin-dashboard-section');
    if (loginSection) loginSection.style.display = 'flex';
    if (dashSection) dashSection.style.display = 'none';
  }

  async function adminShowDashboard() {
    adminState.isLoggedIn = true;
    const loginSection = document.getElementById('admin-login-section');
    const dashSection = document.getElementById('admin-dashboard-section');
    if (loginSection) loginSection.style.display = 'none';
    if (dashSection) dashSection.style.display = 'block';
    await adminLoadDashboard();
    await adminLoadMenu();
  }

  async function adminHandleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('admin-username').value.trim();
    const password = document.getElementById('admin-password').value.trim();
    const errorEl = document.getElementById('admin-login-error');
    const btn = document.getElementById('admin-login-btn');

    errorEl.style.display = 'none';
    btn.textContent = 'Signing in...';
    btn.disabled = true;

    const res = await adminApi('/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });

    if (res.success) {
      adminState.token = res.data.token;
      localStorage.setItem('wok-admin-token', adminState.token);
      showToast('🔐 <strong>Welcome to Admin Panel!</strong>');
      adminShowDashboard();
    } else {
      errorEl.textContent = res.error || 'Invalid credentials';
      errorEl.style.display = 'block';
    }

    btn.textContent = 'Sign In';
    btn.disabled = false;
  }

  async function adminHandleLogout() {
    await adminApi('/logout', { method: 'POST' });
    adminState.token = null;
    adminState.isLoggedIn = false;
    localStorage.removeItem('wok-admin-token');
    adminShowLogin();
    showToast('👋 <strong>Logged out</strong> successfully');
  }

  // ─── Admin Init (called when navigating to admin page) ───
  async function adminInit() {
    if (adminState.token) {
      const verify = await adminApi('/verify');
      if (verify.success) {
        adminShowDashboard();
      } else {
        adminShowLogin();
      }
    } else {
      adminShowLogin();
    }
  }

  // ─── Admin Tab Navigation ───
  function adminNavigateTo(section) {
    adminState.currentAdminSection = section;

    document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active'));
    const panelEl = document.getElementById('admin-panel-' + section);
    if (panelEl) panelEl.classList.add('active');

    document.querySelectorAll('.admin-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.adminSection === section);
    });

    if (section === 'dashboard') adminLoadDashboard();
    if (section === 'orders-mgmt') adminLoadOrders();
    if (section === 'menu-mgmt') adminLoadMenu();
  }

  // ─── Admin Dashboard ───
  async function adminLoadDashboard() {
    const res = await adminApi('/dashboard');
    if (!res.success) return;
    const d = res.data;

    const el = (id) => document.getElementById(id);
    el('admin-stat-total-orders').textContent = d.totalOrders;
    el('admin-stat-revenue').textContent = 'Rs. ' + d.totalRevenue.toLocaleString();
    el('admin-stat-menu-items').textContent = d.totalItems;
    el('admin-stat-out-of-stock').textContent = d.outOfStock;
    el('admin-stat-today').textContent = d.todayOrders;
    el('admin-stat-categories').textContent = d.categories;
    el('admin-stat-available').textContent = d.availableItems;

    // Status bars
    const statusBars = el('admin-status-bars');
    const statuses = d.ordersByStatus;
    const maxOrders = Math.max(1, ...Object.values(statuses));
    const statusColors = {
      confirmed: '#3b82f6',
      preparing: '#f5a623',
      ready: '#22c55e',
      delivered: '#8b5cf6',
      cancelled: '#ef4444'
    };

    statusBars.innerHTML = Object.entries(statuses).map(([status, count]) => `
      <div class="admin-status-bar-row">
        <span class="admin-status-bar-label">${status}</span>
        <div class="admin-status-bar-track">
          <div class="admin-status-bar-fill" style="width:${(count / maxOrders * 100)}%; background:${statusColors[status]}"></div>
        </div>
        <span class="admin-status-bar-count">${count}</span>
      </div>
    `).join('');
  }

  // ─── Admin Menu Management ───
  async function adminLoadMenu() {
    const res = await adminApi('/menu');
    if (!res.success) return;
    adminState.menuItems = res.data.items;
    adminState.categories = res.data.categories;

    // Populate filter
    const filter = document.getElementById('admin-menu-category-filter');
    if (!filter) return;
    const currentVal = filter.value;
    filter.innerHTML = '<option value="all">All Categories</option>' +
      adminState.categories.map(c => `<option value="${c.id}">${c.icon} ${c.name}</option>`).join('');
    filter.value = currentVal || 'all';

    adminRenderMenuTable();
  }

  function adminRenderMenuTable() {
    const tbody = document.getElementById('admin-menu-tbody');
    const filterEl = document.getElementById('admin-menu-category-filter');
    if (!tbody || !filterEl) return;
    const filter = filterEl.value;

    let items = adminState.menuItems;
    if (filter !== 'all') {
      items = items.filter(i => i.category === filter);
    }

    tbody.innerHTML = items.map(item => {
      const cat = adminState.categories.find(c => c.id === item.category);
      const catName = cat ? cat.name : item.category;
      const catIcon = cat ? cat.icon : '';
      const hasImage = availableImages.includes(item.image);
      const emoji = categoryEmoji[item.category] || '🍽️';
      const isAvailable = item.available !== false;

      const imgHtml = hasImage
        ? `<img src="/images/${item.image}" alt="${item.name}">`
        : `<div class="admin-item-thumb-emoji">${emoji}</div>`;

      return `
        <tr class="${isAvailable ? '' : 'admin-row-disabled'}" data-id="${item.id}">
          <td>
            <div class="admin-item-cell">
              <div class="admin-item-thumb">${imgHtml}</div>
              <span class="admin-item-name">${item.name}</span>
            </div>
          </td>
          <td><span class="admin-cat-badge">${catIcon} ${catName}</span></td>
          <td><span class="admin-price-cell">Rs. ${item.price}</span></td>
          <td>
            <label class="admin-toggle-switch">
              <input type="checkbox" ${isAvailable ? 'checked' : ''} data-id="${item.id}" class="admin-stock-toggle">
              <span class="admin-toggle-slider"></span>
            </label>
            <div class="admin-stock-label ${isAvailable ? 'available' : 'unavailable'}">${isAvailable ? 'Available' : 'Out of Stock'}</div>
          </td>
        </tr>
      `;
    }).join('');

    // Attach toggle handlers
    tbody.querySelectorAll('.admin-stock-toggle').forEach(toggle => {
      toggle.addEventListener('change', async () => {
        const itemId = toggle.dataset.id;
        const available = toggle.checked;
        const res = await adminApi(`/menu/${itemId}/availability`, {
          method: 'PUT',
          body: JSON.stringify({ available })
        });
        if (res.success) {
          showToast(available ? '✅ <strong>Item available</strong>' : '🚫 <strong>Item out of stock</strong>');
          await adminLoadMenu();
          await adminLoadDashboard();
          // Also refresh customer-facing menu
          const menuRes = await api('/menu');
          if (menuRes.success) {
            state.menuData = menuRes.data;
            renderMenuGrid();
            renderPopularDishes();
          }
        } else {
          showToast('❌ Failed to update');
          toggle.checked = !available;
        }
      });
    });
  }

  // ─── Admin Orders ───
  async function adminLoadOrders() {
    const res = await adminApi('/orders');
    if (!res.success) return;
    const orders = res.data;

    const container = document.getElementById('admin-orders-list');
    if (!container) return;

    if (orders.length === 0) {
      container.innerHTML = `
        <div class="admin-empty-state">
          <span class="admin-empty-icon">📦</span>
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
        <div class="admin-order-card" data-order-id="${order.id}">
          <div class="admin-order-header">
            <div>
              <span class="admin-order-id">#${order.id}</span>
              <span class="admin-order-time">${timeStr}</span>
            </div>
            <span class="admin-order-status-badge admin-status-${order.status}">${order.status}</span>
          </div>
          <div class="admin-order-body">
            <div>
              <h4>Items Ordered</h4>
              ${order.items.map(i => `
                <div class="admin-order-item-row">
                  <span>${i.name} × ${i.quantity}</span>
                  <span>Rs. ${i.subtotal.toLocaleString()}</span>
                </div>
              `).join('')}
            </div>
            <div>
              <h4>Customer</h4>
              <div class="admin-customer-detail"><strong>${order.customer.name}</strong></div>
              <div class="admin-customer-detail">📞 ${order.customer.phone}</div>
              ${order.customer.address ? `<div class="admin-customer-detail">📍 ${order.customer.address}</div>` : ''}
              ${order.customer.notes ? `<div class="admin-customer-detail">📝 ${order.customer.notes}</div>` : ''}
            </div>
          </div>
          <div class="admin-order-footer">
            <span class="admin-order-total">Rs. ${order.total.toLocaleString()}</span>
            <select class="admin-order-status-select" data-order-id="${order.id}">
              ${statusOptions.map(s => `<option value="${s}" ${s === order.status ? 'selected' : ''}>${s.charAt(0).toUpperCase() + s.slice(1)}</option>`).join('')}
            </select>
          </div>
        </div>
      `;
    }).join('');

    // Attach status change handlers
    container.querySelectorAll('.admin-order-status-select').forEach(select => {
      select.addEventListener('change', async () => {
        const orderId = select.dataset.orderId;
        const status = select.value;
        const res = await adminApi(`/orders/${orderId}/status`, {
          method: 'PUT',
          body: JSON.stringify({ status })
        });
        if (res.success) {
          showToast(`✅ Order <strong>#${orderId}</strong> → ${status}`);
          await adminLoadOrders();
          await adminLoadDashboard();
        } else {
          showToast('❌ Failed to update status');
        }
      });
    });
  }

  // ─── Admin Event Listeners ───
  function setupAdminEventListeners() {
    // Admin login form
    document.getElementById('admin-login-form')?.addEventListener('submit', adminHandleLogin);

    // Admin logout
    document.getElementById('admin-logout-btn')?.addEventListener('click', adminHandleLogout);

    // Admin tab navigation
    document.querySelectorAll('.admin-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        adminNavigateTo(tab.dataset.adminSection);
      });
    });

    // Admin refresh buttons
    document.getElementById('admin-refresh-dashboard')?.addEventListener('click', adminLoadDashboard);
    document.getElementById('admin-refresh-orders')?.addEventListener('click', adminLoadOrders);

    // Admin category filter
    document.getElementById('admin-menu-category-filter')?.addEventListener('change', adminRenderMenuTable);

    // Footer admin link
    document.getElementById('footer-admin-link')?.addEventListener('click', (e) => {
      e.preventDefault();
      navigateTo('admin');
    });
  }

  // ─── Boot ───
  document.addEventListener('DOMContentLoaded', init);

})();
