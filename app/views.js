// HomeLedger views: one function per page, each rendering into <main>.
//
// Views read everything through the store, so a change made anywhere (an
// added transaction, a new limit, a goal contribution) shows up everywhere
// after the rerender event that main.js listens for.

import { CATEGORIES, HOUSEHOLD, MONTHS, monthLabel, upcomingBills } from './data.js';
import {
  addContribution, addTransaction, cashflowSeries, categoryById, categoryTotals,
  deleteTransaction, goalsWithProgress, money, moneyShort, setLimit, setMonth,
  state, totals, transactionsFor,
} from './store.js';
import { barChart, donutChart, trendChart } from './charts.js';

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function rerender() {
  window.dispatchEvent(new CustomEvent('hl-rerender'));
}

function fmtDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function monthSwitcher() {
  const i = MONTHS.indexOf(state.month);
  return `<div class="month-switcher" role="group" aria-label="Choose month">
    <button class="ms-btn" data-month-nav="-1" ${i === 0 ? 'disabled' : ''} aria-label="Previous month">&#8249;</button>
    <span class="ms-label">${monthLabel(state.month)}</span>
    <button class="ms-btn" data-month-nav="1" ${i === MONTHS.length - 1 ? 'disabled' : ''} aria-label="Next month">&#8250;</button>
  </div>`;
}

function wireMonthSwitcher(root) {
  root.querySelectorAll('[data-month-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = MONTHS.indexOf(state.month) + Number(btn.dataset.monthNav);
      if (MONTHS[i]) { setMonth(MONTHS[i]); rerender(); }
    });
  });
}

function categoryChip(categoryId) {
  const c = categoryById(categoryId);
  return `<span class="chip"><span class="dot" style="background:${c.color}"></span>${esc(c.name)}</span>`;
}

function txRow(t, withDelete) {
  return `<tr>
    <td class="tx-date">${fmtDate(t.date)}</td>
    <td class="tx-name">${esc(t.name)}</td>
    <td>${categoryChip(t.category)}</td>
    <td class="tx-amount ${t.amount >= 0 ? 'in' : 'out'}">${t.amount >= 0 ? '+' : '−'}${money(Math.abs(t.amount))}</td>
    ${withDelete ? `<td><button class="tx-del" data-del="${t.id}" aria-label="Delete ${esc(t.name)}">&times;</button></td>` : ''}
  </tr>`;
}

// ---------------------------------------------------------------- Dashboard

export function dashboardView(root) {
  const t = totals(state.month);
  const cats = categoryTotals(state.month);
  const recent = transactionsFor(state.month).slice(0, 7);
  const goals = goalsWithProgress();
  const bills = upcomingBills();
  root.innerHTML = `
    <section class="page-head">
      <div>
        <h1>${esc(HOUSEHOLD.name)}</h1>
        <p class="sub">${esc(HOUSEHOLD.members)} · one place for the money</p>
      </div>
      ${monthSwitcher()}
    </section>
    <section class="stat-grid">
      <article class="stat"><span class="stat-label">Money in</span><strong class="stat-value in">${money(t.income)}</strong><span class="stat-note">two salaries, on the 1st and 15th</span></article>
      <article class="stat"><span class="stat-label">Money out</span><strong class="stat-value out">${money(t.spent)}</strong><span class="stat-note">${transactionsFor(state.month).length} transactions</span></article>
      <article class="stat"><span class="stat-label">Left to spend</span><strong class="stat-value">${money(t.left)}</strong><span class="stat-note">before December's bills land</span></article>
      <article class="stat"><span class="stat-label">Savings rate</span><strong class="stat-value">${t.savingsRate.toFixed(0)}%</strong><span class="stat-note">of income kept this month</span></article>
    </section>
    <section class="two-col">
      <article class="card">
        <h2>Cash flow — last six months</h2>
        <canvas class="chart chart-bar" id="cashflow"></canvas>
        <p class="legend"><span class="dot" style="background:#2e7d4f"></span> Money in <span class="dot" style="background:#c2504a"></span> Money out</p>
      </article>
      <article class="card">
        <h2>Where ${monthLabel(state.month).split(' ')[0]} went</h2>
        <div class="donut-wrap">
          <canvas class="chart chart-donut" id="donut"></canvas>
          <ul class="donut-legend">
            ${cats.filter((c) => c.spent > 0).slice(0, 6).map((c) => `<li><span class="dot" style="background:${c.category.color}"></span>${esc(c.category.name)}<span class="dl-amt">${moneyShort(c.spent)}</span></li>`).join('')}
          </ul>
        </div>
      </article>
    </section>
    <section class="two-col">
      <article class="card">
        <h2>Coming up in December</h2>
        <ul class="bill-list">
          ${bills.map((b) => `<li><span class="bill-day">${b.day}</span><span class="bill-name">${esc(b.name)}</span><span class="bill-amt">${money(b.amount)}</span></li>`).join('')}
        </ul>
        <p class="card-foot">Fixed bills are already in the plan — see <a href="#/budgets">Budgets</a>.</p>
      </article>
      <article class="card">
        <h2>Recent activity</h2>
        <table class="tx-table compact"><tbody>
          ${recent.map((t2) => txRow(t2, false)).join('')}
        </tbody></table>
        <p class="card-foot"><a href="#/transactions">See all of ${monthLabel(state.month).split(' ')[0]} &rarr;</a></p>
      </article>
    </section>
    <section class="card">
      <h2>Savings goals</h2>
      <div class="goal-strip">
        ${goals.map((g) => `<div class="goal-mini">
          <div class="goal-mini-head"><span>${esc(g.name)}</span><span>${g.pct.toFixed(0)}%</span></div>
          <div class="bar"><div class="bar-fill" style="width:${g.pct}%;background:#2e7d4f"></div></div>
          <span class="goal-mini-note">${moneyShort(g.saved)} of ${moneyShort(g.target)}</span>
        </div>`).join('')}
      </div>
      <p class="card-foot"><a href="#/goals">Add a contribution &rarr;</a></p>
    </section>`;
  wireMonthSwitcher(root);
  barChart(root.querySelector('#cashflow'), cashflowSeries(), state.month);
  donutChart(root.querySelector('#donut'), cats.filter((c) => c.spent > 0), moneyShort(t.spent));
}

// ------------------------------------------------------------- Transactions

export function transactionsView(root) {
  const { query, category } = state.txFilter;
  let rows = transactionsFor(state.month);
  if (category !== 'all') rows = rows.filter((t) => t.category === category);
  if (query) rows = rows.filter((t) => t.name.toLowerCase().includes(query.toLowerCase()));
  const sum = rows.reduce((n, t) => n + t.amount, 0);
  const today = `${state.month}-15`;
  root.innerHTML = `
    <section class="page-head">
      <div><h1>Transactions</h1><p class="sub">Everything in and out of the household accounts</p></div>
      ${monthSwitcher()}
    </section>
    <section class="card">
      <div class="tx-controls">
        <input type="search" id="tx-q" placeholder="Search — try 'Greenmart'" value="${esc(query)}" aria-label="Search transactions">
        <select id="tx-cat" aria-label="Filter by category">
          <option value="all">All categories</option>
          ${CATEGORIES.map((c) => `<option value="${c.id}" ${c.id === category ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
        </select>
        <button class="btn" id="tx-add-toggle">+ Add transaction</button>
      </div>
      <form id="tx-form" class="tx-form" hidden>
        <label>Date <input type="date" name="date" value="${today}" min="2026-06-01" max="2026-11-30" required></label>
        <label>What for <input type="text" name="name" placeholder="e.g. Greenmart Supermarket" required maxlength="60"></label>
        <label>Category <select name="category">${CATEGORIES.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label>
        <label>Amount $ <input type="number" name="amount" step="0.01" min="0.01" placeholder="42.50" required></label>
        <label>Type <select name="kind"><option value="out">Money out</option><option value="in">Money in</option></select></label>
        <button class="btn primary" type="submit">Add it</button>
      </form>
      <table class="tx-table"><thead><tr><th>Date</th><th>Description</th><th>Category</th><th class="num">Amount</th><th></th></tr></thead>
      <tbody>${rows.map((t) => txRow(t, true)).join('') || '<tr><td colspan="5" class="empty">Nothing matches — try a different search.</td></tr>'}</tbody></table>
      <p class="card-foot">${rows.length} shown · net <strong>${money(sum)}</strong> in ${monthLabel(state.month)}</p>
    </section>`;
  wireMonthSwitcher(root);
  const searchBox = root.querySelector('#tx-q');
  // A rerender rebuilds the page, so when the household is mid-search we put
  // the cursor back in the box where it was.
  if (state.txFilter.fromTyping) {
    state.txFilter.fromTyping = false;
    searchBox.focus();
    searchBox.setSelectionRange(searchBox.value.length, searchBox.value.length);
  }
  searchBox.addEventListener('input', (e) => { state.txFilter.query = e.target.value; state.txFilter.fromTyping = true; rerender(); });
  root.querySelector('#tx-cat').addEventListener('change', (e) => { state.txFilter.category = e.target.value; rerender(); });
  const form = root.querySelector('#tx-form');
  root.querySelector('#tx-add-toggle').addEventListener('click', () => { form.hidden = !form.hidden; });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const amount = Math.abs(Number(fd.get('amount')));
    if (!amount) return;
    addTransaction({
      date: String(fd.get('date')),
      name: String(fd.get('name')).trim(),
      category: String(fd.get('category')),
      amount: fd.get('kind') === 'in' ? amount : -amount,
    });
    rerender();
  });
  root.querySelectorAll('[data-del]').forEach((btn) => {
    btn.addEventListener('click', () => { deleteTransaction(btn.dataset.del); rerender(); });
  });
}

// ------------------------------------------------------------------ Budgets

export function budgetsView(root) {
  const cats = categoryTotals(state.month);
  const totalLimit = cats.reduce((n, c) => n + c.limit, 0);
  const totalSpent = cats.reduce((n, c) => n + c.spent, 0);
  root.innerHTML = `
    <section class="page-head">
      <div><h1>Budgets</h1><p class="sub">A monthly limit for every category — set from what the household actually spends</p></div>
      ${monthSwitcher()}
    </section>
    <section class="card budget-summary">
      <div><span class="stat-label">Spent across all budgets</span><strong class="stat-value">${money(totalSpent)}</strong></div>
      <div class="bar big"><div class="bar-fill" style="width:${Math.min(100, (totalSpent / totalLimit) * 100)}%;background:${totalSpent > totalLimit ? '#c2504a' : '#2e7d4f'}"></div></div>
      <div><span class="stat-label">Combined limits</span><strong class="stat-value">${money(totalLimit)}</strong></div>
    </section>
    <section class="budget-grid">
      ${cats.map(({ category: c, spent, limit }) => {
        const pct = limit > 0 ? (spent / limit) * 100 : 0;
        const over = spent > limit;
        const cls = over ? 'over' : pct >= 85 ? 'warn' : 'ok';
        return `<article class="card budget-card ${cls}">
          <div class="budget-head"><span class="chip"><span class="dot" style="background:${c.color}"></span>${esc(c.name)}</span>
          <span class="budget-state">${over ? 'Over by ' + money(spent - limit) : money(limit - spent) + ' left'}</span></div>
          <div class="bar"><div class="bar-fill" style="width:${Math.min(100, pct)}%;background:${over ? '#c2504a' : pct >= 85 ? '#d97b29' : c.color}"></div></div>
          <p class="budget-nums"><strong>${money(spent)}</strong> of ${money(limit)} · ${pct.toFixed(0)}%</p>
          <form class="limit-form" data-limit-for="${c.id}">
            <label>New limit $ <input type="number" name="limit" min="0" step="10" value="${limit}"></label>
            <button class="btn small" type="submit">Save</button>
          </form>
        </article>`;
      }).join('')}
    </section>`;
  wireMonthSwitcher(root);
  root.querySelectorAll('.limit-form').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = Number(new FormData(form).get('limit'));
      if (Number.isFinite(v) && v >= 0) { setLimit(form.dataset.limitFor, v); rerender(); }
    });
  });
}

// -------------------------------------------------------------------- Goals

export function goalsView(root) {
  const goals = goalsWithProgress();
  const totalSaved = goals.reduce((n, g) => n + g.saved, 0);
  const totalTarget = goals.reduce((n, g) => n + g.target, 0);
  root.innerHTML = `
    <section class="page-head">
      <div><h1>Savings goals</h1><p class="sub">${money(totalSaved)} saved toward ${money(totalTarget)} across ${goals.length} goals</p></div>
    </section>
    <section class="goal-grid">
      ${goals.map((g) => `<article class="card goal-card">
        <h2>${esc(g.name)}</h2>
        <p class="goal-note">${esc(g.note)}</p>
        <div class="bar big"><div class="bar-fill" style="width:${g.pct}%;background:#2e7d4f"></div></div>
        <p class="goal-nums"><strong>${money(g.saved)}</strong> of ${money(g.target)} · ${g.pct.toFixed(0)}% · ${money(g.remaining)} to go</p>
        <p class="goal-due">Target date: ${esc(g.due)}${g.extra > 0 ? ` · includes ${money(g.extra)} added on this site` : ''}</p>
        <form class="contrib-form" data-goal="${g.id}">
          <label>Add $ <input type="number" name="amount" min="1" step="1" placeholder="50" required></label>
          <button class="btn primary small" type="submit">Add contribution</button>
        </form>
      </article>`).join('')}
    </section>
    <section class="card">
      <h2>How the goals get funded</h2>
      <p>On payday the household moves what's left after the fixed bills into the emergency fund first,
      then splits the rest between the Lisbon trip and the car deposit. In a month that runs over budget,
      contributions pause rather than borrow — the <a href="#/reports">Reports page</a> shows which months managed it.</p>
    </section>`;
  root.querySelectorAll('.contrib-form').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = Number(new FormData(form).get('amount'));
      if (v > 0) { addContribution(form.dataset.goal, v); rerender(); }
    });
  });
}

// ------------------------------------------------------------------ Reports

function topMerchant(month) {
  const counts = new Map();
  for (const t of transactionsFor(month)) {
    if (t.amount >= 0) continue;
    const key = t.name.split(' — ')[0];
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0] ?? ['—', 0];
}

export function reportsView(root) {
  const series = cashflowSeries();
  const cur = categoryTotals(state.month);
  const idx = MONTHS.indexOf(state.month);
  const prevMonth = idx > 0 ? MONTHS[idx - 1] : null;
  const prev = prevMonth ? categoryTotals(prevMonth) : [];
  const prevById = new Map(prev.map((p) => [p.category.id, p.spent]));
  const t = totals(state.month);
  const biggest = cur[0];
  const changes = cur
    .filter((c) => prevById.has(c.category.id))
    .map((c) => ({ ...c, delta: c.spent - (prevById.get(c.category.id) ?? 0) }))
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  const topChange = changes[0];
  const [merchant, visits] = topMerchant(state.month);
  root.innerHTML = `
    <section class="page-head">
      <div><h1>Reports</h1><p class="sub">Six months of the household's money, honestly totalled</p></div>
      ${monthSwitcher()}
    </section>
    <section class="card">
      <h2>Income vs spending</h2>
      <canvas class="chart chart-trend" id="trend"></canvas>
      <p class="legend"><span class="dot" style="background:#c2504a"></span> Spending <span class="dot dash"></span> Income (dashed)</p>
    </section>
    <section class="two-col">
      <article class="card">
        <h2>${monthLabel(state.month)} by category</h2>
        <table class="tx-table"><thead><tr><th>Category</th><th class="num">Spent</th><th class="num">vs ${prevMonth ? monthLabel(prevMonth).split(' ')[0] : '—'}</th></tr></thead>
        <tbody>${cur.map((c) => {
          const p = prevById.get(c.category.id);
          const d = p === undefined ? null : c.spent - p;
          const deltaCell = d === null ? '—' : Math.abs(d) < 0.005 ? '$0.00' : (d > 0 ? '+$' : '−$') + Math.abs(d).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
          return `<tr><td>${categoryChip(c.category.id)}</td><td class="num">${money(c.spent)}</td>
          <td class="num ${d === null || Math.abs(d) < 0.005 ? '' : d > 0 ? 'delta-up' : 'delta-down'}">${deltaCell}</td></tr>`;
        }).join('')}</tbody></table>
      </article>
      <article class="card">
        <h2>What stands out</h2>
        <ul class="insight-list">
          <li><strong>Biggest category:</strong> ${esc(biggest.category.name)} at ${money(biggest.spent)} — ${(biggest.spent / t.spent * 100).toFixed(0)}% of all spending.</li>
          ${topChange ? `<li><strong>Biggest change:</strong> ${esc(topChange.category.name)} moved ${topChange.delta > 0 ? 'up' : 'down'} ${money(Math.abs(topChange.delta))} against ${monthLabel(prevMonth).split(' ')[0]}.</li>` : ''}
          <li><strong>Savings rate:</strong> ${t.savingsRate.toFixed(0)}% this month; the six-month average is ${(series.reduce((n, s) => n + s.savingsRate, 0) / series.length).toFixed(0)}%.</li>
          <li><strong>Most visited:</strong> ${esc(merchant)}, ${visits} times in ${monthLabel(state.month).split(' ')[0]}.</li>
          <li><strong>Best month:</strong> ${monthLabel(series.reduce((a, b) => (b.left > a.left ? b : a)).month)} kept ${money(series.reduce((a, b) => (b.left > a.left ? b : a)).left)} after all spending.</li>
        </ul>
      </article>
    </section>`;
  wireMonthSwitcher(root);
  trendChart(root.querySelector('#trend'), series);
}
