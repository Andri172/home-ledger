// HomeLedger entry point: hash routing between the five pages.
//
// Routes: #/ dashboard, #/transactions, #/budgets, #/goals, #/reports.
// Pages ask for a redraw by dispatching 'hl-rerender' on the window (after a
// store change); the charts are canvas, so a window resize redraws too.

import { dashboardPage, transactionsPage, budgetsPage, goalsPage, reportsPage } from './views.js';
import { clearDemoData } from './store.js';

const PAGES = {
  '/': dashboardPage,
  '/transactions': transactionsPage,
  '/budgets': budgetsPage,
  '/goals': goalsPage,
  '/reports': reportsPage,
};

const main = document.querySelector('#app');
const navItems = document.querySelectorAll('.nav a');

function route() {
  const hash = window.location.hash.replace(/^#/, '');
  return PAGES[hash] ? hash : '/';
}

function show() {
  const path = route();
  navItems.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + path));
  PAGES[path](main);
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', show);
window.addEventListener('hl-rerender', () => PAGES[route()](main));

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => PAGES[route()](main), 180);
});

document.querySelector('#reset-demo').addEventListener('click', () => {
  clearDemoData();
  window.dispatchEvent(new CustomEvent('hl-rerender'));
});

show();
