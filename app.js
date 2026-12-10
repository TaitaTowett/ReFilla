'use strict';

const suppliers = [
  { id: 'sunrise', name: 'Sunrise Gas & Home', initials: 'SG', area: 'Kilimani, Nairobi', distance: 1.2, brands: ['Ola', 'Total', 'Progas', 'K-gas'], products: [{ brand: 'Ola', size: 6, price: 1450 }, { brand: 'Ola', size: 13, price: 2850 }, { brand: 'Total', size: 13, price: 3100 }, { brand: 'Progas', size: 25, price: 5700 }] },
  { id: 'mwangigas', name: 'Mwangi Gas Point', initials: 'MG', area: 'Lavington, Nairobi', distance: 2.4, brands: ['Mpishi', 'Afr Gas', 'O-lake'], products: [{ brand: 'Mpishi', size: 6, price: 1350 }, { brand: 'Mpishi', size: 13, price: 2700 }, { brand: 'Afr Gas', size: 13, price: 2950 }, { brand: 'O-lake', size: 25, price: 5400 }] },
  { id: 'quickflame', name: 'QuickFlame Supplies', initials: 'QF', area: 'Kileleshwa, Nairobi', distance: 3.1, brands: ['Top Gas', 'K-gas', 'Ola'], products: [{ brand: 'Top Gas', size: 6, price: 1400 }, { brand: 'Top Gas', size: 13, price: 2800 }, { brand: 'K-gas', size: 13, price: 2900 }, { brand: 'Ola', size: 25, price: 5600 }] }
];
const $ = (selector, root = document) => root.querySelector(selector);
const safeRead = (key, fallback) => { try { const raw = localStorage.getItem(key); return !raw || raw.length > 250000 ? fallback : JSON.parse(raw) ?? fallback; } catch { return fallback; } };
const safeWrite = (key, value) => { try { const serialized = JSON.stringify(value); if (serialized.length > 250000) throw new Error('Storage limit exceeded'); localStorage.setItem(key, serialized); return true; } catch { toast('Browser storage is unavailable or full. Your changes were not saved.'); return false; } };
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const allowedBrands = new Set(['Ola', 'Total', 'Progas', 'O-lake', 'Afr Gas', 'Mpishi', 'K-gas', 'Top Gas']);
const orderStorageKey = 'refilla_orders_v2';
try { localStorage.removeItem('refilla_orders'); } catch { /* Storage can be unavailable in restricted browser contexts. */ }
function readSupplierListings() {
  const entries = safeRead('refilla_supplier_listings', []);
  if (!Array.isArray(entries)) return [];
  return entries.slice(0, 100).flatMap(item => {
    if (!item || typeof item !== 'object' || typeof item.id !== 'string' || !/^local-\d{1,16}$/.test(item.id) || typeof item.name !== 'string' || typeof item.area !== 'string') return [];
    const products = Array.isArray(item.products) ? item.products.slice(0, 20).filter(product => product && allowedBrands.has(product.brand) && [6, 13, 25].includes(Number(product.size)) && Number.isInteger(Number(product.price)) && Number(product.price) > 0 && Number(product.price) <= 100000).map(product => ({ brand: product.brand, size: Number(product.size), price: Number(product.price) })) : [];
    if (!item.name.trim() || !item.area.trim() || !products.length) return [];
    return [{ id: item.id, name: item.name.slice(0, 100), initials: item.name.trim().split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase(), area: item.area.slice(0, 100), demo: true, products }];
  });
}
function readOrders() {
  const entries = safeRead(orderStorageKey, []);
  if (!Array.isArray(entries)) return [];
  return entries.filter(item => item && typeof item === 'object' && typeof item.reference === 'string' && /^RF-[A-F0-9]{24}$/.test(item.reference) && typeof item.supplier === 'string' && allowedBrands.has(item.brand) && [6, 13, 25].includes(Number(item.size)) && Number.isInteger(Number(item.price)) && Number(item.price) > 0).map(item => ({ reference: item.reference, supplier: item.supplier.slice(0, 100), brand: item.brand, size: Number(item.size), price: Number(item.price), status: 'Order received' })).slice(-50);
}
let currentArea = 'Nairobi, Kenya';
let selectedProduct = null;
let toastTimer;
function toast(message) { const node = $('#toast'); node.textContent = message; node.classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => node.classList.remove('visible'), 3000); }
function formatKES(price) { return `KES ${Number(price).toLocaleString('en-KE')}`; }
function renderSuppliers() {
  const brand = $('#brand-filter').value;
  const area = currentArea.toLocaleLowerCase();
  const listings = readSupplierListings();
  const all = [...listings, ...suppliers].filter(item => !item.area || item.area.toLocaleLowerCase().includes(area.split(',')[0]) || area.includes('nairobi') || !area);
  const cards = all.map(supplier => {
    const products = (supplier.products || []).filter(item => brand === 'all' || item.brand === brand);
    if (!products.length) return '';
    return `<article class="supplier-card"><div class="card-top"><span class="supplier-avatar">${escapeHTML(supplier.initials || supplier.name.slice(0, 2).toUpperCase())}</span><span class="verified">● &nbsp;${supplier.demo ? 'NEW LISTING' : 'LOCAL SUPPLIER'}</span></div><h3>${escapeHTML(supplier.name)}</h3><div class="supplier-location">⌖ &nbsp;${escapeHTML(supplier.area)} <span class="distance">· ${supplier.distance ? `${supplier.distance} km` : 'serves your area'}</span></div><div class="brand-tags">${[...new Set(products.map(p => p.brand))].map(tag => `<span class="brand-tag">${escapeHTML(tag)}</span>`).join('')}</div>${products.map(product => `<div class="product-row"><div class="product-info"><b>${escapeHTML(product.brand)} LPG</b><small>${Number(product.size)} kg cylinder</small></div><div class="price">${formatKES(product.price)} <small>/ refill</small></div></div>`).join('')}<button class="card-order" data-supplier="${escapeHTML(supplier.id)}" data-product="${escapeHTML(products[0].brand)}">Order this refill →</button></article>`;
  }).filter(Boolean);
  $('#supplier-grid').innerHTML = cards.join('');
  $('#empty-state').hidden = cards.length > 0;
  $('#result-count').textContent = `${cards.length} SUPPLIER${cards.length === 1 ? '' : 'S'}`;
  $('#results-location').textContent = `NEAR ${currentArea.toLocaleUpperCase()}`;
  $('#supplier-grid').querySelectorAll('.card-order').forEach(button => button.addEventListener('click', () => openOrder(button.dataset.supplier, button.dataset.product)));
}
function openOrder(supplierId, brand) {
  const custom = readSupplierListings();
  const supplier = [...custom, ...suppliers].find(item => item.id === supplierId);
  if (!supplier) return;
  const product = (supplier.products || []).find(item => item.brand === brand);
  if (!product) return;
  selectedProduct = { supplier, product };
  $('#order-summary').textContent = `${supplier.name} · ${product.brand} ${product.size} kg refill · ${formatKES(product.price)} · ${supplier.area}`;
  $('#order-form').hidden = false;
  $('#order-success').hidden = true;
  $('#order-form').reset();
  $('#order-dialog').showModal();
}
function makeReference() { const bytes = crypto.getRandomValues(new Uint8Array(12)); return `RF-${Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase()}`; }
$('#brand-filter').innerHTML += [...new Set(suppliers.flatMap(s => s.brands))].sort().map(brand => `<option value="${escapeHTML(brand)}">${escapeHTML(brand)}</option>`).join('');
$('#brand-filter').addEventListener('change', renderSuppliers);
$('#location-form').addEventListener('submit', event => {
  event.preventDefault();
  const value = $('#location-input').value.trim().slice(0, 80);
  if (!value) return;
  currentArea = value.includes(',') ? value : `${value}, Nairobi`;
  renderSuppliers();
  $('#suppliers').scrollIntoView({ behavior: 'smooth' });
});
$('#use-location').addEventListener('click', () => {
  if (!('geolocation' in navigator)) { toast('Location is unavailable in this browser. Enter your neighbourhood instead.'); return; }
  $('#use-location').textContent = 'Finding your location…';
  navigator.geolocation.getCurrentPosition(position => {
    currentArea = `Location ${position.coords.latitude.toFixed(3)}, ${position.coords.longitude.toFixed(3)}`;
    $('#location-input').value = currentArea;
    $('#use-location').textContent = '◎  Use my current location';
    renderSuppliers();
    $('#suppliers').scrollIntoView({ behavior: 'smooth' });
  }, () => { $('#use-location').textContent = '◎  Use my current location'; toast('Location permission was not granted. You can enter your neighbourhood instead.'); }, { timeout: 8000, maximumAge: 60000 });
});
$('#order-form').addEventListener('submit', event => {
  event.preventDefault();
  if (!selectedProduct) return;
  const reference = makeReference();
  const order = { reference, supplier: selectedProduct.supplier.name, brand: selectedProduct.product.brand, size: selectedProduct.product.size, price: selectedProduct.product.price };
  if (safeWrite(orderStorageKey, [...readOrders(), order].slice(-50))) {
    $('#order-form').hidden = true;
    $('#order-success').hidden = false;
    $('#order-success').textContent = `Preview order saved. Reference: ${reference}. Track it below; the supplier has not been notified.`;
    $('#tracking-input').value = reference;
  }
});
$('#track-form').addEventListener('submit', event => {
  event.preventDefault();
  const reference = $('#tracking-input').value.trim().toUpperCase().slice(0, 24);
  const order = readOrders().find(item => item.reference === reference);
  const result = $('#tracking-result');
  result.textContent = order ? `${order.status} · ${order.supplier} · ${order.brand} ${order.size} kg · ${formatKES(order.price)}. This is a local preview; the supplier has not received the order.` : 'No local preview order found for that reference.';
});
$('#join-button').addEventListener('click', () => { $('#supplier-form').hidden = false; $('#supplier-success').hidden = true; $('#supplier-form').reset(); $('#supplier-dialog').showModal(); });
$('#supplier-form').addEventListener('submit', event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const name = String(form.get('business')).trim().slice(0, 100);
  const area = String(form.get('area')).trim().slice(0, 100);
  if (!name || !area) return;
  const brand = String(form.get('brand')).trim().slice(0, 30);
  const size = Number(form.get('size'));
  const price = Number(form.get('price'));
  if (!allowedBrands.has(brand) || ![6, 13, 25].includes(size) || !Number.isInteger(price) || price < 1 || price > 100000) { toast('Choose a valid brand, cylinder size, and refill price.'); return; }
  const id = `local-${Date.now()}`;
  const entry = { id, name, area, demo: true, products: [{ brand, size, price }] };
  const existing = readSupplierListings();
  if (safeWrite('refilla_supplier_listings', [entry, ...existing].slice(0, 100))) {
    $('#supplier-form').hidden = true;
    $('#supplier-success').hidden = false;
    $('#supplier-success').textContent = `Thanks, ${name}. Your ${brand} ${size} kg listing at ${formatKES(price)} is saved on this device. Secure server-backed M-PESA activation is required to publish.`;
    renderSuppliers();
    toast('Supplier profile draft saved in this browser.');
  }
});
document.querySelectorAll('.dialog-close').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
document.querySelectorAll('dialog').forEach(dialog => dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); }));
document.querySelectorAll('[data-scroll]').forEach(button => button.addEventListener('click', () => document.getElementById(button.dataset.scroll).scrollIntoView({ behavior: 'smooth' })));
const menuButton = $('.menu-button');
menuButton.addEventListener('click', () => { const open = menuButton.getAttribute('aria-expanded') === 'true'; menuButton.setAttribute('aria-expanded', String(!open)); menuButton.setAttribute('aria-label', open ? 'Open navigation' : 'Close navigation'); $('nav').classList.toggle('open', !open); });
document.querySelectorAll('nav a').forEach(link => link.addEventListener('click', () => { $('nav').classList.remove('open'); menuButton.setAttribute('aria-expanded', 'false'); menuButton.setAttribute('aria-label', 'Open navigation'); }));
renderSuppliers();
if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => navigator.serviceWorker.register(new URL('service-worker.js', document.baseURI)).catch(() => {}), { once: true });
}
