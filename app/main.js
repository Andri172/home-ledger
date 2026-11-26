// HomeLedger entry point: hash routing between the five pages.
//
// Routes: #/ dashboard, #/transactions, #/budgets, #/goals, #/reports.
// Views ask for a redraw by dispatching 'hl-rerender' on the window (after a
// store change); charts are canvas, so a window resize redraws too.

import { dashboardView, transactionsView, budgetsView, goalsView, reportsView } from './views.js';
import { resetDemoData } from './store.js';

const ROUTES = {
  '/': dashboardView,
  '/transactions': transactionsView,
  '/budgets': budgetsView,
  '/goals': goalsView,
  '/reports': reportsView,
};

const main = document.querySelector('#app');
const navLinks = document.querySelectorAll('.nav a');

function currentPath() {
  const hash = window.location.hash.replace(/^#/, '');
  return ROUTES[hash] ? hash : '/';
}

function render() {
  const path = currentPath();
  navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + path));
  ROUTES[path](main);
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', render);
window.addEventListener('hl-rerender', () => ROUTES[currentPath()](main));

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => ROUTES[currentPath()](main), 180);
});

document.querySelector('#reset-demo').addEventListener('click', () => {
  resetDemoData();
  window.dispatchEvent(new CustomEvent('hl-rerender'));
});

render();
