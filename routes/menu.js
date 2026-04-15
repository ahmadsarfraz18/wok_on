const express = require('express');
const router = express.Router();
const { getCategories, getItems, getItemById, searchItems, getMenuData } = require('../models/menu');

// GET /api/menu - Get full menu (categories + items)
router.get('/', (req, res) => {
  try {
    const data = getMenuData();
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to load menu' });
  }
});

// GET /api/menu/categories - Get all categories
router.get('/categories', (req, res) => {
  try {
    const categories = getCategories();
    res.json({ success: true, data: categories });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to load categories' });
  }
});

// GET /api/menu/items - Get items (optional category filter)
router.get('/items', (req, res) => {
  try {
    const { category } = req.query;
    const items = getItems(category || null);
    res.json({ success: true, data: items });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to load items' });
  }
});

// GET /api/menu/items/:id - Get single item
router.get('/items/:id', (req, res) => {
  try {
    const item = getItemById(req.params.id);
    if (!item) {
      return res.status(404).json({ success: false, error: 'Item not found' });
    }
    res.json({ success: true, data: item });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to load item' });
  }
});

// GET /api/menu/search?q=query - Search items
router.get('/search', (req, res) => {
  try {
    const { q } = req.query;
    if (!q) {
      return res.status(400).json({ success: false, error: 'Search query required' });
    }
    const results = searchItems(q);
    res.json({ success: true, data: results });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Search failed' });
  }
});

module.exports = router;
