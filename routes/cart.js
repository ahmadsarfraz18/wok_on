const express = require('express');
const router = express.Router();
const { getCart, addToCart, updateCartItem, removeFromCart, clearCart, getCartTotal, getCartCount } = require('../models/cart');
const { getItemById } = require('../models/menu');

// GET /api/cart - Get cart contents
router.get('/', (req, res) => {
  const sessionId = req.headers['x-session-id'] || 'default';
  const cart = getCart(sessionId);
  const total = getCartTotal(sessionId);
  const count = getCartCount(sessionId);
  res.json({ success: true, data: { items: cart, total, count } });
});

// POST /api/cart/add - Add item to cart
router.post('/add', (req, res) => {
  const sessionId = req.headers['x-session-id'] || 'default';
  const { itemId, quantity } = req.body;

  if (!itemId) {
    return res.status(400).json({ success: false, error: 'Item ID required' });
  }

  const menuItem = getItemById(itemId);
  if (!menuItem) {
    return res.status(404).json({ success: false, error: 'Item not found' });
  }

  // Check stock availability
  if (menuItem.available === false) {
    return res.status(400).json({ success: false, error: 'Item is currently out of stock' });
  }

  const cart = addToCart(sessionId, menuItem, quantity || 1);
  const total = getCartTotal(sessionId);
  const count = getCartCount(sessionId);
  res.json({ success: true, data: { items: cart, total, count } });
});

// PUT /api/cart/update - Update item quantity
router.put('/update', (req, res) => {
  const sessionId = req.headers['x-session-id'] || 'default';
  const { itemId, quantity } = req.body;

  if (!itemId || quantity === undefined) {
    return res.status(400).json({ success: false, error: 'Item ID and quantity required' });
  }

  const cart = updateCartItem(sessionId, itemId, quantity);
  if (!cart) {
    return res.status(404).json({ success: false, error: 'Item not in cart' });
  }

  const total = getCartTotal(sessionId);
  const count = getCartCount(sessionId);
  res.json({ success: true, data: { items: cart, total, count } });
});

// DELETE /api/cart/remove/:itemId - Remove item from cart
router.delete('/remove/:itemId', (req, res) => {
  const sessionId = req.headers['x-session-id'] || 'default';
  const cart = removeFromCart(sessionId, req.params.itemId);

  if (!cart) {
    return res.status(404).json({ success: false, error: 'Item not in cart' });
  }

  const total = getCartTotal(sessionId);
  const count = getCartCount(sessionId);
  res.json({ success: true, data: { items: cart, total, count } });
});

// DELETE /api/cart/clear - Clear entire cart
router.delete('/clear', (req, res) => {
  const sessionId = req.headers['x-session-id'] || 'default';
  clearCart(sessionId);
  res.json({ success: true, data: { items: [], total: 0, count: 0 } });
});

module.exports = router;
