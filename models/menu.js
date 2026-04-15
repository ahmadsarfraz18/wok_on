const fs = require('fs');
const path = require('path');

const menuDataPath = path.join(__dirname, '..', 'data', 'menu.json');

// In-memory stock status and price overrides (persists during server session)
const stockStatus = new Map();  // itemId -> boolean (true = available)
const priceOverrides = new Map(); // itemId -> number

// Initialize stock: all available by default
function initStock() {
  const data = _readFile();
  data.items.forEach(item => {
    if (!stockStatus.has(item.id)) {
      stockStatus.set(item.id, true);
    }
  });
}

function _readFile() {
  const raw = fs.readFileSync(menuDataPath, 'utf-8');
  return JSON.parse(raw);
}

function getMenuData() {
  const data = _readFile();
  // Merge runtime stock + price overrides
  data.items = data.items.map(item => ({
    ...item,
    price: priceOverrides.has(item.id) ? priceOverrides.get(item.id) : item.price,
    available: stockStatus.has(item.id) ? stockStatus.get(item.id) : true
  }));
  return data;
}

function getCategories() {
  return _readFile().categories;
}

function getItems(categoryId = null) {
  const data = getMenuData();
  if (categoryId) {
    return data.items.filter(item => item.category === categoryId);
  }
  return data.items;
}

function getItemById(itemId) {
  const data = getMenuData();
  return data.items.find(item => item.id === itemId) || null;
}

function searchItems(query) {
  const data = getMenuData();
  const q = query.toLowerCase();
  return data.items.filter(item =>
    item.name.toLowerCase().includes(q) ||
    item.description.toLowerCase().includes(q) ||
    item.category.toLowerCase().includes(q)
  );
}

// ─── Admin Functions ───

function setItemAvailability(itemId, available) {
  stockStatus.set(itemId, available);
  return getItemById(itemId);
}

function updateItemPrice(itemId, newPrice) {
  if (newPrice <= 0) return null;
  priceOverrides.set(itemId, newPrice);
  return getItemById(itemId);
}

function getAllItemsAdmin() {
  return getMenuData().items;
}

// Init on module load
initStock();

module.exports = {
  getCategories,
  getItems,
  getItemById,
  searchItems,
  getMenuData,
  setItemAvailability,
  updateItemPrice,
  getAllItemsAdmin
};
