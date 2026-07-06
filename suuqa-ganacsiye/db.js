// db.js
// A tiny file-based database. No native dependencies, so it deploys anywhere
// Node runs (Render, Railway, a basic VPS, etc). Swap this for Postgres/MySQL
// later without touching the routes in server.js — just keep the same
// function names and return shapes.

const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data', 'db.json');

function load() {
  if (!fs.existsSync(DATA_FILE)) {
    const initial = { shops: [], products: [] };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
}

function save(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function uid() {
  return crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);
}
const crypto = require('crypto');

// ---------- Shops ----------
function getAllShops() {
  return load().shops;
}

function getApprovedShops() {
  return load().shops.filter(s => s.status === 'approved');
}

function getShopById(id) {
  return load().shops.find(s => s.id === id) || null;
}

function createShop({ name, phone, category, location }) {
  const data = load();
  const shop = {
    id: uid(),
    ownerToken: uid(), // returned once to the owner; required to manage products later
    name,
    phone,
    category,
    location,
    status: 'pending', // pending | approved | rejected
    featured: false,
    createdAt: Date.now()
  };
  data.shops.push(shop);
  save(data);
  return shop;
}

function updateShopStatus(id, status) {
  const data = load();
  const shop = data.shops.find(s => s.id === id);
  if (!shop) return null;
  shop.status = status;
  save(data);
  return shop;
}

function setShopFeatured(id, featured) {
  const data = load();
  const shop = data.shops.find(s => s.id === id);
  if (!shop) return null;
  shop.featured = !!featured;
  save(data);
  return shop;
}

function deleteShop(id) {
  const data = load();
  data.shops = data.shops.filter(s => s.id !== id);
  data.products = data.products.filter(p => p.shopId !== id);
  save(data);
}

// ---------- Products ----------
function getProductsByShop(shopId) {
  return load().products.filter(p => p.shopId === shopId);
}

function createProduct(shopId, { name, price }) {
  const data = load();
  const product = {
    id: uid(),
    shopId,
    name,
    price,
    available: true,
    createdAt: Date.now()
  };
  data.products.push(product);
  save(data);
  return product;
}

function updateProduct(id, updates) {
  const data = load();
  const product = data.products.find(p => p.id === id);
  if (!product) return null;
  Object.assign(product, updates);
  save(data);
  return product;
}

function deleteProduct(id) {
  const data = load();
  data.products = data.products.filter(p => p.id !== id);
  save(data);
}

function verifyOwnerToken(shopId, token) {
  const shop = getShopById(shopId);
  return !!shop && shop.ownerToken === token;
}

function getStats() {
  const data = load();
  return {
    totalShops: data.shops.length,
    approvedShops: data.shops.filter(s => s.status === 'approved').length,
    pendingShops: data.shops.filter(s => s.status === 'pending').length,
    totalProducts: data.products.length
  };
}

module.exports = {
  getAllShops, getApprovedShops, getShopById, createShop, updateShopStatus,
  setShopFeatured, deleteShop, getProductsByShop, createProduct, updateProduct,
  deleteProduct, verifyOwnerToken, getStats
};
