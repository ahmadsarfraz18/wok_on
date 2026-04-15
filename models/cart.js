// In-memory cart store (keyed by session ID)
const carts = new Map();

function getCart(sessionId) {
  if (!carts.has(sessionId)) {
    carts.set(sessionId, []);
  }
  return carts.get(sessionId);
}

function addToCart(sessionId, item, quantity = 1) {
  const cart = getCart(sessionId);
  const existing = cart.find(ci => ci.id === item.id);
  
  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.push({
      id: item.id,
      name: item.name,
      price: item.price,
      image: item.image,
      category: item.category,
      quantity: quantity
    });
  }
  
  return cart;
}

function updateCartItem(sessionId, itemId, quantity) {
  const cart = getCart(sessionId);
  const index = cart.findIndex(ci => ci.id === itemId);
  
  if (index === -1) return null;
  
  if (quantity <= 0) {
    cart.splice(index, 1);
  } else {
    cart[index].quantity = quantity;
  }
  
  return cart;
}

function removeFromCart(sessionId, itemId) {
  const cart = getCart(sessionId);
  const index = cart.findIndex(ci => ci.id === itemId);
  
  if (index === -1) return null;
  
  cart.splice(index, 1);
  return cart;
}

function clearCart(sessionId) {
  carts.set(sessionId, []);
  return [];
}

function getCartTotal(sessionId) {
  const cart = getCart(sessionId);
  return cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
}

function getCartCount(sessionId) {
  const cart = getCart(sessionId);
  return cart.reduce((sum, item) => sum + item.quantity, 0);
}

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
  getCartTotal,
  getCartCount
};
