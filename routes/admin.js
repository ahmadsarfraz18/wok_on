const express = require('express');
const router = express.Router();
const { getAllItemsAdmin, setItemAvailability, updateItemPrice, getMenuData } = require('../models/menu');
const { getAllOrders, updateOrderStatus } = require('../models/order');

// Simple admin credentials
const ADMIN_USER = 'admin';
const ADMIN_PASS = 'admin123';

// In-memory admin sessions
const adminSessions = new Set();

// ─── Auth Middleware ───
function requireAdmin(req, res, next) {
  const token = req.headers['x-admin-token'];
  if (!token || !adminSessions.has(token)) {
    return res.status(401).json({ success: false, error: 'Unauthorized. Please login.' });
  }
  next();
}

// POST /api/admin/login
router.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    const token = 'admin_' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
    adminSessions.add(token);
    res.json({ success: true, data: { token, message: 'Login successful' } });
  } else {
    res.status(401).json({ success: false, error: 'Invalid credentials' });
  }
});

// POST /api/admin/logout
router.post('/logout', requireAdmin, (req, res) => {
  const token = req.headers['x-admin-token'];
  adminSessions.delete(token);
  res.json({ success: true, message: 'Logged out' });
});

// GET /api/admin/verify - Verify token is valid
router.get('/verify', requireAdmin, (req, res) => {
  res.json({ success: true, message: 'Token valid' });
});

// ─── Dashboard Stats ───
// GET /api/admin/dashboard
router.get('/dashboard', requireAdmin, (req, res) => {
  const menu = getMenuData();
  const orders = getAllOrders();
  const totalRevenue = orders
    .filter(o => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.total, 0);
  const todayOrders = orders.filter(o => {
    const orderDate = new Date(o.createdAt).toDateString();
    return orderDate === new Date().toDateString();
  });

  res.json({
    success: true,
    data: {
      totalItems: menu.items.length,
      availableItems: menu.items.filter(i => i.available !== false).length,
      outOfStock: menu.items.filter(i => i.available === false).length,
      totalOrders: orders.length,
      todayOrders: todayOrders.length,
      totalRevenue,
      categories: menu.categories.length,
      ordersByStatus: {
        confirmed: orders.filter(o => o.status === 'confirmed').length,
        preparing: orders.filter(o => o.status === 'preparing').length,
        ready: orders.filter(o => o.status === 'ready').length,
        delivered: orders.filter(o => o.status === 'delivered').length,
        cancelled: orders.filter(o => o.status === 'cancelled').length,
      }
    }
  });
});

// ─── Menu Management ───
// GET /api/admin/menu - Get all items for admin
router.get('/menu', requireAdmin, (req, res) => {
  const items = getAllItemsAdmin();
  const categories = getMenuData().categories;
  res.json({ success: true, data: { items, categories } });
});

// PUT /api/admin/menu/:itemId/availability - Toggle stock
router.put('/menu/:itemId/availability', requireAdmin, (req, res) => {
  const { available } = req.body;
  if (typeof available !== 'boolean') {
    return res.status(400).json({ success: false, error: 'available must be boolean' });
  }
  const item = setItemAvailability(req.params.itemId, available);
  if (!item) {
    return res.status(404).json({ success: false, error: 'Item not found' });
  }
  res.json({ success: true, data: item });
});

// PUT /api/admin/menu/:itemId/price - Update price
router.put('/menu/:itemId/price', requireAdmin, (req, res) => {
  const { price } = req.body;
  if (typeof price !== 'number' || price <= 0) {
    return res.status(400).json({ success: false, error: 'Price must be a positive number' });
  }
  const item = updateItemPrice(req.params.itemId, price);
  if (!item) {
    return res.status(404).json({ success: false, error: 'Item not found' });
  }
  res.json({ success: true, data: item });
});

// ─── Order Management ───
// GET /api/admin/orders - Get all orders
router.get('/orders', requireAdmin, (req, res) => {
  const orders = getAllOrders();
  res.json({ success: true, data: orders });
});

// PUT /api/admin/orders/:orderId/status - Update order status
router.put('/orders/:orderId/status', requireAdmin, (req, res) => {
  const { status } = req.body;
  const order = updateOrderStatus(req.params.orderId, status);
  if (!order) {
    return res.status(404).json({ success: false, error: 'Order not found or invalid status' });
  }
  res.json({ success: true, data: order });
});

module.exports = router;
