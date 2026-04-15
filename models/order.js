const { v4: uuidv4 } = require('uuid');

// In-memory orders store
const orders = [];

function createOrder(sessionId, cartItems, customerInfo) {
  const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const tax = Math.round(subtotal * 0.05);
  const deliveryFee = subtotal >= 2000 ? 0 : 150;
  const total = subtotal + tax + deliveryFee;

  const order = {
    id: uuidv4().slice(0, 8).toUpperCase(),
    sessionId,
    items: cartItems.map(item => ({
      id: item.id,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      subtotal: item.price * item.quantity
    })),
    customer: {
      name: customerInfo.name || 'Guest',
      phone: customerInfo.phone || '',
      address: customerInfo.address || '',
      notes: customerInfo.notes || ''
    },
    subtotal,
    tax,
    deliveryFee,
    total,
    status: 'confirmed',
    createdAt: new Date().toISOString()
  };

  orders.push(order);
  return order;
}

function getOrderById(orderId) {
  return orders.find(o => o.id === orderId) || null;
}

function getOrdersBySession(sessionId) {
  return orders.filter(o => o.sessionId === sessionId);
}

// ─── Admin Functions ───

function getAllOrders() {
  // Return newest first
  return [...orders].reverse();
}

function updateOrderStatus(orderId, status) {
  const order = orders.find(o => o.id === orderId);
  if (!order) return null;
  const validStatuses = ['confirmed', 'preparing', 'ready', 'delivered', 'cancelled'];
  if (!validStatuses.includes(status)) return null;
  order.status = status;
  return order;
}

module.exports = { createOrder, getOrderById, getOrdersBySession, getAllOrders, updateOrderStatus };
