'use strict';

const suppliers = [
  { id: 'sunrise', name: 'Sunrise Gas & Home', initials: 'SG', area: 'Kilimani, Nairobi', distance: 1.2, brands: ['Ola', 'Total', 'Progas', 'K-gas'], products: [{ brand: 'Ola', size: 6, price: 1450 }, { brand: 'Ola', size: 13, price: 2850 }, { brand: 'Total', size: 13, price: 3100 }, { brand: 'Progas', size: 25, price: 5700 }] },
  { id: 'mwangigas', name: 'Mwangi Gas Point', initials: 'MG', area: 'Lavington, Nairobi', distance: 2.4, brands: ['Mpishi', 'Afr Gas', 'O-lake'], products: [{ brand: 'Mpishi', size: 6, price: 1350 }, { brand: 'Mpishi', size: 13, price: 2700 }, { brand: 'Afr Gas', size: 13, price: 2950 }, { brand: 'O-lake', size: 25, price: 5400 }] },
  { id: 'quickflame', name: 'QuickFlame Supplies', initials: 'QF', area: 'Kileleshwa, Nairobi', distance: 3.1, brands: ['Top Gas', 'K-gas', 'Ola'], products: [{ brand: 'Top Gas', size: 6, price: 1400 }, { brand: 'Top Gas', size: 13, price: 2800 }, { brand: 'K-gas', size: 13, price: 2900 }, { brand: 'Ola', size: 25, price: 5600 }] }
];
const $ = (selector, root = document) => root.querySelector(selector);
const safeRead = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const safeWrite = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { toast('Browser storage is unavailable. Your changes were not saved.'); return false; } };
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
let currentArea = 'Nairobi, Kenya';
let selectedProduct = null;
let toastTimer;
function toast(message) { const node = $('#toast'); node.textContent = message; node.classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => node.classList.remove('visible'), 3000); }
function formatKES(price) { return `KES ${Number(price).toLocaleString('en-KE')}`; }
function renderSuppliers() {
  const brand = $('#brand-filter').value;
  const area = currentArea.toLocaleLowerCase();
  const listings = safeRead('refilla_supplier_listings', []);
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
  const custom = safeRead('refilla_supplier_listings', []);
  const supplier = [...custom, ...suppliers].find(item => item.id === supplierId);
  if (!supplier) return;
  const product = (supplier.products || []).find(item => item.brand === brand);
  selectedProduct = { supplier, product };
  $('#order-summary').textContent = `${supplier.name} · ${product.brand} ${product.size} kg refill · ${formatKES(product.price)} · ${supplier.area}`;
  $('#order-form').hidden = false;
  $('#order-success').hidden = true;
  $('#order-form').reset();
  $('#order-dialog').showModal();
}
function makeReference() { return `RF-${Math.floor(100000 + Math.random() * 900000)}`; }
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
  const form = new FormData(event.currentTarget);
  const reference = makeReference();
  const order = { reference, supplier: selectedProduct.supplier.name, brand: selectedProduct.product.brand, size: selectedProduct.product.size, price: selectedProduct.product.price, name: String(form.get('name')).trim().slice(0, 80), phone: String(form.get('phone')).trim().slice(0, 16), address: String(form.get('address')).trim().slice(0, 160), status: 'Order received', created: new Date().toISOString() };
  if (safeWrite('refilla_orders', [...safeRead('refilla_orders', []), order])) {
    $('#order-form').hidden = true;
    $('#order-success').hidden = false;
    $('#order-success').innerHTML = `Order request saved. Your reference is <b>${escapeHTML(reference)}</b>.<br>Track its preview status below. The supplier has not been notified.`;
    $('#tracking-input').value = reference;
  }
});
$('#track-form').addEventListener('submit', event => {
  event.preventDefault();
  const reference = $('#tracking-input').value.trim().toUpperCase().slice(0, 24);
  const order = safeRead('refilla_orders', []).find(item => item.reference === reference);
  const result = $('#tracking-result');
  result.textContent = order ? `${order.status} · ${order.supplier} · ${order.brand} ${order.size} kg · ${formatKES(order.price)}. This is a local preview; the supplier has not received the order.` : 'No local preview order found for that reference.';
});
$('#join-button').addEventListener('click', () => { $('#supplier-form').hidden = false; $('#supplier-success').hidden = true; $('#supplier-form').reset(); $('#supplier-dialog').showModal(); });
$('#supplier-form').addEventListener('submit', event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const name = String(form.get('business')).trim().slice(0, 100);
  const phone = String(form.get('phone')).trim().slice(0, 16);
  const area = String(form.get('area')).trim().slice(0, 100);
  if (!name || !phone || !area) return;
  const brand = String(form.get('brand')).trim().slice(0, 30);
  const size = Number(form.get('size'));
  const price = Number(form.get('price'));
  if (![13, 25].includes(size) || !Number.isInteger(price) || price < 1 || price > 100000) { toast('Enter a valid size and refill price.'); return; }
  const id = `local-${Date.now()}`;
  const entry = { id, name, initials: name.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase(), area, demo: true, products: [{ brand, size, price }] };
  const existing = safeRead('refilla_supplier_listings', []);
  if (safeWrite('refilla_supplier_listings', [entry, ...existing])) {
    $('#supplier-form').hidden = true;
    $('#supplier-success').hidden = false;
    $('#supplier-success').innerHTML = `Thanks, ${escapeHTML(name)}. Your ${escapeHTML(brand)} ${size} kg listing at ${formatKES(price)} is saved on this device. Secure server backed M-PESA activation is required to publish.`;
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
