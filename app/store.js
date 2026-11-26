// HomeLedger store: the demo history plus whatever the household changes.
//
// The seed data never changes. Edits made on the site — an added or deleted
// transaction, a new budget limit, a goal contribution — are kept as a small
// overlay in localStorage, so the site remembers them between visits and the
// "Reset demo data" button in the footer can wipe them away again.

import { CATS, SAVING_GOALS, MONTH_LIST, ALL_TRANSACTIONS } from './data.js';

const SAVE_KEY = 'homeledger-overlay-v1';

function readSaved() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* storage unavailable: run on seed data alone */ }
  return { added: [], deletedIds: [], limits: {}, contributions: {} };
}

const saved = readSaved();

function persistSaved() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(saved)); } catch { /* ignore */ }
}

export const ui = {
  month: MONTH_LIST[MONTH_LIST.length - 1],
  txFilter: { query: '', category: 'all' },
};

export function chooseMonth(month) {
  if (MONTH_LIST.includes(month)) ui.month = month;
}

export function visibleTransactions() {
  const deleted = new Set(saved.deletedIds);
  return [...ALL_TRANSACTIONS, ...saved.added].filter((t) => !deleted.has(t.id));
}

export function transactionsIn(month) {
  return visibleTransactions()
    .filter((t) => t.month === month)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function recordTransaction({ date, name, category, amount }) {
  const tx = {
    amount,
    category,
    date,
    id: 'user-' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36),
    month: date.slice(0, 7),
    name,
  };
  saved.added.push(tx);
  persistSaved();
  return tx;
}

export function removeTransaction(id) {
  if (id.startsWith('user-')) saved.added = saved.added.filter((t) => t.id !== id);
  else saved.deletedIds.push(id);
  persistSaved();
}

export function findCategory(id) {
  return CATS.find((c) => c.id === id) ?? CATS[0];
}

export function budgetLimit(categoryId) {
  return saved.limits[categoryId] ?? findCategory(categoryId).limit;
}

export function saveLimit(categoryId, limit) {
  saved.limits[categoryId] = limit;
  persistSaved();
}

export function monthTotals(month) {
  let income = 0;
  let spent = 0;
  for (const t of visibleTransactions()) {
    if (t.month !== month) continue;
    if (t.amount >= 0) income += t.amount; else spent -= t.amount;
  }
  return { income, spent, left: income - spent, savingsRate: income > 0 ? ((income - spent) / income) * 100 : 0 };
}

export function spendingByCategory(month) {
  const sums = new Map();
  for (const t of visibleTransactions()) {
    if (t.month !== month || t.amount >= 0) continue;
    sums.set(t.category, (sums.get(t.category) ?? 0) - t.amount);
  }
  return CATS
    .filter((c) => c.id !== 'income')
    .map((c) => ({ category: c, spent: Math.round((sums.get(c.id) ?? 0) * 100) / 100, limit: budgetLimit(c.id) }))
    .sort((a, b) => b.spent - a.spent);
}

export function monthlyCashflow() {
  return MONTH_LIST.map((m) => ({ month: m, ...monthTotals(m) }));
}

export function goalProgress() {
  return SAVING_GOALS.map((g) => {
    const extra = saved.contributions[g.id] ?? 0;
    const total = g.saved + extra;
    return { ...g, saved: total, extra, pct: Math.min(100, (total / g.target) * 100), remaining: Math.max(0, g.target - total) };
  });
}

export function addToGoal(goalId, amount) {
  saved.contributions[goalId] = (saved.contributions[goalId] ?? 0) + amount;
  persistSaved();
}

export function clearDemoData() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
  saved.added = [];
  saved.deletedIds = [];
  saved.limits = {};
  saved.contributions = {};
}

export function formatMoney(n) {
  const sign = n < 0 ? '-' : '';
  return sign + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function shortMoney(n) {
  return '$' + Math.round(n).toLocaleString('en-US');
}
