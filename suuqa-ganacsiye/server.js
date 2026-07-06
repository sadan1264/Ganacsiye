// server.js
// Suuqa Ganacsiye — backend API + static file server.
require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'change-me-now';

app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET || 'suuqa-ganacsiye-dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, maxAge: 1000 * 60 * 60 * 8 } // 8 hours
}));

// ---------- static frontend ----------
app.use(express.static(path.join(__dirname, 'public')));
app.use('/admin', express.static(path.join(__dirname, 'admin')));

// =====================================================================
// PUBLIC API — buyers browsing the marketplace
// =====================================================================

// List all approved shops with their products
app.get('/api/shops', (req, res) => {
  const shops = db.getApprovedShops().map(shop => ({
    id: shop.id,
    name: shop.name,
    phone: shop.phone,
    category: shop.category,
    location: shop.location,
    featured: shop.featured,
    products: db.getProductsByShop(shop.id).map(p => ({
      id: p.id, name: p.name, price: p.price, available: p.available
    }))
  }));
  res.json(shops);
});

// =====================================================================
// SHOP OWNER API — no login system; owner keeps a private "owner token"
// generated at signup (shown once) to prove they control their shop.
// =====================================================================

// Register a new shop — goes in as "pending" until an admin approves it
app.post('/api/shops', (req, res) => {
  const { name, phone, category, location } = req.body;
  if (!name || !phone || !category) {
    return res.status(400).json({ error: 'name, phone, and category are required.' });
  }
  const shop = db.createShop({ name, phone, category, location });
  res.status(201).json({
    id: shop.id,
    ownerToken: shop.ownerToken,
    status: shop.status,
    message: 'Shop submitted. It will appear publicly once an admin approves it.'
  });
});

// Fetch a shop + its products, using the owner token (for the owner's own dashboard)
app.get('/api/shops/:id/manage', (req, res) => {
  const { token } = req.query;
  const shop = db.getShopById(req.params.id);
  if (!shop || !db.verifyOwnerToken(shop.id, token)) {
    return res.status(403).json({ error: 'Invalid shop or owner token.' });
  }
  res.json({ shop, products: db.getProductsByShop(shop.id) });
});

// Add a product to a shop (requires owner token)
app.post('/api/shops/:id/products', (req, res) => {
  const { token, name, price } = req.body;
  const shop = db.getShopById(req.params.id);
  if (!shop || !db.verifyOwnerToken(shop.id, token)) {
    return res.status(403).json({ error: 'Invalid shop or owner token.' });
  }
  if (!name || price === undefined) {
    return res.status(400).json({ error: 'name and price are required.' });
  }
  const product = db.createProduct(shop.id, { name, price });
  res.status(201).json(product);
});

// Update a product (e.g. toggle availability) — requires owner token
app.put('/api/products/:id', (req, res) => {
  const { token, ...updates } = req.body;
  // find the shop that owns this product to verify the owner token
  const shopsAll = db.getAllShops();
  const owningShop = shopsAll.find(s => db.getProductsByShop(s.id).some(p => p.id === req.params.id));
  if (!owningShop || !db.verifyOwnerToken(owningShop.id, token)) {
    return res.status(403).json({ error: 'Invalid owner token.' });
  }
  const updated = db.updateProduct(req.params.id, updates);
  res.json(updated);
});

// Delete a product — requires owner token
app.delete('/api/products/:id', (req, res) => {
  const { token } = req.body;
  const shopsAll = db.getAllShops();
  const owningShop = shopsAll.find(s => db.getProductsByShop(s.id).some(p => p.id === req.params.id));
  if (!owningShop || !db.verifyOwnerToken(owningShop.id, token)) {
    return res.status(403).json({ error: 'Invalid owner token.' });
  }
  db.deleteProduct(req.params.id);
  res.json({ deleted: true });
});

// =====================================================================
// ADMIN API — protected by a single admin password (see .env)
// =====================================================================

function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  res.status(401).json({ error: 'Admin login required.' });
}

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body;
  if (password === ADMIN_PASSWORD) {
    req.session.isAdmin = true;
    return res.json({ success: true });
  }
  res.status(401).json({ error: 'Incorrect password.' });
});

app.post('/api/admin/logout', (req, res) => {
  req.session.destroy(() => res.json({ success: true }));
});

app.get('/api/admin/session', (req, res) => {
  res.json({ isAdmin: !!(req.session && req.session.isAdmin) });
});

app.get('/api/admin/shops', requireAdmin, (req, res) => {
  const shops = db.getAllShops().map(shop => ({
    ...shop,
    ownerToken: undefined, // never leak this to the admin UI over the wire
    productCount: db.getProductsByShop(shop.id).length
  }));
  res.json(shops);
});

app.put('/api/admin/shops/:id/status', requireAdmin, (req, res) => {
  const { status } = req.body;
  if (!['pending', 'approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'status must be pending, approved, or rejected.' });
  }
  const shop = db.updateShopStatus(req.params.id, status);
  if (!shop) return res.status(404).json({ error: 'Shop not found.' });
  res.json(shop);
});

app.put('/api/admin/shops/:id/featured', requireAdmin, (req, res) => {
  const shop = db.setShopFeatured(req.params.id, req.body.featured);
  if (!shop) return res.status(404).json({ error: 'Shop not found.' });
  res.json(shop);
});

app.delete('/api/admin/shops/:id', requireAdmin, (req, res) => {
  db.deleteShop(req.params.id);
  res.json({ deleted: true });
});

app.get('/api/admin/stats', requireAdmin, (req, res) => {
  res.json(db.getStats());
});

app.listen(PORT, () => {
  console.log(`Suuqa Ganacsiye running at http://localhost:${PORT}`);
  console.log(`Admin dashboard at http://localhost:${PORT}/admin`);
});
