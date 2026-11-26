// HomeLedger store: the demo history plus whatever the household changes.
//
// The seed data never changes. Edits made on the site (an added or deleted
// transaction, a new budget limit, a goal contribution) are kept as a small
// overlay in localStorage, so the site remembers them between visits and the
// "Reset demo data" button in the footer can wipe them away again.

import { CATEGORIES, GOALS, MONTHS, TRANSACTIONS } from './data.js';

const STORAGE_KEY = 'homeledger-overlay-v1';

function loadOverlay() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* storage unavailable: run on seed data alone */ }
  return { added: [], deletedIds: [], limits: {}, contributions: {} };
}

const overlay = loadOverlay();

function saveOverlay() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(overlay)); } catch { /* ignore */ }
}

export const state = {
  month: MONTHS[MONTHS.length - 1],
  txFilter: { query: '', category: 'all' },
};

export function setMonth(month) {
  if (MONTHS.includes(month)) state.month = month;
}

export function allTransactions() {
  const deleted = new Set(overlay.deletedIds);
  return [...TRANSACTIONS, ...overlay.added].filter((t) => !deleted.has(t.id));
}

export function transactionsFor(month) {
  return allTransactions()
    .filter((t) => t.month === month)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function addTransaction({ date, name, category, amount }) {
  const tx = {
    id: 'user-' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36),
    date, month: date.slice(0, 7), name, category, amount,
  };
  overlay.added.push(tx);
  saveOverlay();
  return tx;
}

export function deleteTransaction(id) {
  if (id.startsWith('user-')) overlay.added = overlay.added.filter((t) => t.id !== id);
  else overlay.deletedIds.push(id);
  saveOverlay();
}

export function categoryById(id) {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
}

export function limitFor(categoryId) {
  return overlay.limits[categoryId] ?? categoryById(categoryId).limit;
}

export function setLimit(categoryId, limit) {
  overlay.limits[categoryId] = limit;
  saveOverlay();
}

export function totals(month) {
  let income = 0;
  let spent = 0;
  for (const t of allTransactions()) {
    if (t.month !== month) continue;
    if (t.amount >= 0) income += t.amount; else spent -= t.amount;
  }
  return { income, spent, left: income - spent, savingsRate: income > 0 ? ((income - spent) / income) * 100 : 0 };
}

export function categoryTotals(month) {
  const sums = new Map();
  for (const t of allTransactions()) {
    if (t.month !== month || t.amount >= 0) continue;
    sums.set(t.category, (sums.get(t.category) ?? 0) - t.amount);
  }
  return CATEGORIES
    .filter((c) => c.id !== 'income')
    .map((c) => ({ category: c, spent: Math.round((sums.get(c.id) ?? 0) * 100) / 100, limit: limitFor(c.id) }))
    .sort((a, b) => b.spent - a.spent);
}

export function cashflowSeries() {
  return MONTHS.map((m) => ({ month: m, ...totals(m) }));
}

export function goalsWithProgress() {
  return GOALS.map((g) => {
    const extra = overlay.contributions[g.id] ?? 0;
    const saved = g.saved + extra;
    return { ...g, saved, extra, pct: Math.min(100, (saved / g.target) * 100), remaining: Math.max(0, g.target - saved) };
  });
}

export function addContribution(goalId, amount) {
  overlay.contributions[goalId] = (overlay.contributions[goalId] ?? 0) + amount;
  saveOverlay();
}

export function resetDemoData() {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
  overlay.added = [];
  overlay.deletedIds = [];
  overlay.limits = {};
  overlay.contributions = {};
}

export function money(n) {
  const sign = n < 0 ? '-' : '';
  return sign + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function moneyShort(n) {
  return '$' + Math.round(n).toLocaleString('en-US');
}
