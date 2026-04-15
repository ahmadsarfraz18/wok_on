const express = require('express');
const cors = require('cors');
const path = require('path');

const menuRoutes = require('./routes/menu');
const cartRoutes = require('./routes/cart');
const orderRoutes = require('./routes/orders');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// Serve admin panel static files
app.use('/admin', express.static(path.join(__dirname, 'admin')));

// API Routes
app.use('/api/menu', menuRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', restaurant: 'Wok On - Fusion Cuisine' });
});

// Admin panel catch-all (SPA routing)
app.get('/admin/*', (req, res) => {
  res.sendFile(path.join(__dirname, 'admin', 'index.html'));
});

// Customer app catch-all (SPA routing)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Only start the listener when running directly (not on Vercel)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`\n🔥 ═══════════════════════════════════════════════════`);
    console.log(`   WOK ON - Fusion Cuisine`);
    console.log(`   "WE TURN WOK ON"`);
    console.log(``);
    console.log(`   🍽️  Customer App: http://localhost:${PORT}`);
    console.log(`   🔐 Admin Panel:  http://localhost:${PORT}/admin`);
    console.log(`🔥 ═══════════════════════════════════════════════════\n`);
  });
}

// Export for Vercel serverless
module.exports = app;
