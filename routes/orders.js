const express = require('express');
const router = express.Router();
const { createOrder, getOrderById, getOrdersBySession } = require('../models/order');
const { getCart, clearCart, getCartCount } = require('../models/cart');

// POST /api/orders - Place a new order
router.post('/', (req, res) => {
  const sessionId = req.headers['x-session-id'] || 'default';
  const cart = getCart(sessionId);
  const count = getCartCount(sessionId);

  if (count === 0) {
    return res.status(400).json({ success: false, error: 'Cart is empty' });
  }

  const { name, phone, address, notes } = req.body;

  if (!name || !phone) {
    return res.status(400).json({ success: false, error: 'Name and phone number required' });
  }

  const order = createOrder(sessionId, cart, { name, phone, address, notes });
  clearCart(sessionId);

  res.status(201).json({ success: true, data: order });
});

// GET /api/orders/:id - Get order details
router.get('/:id', (req, res) => {
  const order = getOrderById(req.params.id);
  if (!order) {
    return res.status(404).json({ success: false, error: 'Order not found' });
  }
  res.json({ success: true, data: order });
});

// GET /api/orders - Get all orders for session
router.get('/', (req, res) => {
  const sessionId = req.headers['x-session-id'] || 'default';
  const orders = getOrdersBySession(sessionId);
  res.json({ success: true, data: orders });
});

module.exports = router;
