const $ = s => document.querySelector(s);
const nav = $('#nav'), menu = $('#menu'), theme = $('#theme'), modal = $('#modal');

menu.onclick = () => menu.setAttribute('aria-expanded', nav.classList.toggle('open'));
nav.onclick = () => { nav.classList.remove('open'); menu.setAttribute('aria-expanded', false); };

function setTheme(t) {
  document.documentElement.dataset.theme = t;
  theme.textContent = t === 'dark' ? 'Light mode' : 'Dark mode';
  try { localStorage.setItem('theme', t); } catch {}
}
let saved;
try { saved = localStorage.getItem('theme'); } catch {}
setTheme(saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
theme.onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');

document.querySelectorAll('.more').forEach(b => b.onclick = () => {
  $('#m-title').textContent = b.closest('article').querySelector('h3').textContent;
  $('#m-text').textContent = b.dataset.detail;
  modal.showModal();
});