const $ = s => document.querySelector(s);
const API = 'https://fakestoreapi.com/products';
// Demo rates: change these if needed
const TAX_RATE = 0.08, SHIPPING = 5.99, FREE_SHIPPING_FROM = 100;
const money = n => '$' + n.toFixed(2);

let products = [], filter = 'all';
let cart = loadCart();

function loadCart() {
  try { return JSON.parse(localStorage.getItem('cart')) || []; } catch { return []; }
}
function saveAndRender() {
  try { localStorage.setItem('cart', JSON.stringify(cart)); } catch {}
  renderCart();
}
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function button(text, onclick, className) {
  const b = el('button', className, text);
  b.onclick = onclick;
  return b;
}
function image(src, alt) {
  const img = el('img');
  img.src = src;
  img.alt = alt;
  img.loading = 'lazy';
  return img;
}

async function fetchProducts() {
  $('#message').textContent = 'Loading products…';
  $('#retry').hidden = true;
  try {
    const res = await fetch(API);
    if (!res.ok) throw new Error(res.status);
    products = await res.json();
    renderProducts();
  } catch {
    $('#message').textContent = 'Could not load products. Check your internet connection.';
    $('#retry').hidden = false;
  }
}

function renderProducts() {
  const q = $('#search').value.trim().toLowerCase();
  const shown = products.filter(p =>
    (filter === 'all' || (filter === 'clothing' ? p.category.includes('clothing') : p.category === filter)) &&
    p.title.toLowerCase().includes(q));
  $('#message').textContent = shown.length ? '' : 'No products found.';
  $('#grid').replaceChildren(...shown.map(p => {
    const card = el('article', 'card');
    const badge = p.rating.rate >= 4.5 ? 'Top rated' : p.rating.count >= 400 ? 'Popular'
      : p.category === 'jewelery' ? 'Jewelry' : p.category;
    card.append(
      image(p.image, p.title),
      el('span', 'badge', badge),
      el('h3', '', p.title),
      el('p', '', `★ ${p.rating.rate} (${p.rating.count} reviews)`),
      el('p', 'price', money(p.price)),
      button('Add to cart', () => addToCart(p.id), 'primary'));
    return card;
  }));
}

function addToCart(id) {
  const item = cart.find(i => i.id === id);
  if (item) item.qty++;
  else {
    const { title, price, image } = products.find(p => p.id === id);
    cart.push({ id, title, price, image, qty: 1 });
  }
  saveAndRender();
  openCart(true);
}
function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  saveAndRender();
}
function updateQuantity(id, change) {
  const item = cart.find(i => i.id === id);
  item.qty += change;
  if (item.qty < 1) removeFromCart(id);
  else saveAndRender();
}
function calculateTotal() {
  // Work in cents to avoid decimal rounding errors
  const sub = cart.reduce((sum, i) => sum + Math.round(i.price * 100) * i.qty, 0);
  const tax = Math.round(sub * TAX_RATE);
  const ship = !sub || sub >= FREE_SHIPPING_FROM * 100 ? 0 : Math.round(SHIPPING * 100);
  return { subtotal: sub / 100, tax: tax / 100, shipping: ship / 100, total: (sub + tax + ship) / 100 };
}

function renderCart() {
  $('#items').replaceChildren(...cart.map(i => {
    const li = el('li');
    const info = el('div');
    const qty = el('div', 'qty');
    const minus = button('−', () => updateQuantity(i.id, -1));
    const plus = button('+', () => updateQuantity(i.id, 1));
    minus.ariaLabel = 'Decrease quantity';
    plus.ariaLabel = 'Increase quantity';
    qty.append(minus, el('span', '', i.qty), plus, button('Remove', () => removeFromCart(i.id)));
    info.append(el('p', '', i.title), el('p', '', `${money(i.price)} × ${i.qty} = ${money(i.price * i.qty)}`), qty);
    li.append(image(i.image, ''), info);
    return li;
  }));
  if (!cart.length) $('#items').append(el('p', '', 'Your cart is empty.'));

  const t = calculateTotal();
  const lines = [['Subtotal', t.subtotal], ['Tax (8%)', t.tax], ['Shipping', t.shipping], ['Total', t.total]];
  $('#totals').replaceChildren(...lines.map(([label, value]) => {
    const row = el('div', label === 'Total' ? 'row total' : 'row');
    row.append(el('span', '', label), el('span', '', money(value)));
    return row;
  }));
  $('#count').textContent = cart.reduce((n, i) => n + i.qty, 0);
  $('#checkout').disabled = !cart.length;
}

function openCart(open) {
  $('#drawer').classList.toggle('open', open);
  $('#drawer').inert = !open;
  $('#overlay').hidden = !open;
}

$('#open-cart').onclick = () => openCart(true);
$('#close-cart').onclick = $('#overlay').onclick = () => openCart(false);
document.addEventListener('keydown', e => { if (e.key === 'Escape') openCart(false); });
$('#search').oninput = renderProducts;
$('#retry').onclick = fetchProducts;
$('#filters').onclick = e => {
  if (!e.target.dataset.filter) return;
  filter = e.target.dataset.filter;
  document.querySelectorAll('#filters button').forEach(b => b.classList.toggle('active', b === e.target));
  renderProducts();
};
$('#checkout').onclick = () => {
  openCart(false);
  $('#order').hidden = false;
  $('#confirm').hidden = true;
  $('#due').textContent = 'Amount payable: ' + money(calculateTotal().total);
  $('#modal').showModal();
};
$('#order').onsubmit = e => {
  e.preventDefault();
  const id = 'SN-' + Date.now().toString().slice(-6);
  $('#confirm-text').textContent = `Thank you, ${$('#name').value}. Order ${id} for ${money(calculateTotal().total)} has been placed (demo).`;
  cart = [];
  saveAndRender();
  e.target.reset();
  $('#order').hidden = true;
  $('#confirm').hidden = false;
};
$('#cancel').onclick = $('#done').onclick = () => $('#modal').close();

renderCart();
fetchProducts();