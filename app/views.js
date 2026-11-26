// HomeLedger pages: one builder per page, each filling <main>.
//
// Every builder reads through the store, so an edit made anywhere — a new
// transaction, a changed limit, a goal contribution — reaches every page
// once main.js redraws after the refresh event.

import { CATS, FAMILY, MONTH_LIST, monthName, nextBills } from './data.js';
import {
  addToGoal, recordTransaction, monthlyCashflow, findCategory, spendingByCategory,
  removeTransaction, goalProgress, formatMoney, shortMoney, saveLimit, chooseMonth,
  ui, monthTotals, transactionsIn,
} from './store.js';
import { cashflowBars, spendingDonut, trendLines } from './charts.js';

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function refresh() {
  window.dispatchEvent(new CustomEvent('hl-rerender'));
}

function shortDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function monthNav() {
  const i = MONTH_LIST.indexOf(ui.month);
  const prevOff = i === 0 ? 'disabled' : '';
  const nextOff = i === MONTH_LIST.length - 1 ? 'disabled' : '';
  return `<div class="month-switcher" role="group" aria-label="Choose month">
    <button class="ms-btn" data-month-nav="-1" ${prevOff} aria-label="Previous month">&#8249;</button>
    <span class="ms-label">${monthName(ui.month)}</span>
    <button class="ms-btn" data-month-nav="1" ${nextOff} aria-label="Next month">&#8250;</button>
  </div>`;
}

function bindMonthNav(root) {
  root.querySelectorAll('[data-month-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = MONTH_LIST.indexOf(ui.month) + Number(btn.dataset.monthNav);
      if (MONTH_LIST[i]) { chooseMonth(MONTH_LIST[i]); refresh(); }
    });
  });
}

function pageHead(title, sub, withNav = true) {
  return `<section class="page-head">
    <div><h1>${escapeHtml(title)}</h1><p class="sub">${escapeHtml(sub)}</p></div>
    ${withNav ? monthNav() : ''}
  </section>`;
}

function catChip(categoryId) {
  const c = findCategory(categoryId);
  return `<span class="chip"><span class="dot" style="background:${c.color}"></span>${escapeHtml(c.name)}</span>`;
}

function txRowHtml(t, withDelete) {
  const sign = t.amount >= 0 ? '+' : '−';
  const tone = t.amount >= 0 ? 'in' : 'out';
  const del = withDelete
    ? `<td><button class="tx-del" data-del="${t.id}" aria-label="Delete ${escapeHtml(t.name)}">&times;</button></td>`
    : '';
  return `<tr>
    <td class="tx-date">${shortDate(t.date)}</td>
    <td class="tx-name">${escapeHtml(t.name)}</td>
    <td>${catChip(t.category)}</td>
    <td class="tx-amount ${tone}">${sign}${formatMoney(Math.abs(t.amount))}</td>
    ${del}
  </tr>`;
}

function statCard(label, value, note, tone = '') {
  const valueCls = tone ? `stat-value ${tone}` : 'stat-value';
  return `<article class="stat"><span class="stat-label">${label}</span><strong class="${valueCls}">${value}</strong><span class="stat-note">${note}</span></article>`;
}

// ---------------------------------------------------------------- Dashboard

export function dashboardPage(root) {
  const t = monthTotals(ui.month);
  const cats = spendingByCategory(ui.month);
  const recent = transactionsIn(ui.month).slice(0, 7);
  const goals = goalProgress();
  const bills = nextBills();
  const monthShort = monthName(ui.month).split(' ')[0];
  const stats = [
    statCard('Money in', formatMoney(t.income), 'two salaries, on the 1st and 15th', 'in'),
    statCard('Money out', formatMoney(t.spent), `${transactionsIn(ui.month).length} transactions`, 'out'),
    statCard('Left to spend', formatMoney(t.left), "before December's bills land"),
    statCard('Savings rate', `${t.savingsRate.toFixed(0)}%`, 'of income kept this month'),
  ].join('');
  const donutRows = cats
    .filter((c) => c.spent > 0)
    .slice(0, 6)
    .map((c) => `<li><span class="dot" style="background:${c.category.color}"></span>${escapeHtml(c.category.name)}<span class="dl-amt">${shortMoney(c.spent)}</span></li>`)
    .join('');
  const billRows = bills
    .map((b) => `<li><span class="bill-day">${b.day}</span><span class="bill-name">${escapeHtml(b.name)}</span><span class="bill-amt">${formatMoney(b.amount)}</span></li>`)
    .join('');
  const goalMinis = goals.map((g) => `<div class="goal-mini">
    <div class="goal-mini-head"><span>${escapeHtml(g.name)}</span><span>${g.pct.toFixed(0)}%</span></div>
    <div class="bar"><div class="bar-fill" style="width:${g.pct}%;background:#2e7d4f"></div></div>
    <span class="goal-mini-note">${shortMoney(g.saved)} of ${shortMoney(g.target)}</span>
  </div>`).join('');
  root.innerHTML = `
    ${pageHead(FAMILY.name, `${FAMILY.members} · one place for the money`)}
    <section class="stat-grid">${stats}</section>
    <section class="two-col">
      <article class="card">
        <h2>Cash flow — last six months</h2>
        <canvas class="chart chart-bar" id="cashflow"></canvas>
        <p class="legend"><span class="dot" style="background:#2e7d4f"></span> Money in <span class="dot" style="background:#c2504a"></span> Money out</p>
      </article>
      <article class="card">
        <h2>Where ${monthShort} went</h2>
        <div class="donut-wrap">
          <canvas class="chart chart-donut" id="donut"></canvas>
          <ul class="donut-legend">${donutRows}</ul>
        </div>
      </article>
    </section>
    <section class="two-col">
      <article class="card">
        <h2>Coming up in December</h2>
        <ul class="bill-list">${billRows}</ul>
        <p class="card-foot">Fixed bills are already in the plan — see <a href="#/budgets">Budgets</a>.</p>
      </article>
      <article class="card">
        <h2>Recent activity</h2>
        <table class="tx-table compact"><tbody>
          ${recent.map((t2) => txRowHtml(t2, false)).join('')}
        </tbody></table>
        <p class="card-foot"><a href="#/transactions">See all of ${monthShort} &rarr;</a></p>
      </article>
    </section>
    <section class="card">
      <h2>Savings goals</h2>
      <div class="goal-strip">${goalMinis}</div>
      <p class="card-foot"><a href="#/goals">Add a contribution &rarr;</a></p>
    </section>`;
  bindMonthNav(root);
  cashflowBars(root.querySelector('#cashflow'), monthlyCashflow(), ui.month);
  spendingDonut(root.querySelector('#donut'), cats.filter((c) => c.spent > 0), shortMoney(t.spent));
}

// ------------------------------------------------------------- Transactions

export function transactionsPage(root) {
  const { query, category } = ui.txFilter;
  let rows = transactionsIn(ui.month);
  if (category !== 'all') rows = rows.filter((t) => t.category === category);
  if (query) rows = rows.filter((t) => t.name.toLowerCase().includes(query.toLowerCase()));
  const sum = rows.reduce((n, t) => n + t.amount, 0);
  const today = `${ui.month}-15`;
  const options = CATS.map((c) => `<option value="${c.id}" ${c.id === category ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('');
  const formCats = CATS.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
  const body = rows.map((t) => txRowHtml(t, true)).join('')
    || '<tr><td colspan="5" class="empty">Nothing matches — try a different search.</td></tr>';
  root.innerHTML = `
    ${pageHead('Transactions', 'Everything in and out of the household accounts')}
    <section class="card">
      <div class="tx-controls">
        <input type="search" id="tx-q" placeholder="Search — try 'Greenmart'" value="${escapeHtml(query)}" aria-label="Search transactions">
        <select id="tx-cat" aria-label="Filter by category">
          <option value="all">All categories</option>
          ${options}
        </select>
        <button class="btn" id="tx-add-toggle">+ Add transaction</button>
      </div>
      <form id="tx-form" class="tx-form" hidden>
        <label>Date <input type="date" name="date" value="${today}" min="2026-06-01" max="2026-11-30" required></label>
        <label>What for <input type="text" name="name" placeholder="e.g. Greenmart Supermarket" required maxlength="60"></label>
        <label>Category <select name="category">${formCats}</select></label>
        <label>Amount $ <input type="number" name="amount" step="0.01" min="0.01" placeholder="42.50" required></label>
        <label>Type <select name="kind"><option value="out">Money out</option><option value="in">Money in</option></select></label>
        <button class="btn primary" type="submit">Add it</button>
      </form>
      <table class="tx-table"><thead><tr><th>Date</th><th>Description</th><th>Category</th><th class="num">Amount</th><th></th></tr></thead>
      <tbody>${body}</tbody></table>
      <p class="card-foot">${rows.length} shown · net <strong>${formatMoney(sum)}</strong> in ${monthName(ui.month)}</p>
    </section>`;
  bindMonthNav(root);
  const searchBox = root.querySelector('#tx-q');
  // A rerender rebuilds the page, so when the household is mid-search we put
  // the cursor back in the box where it was.
  if (ui.txFilter.fromTyping) {
    ui.txFilter.fromTyping = false;
    searchBox.focus();
    searchBox.setSelectionRange(searchBox.value.length, searchBox.value.length);
  }
  searchBox.addEventListener('input', (e) => { ui.txFilter.query = e.target.value; ui.txFilter.fromTyping = true; refresh(); });
  root.querySelector('#tx-cat').addEventListener('change', (e) => { ui.txFilter.category = e.target.value; refresh(); });
  const form = root.querySelector('#tx-form');
  root.querySelector('#tx-add-toggle').addEventListener('click', () => { form.hidden = !form.hidden; });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const amount = Math.abs(Number(fd.get('amount')));
    if (!amount) return;
    recordTransaction({
      date: String(fd.get('date')),
      name: String(fd.get('name')).trim(),
      category: String(fd.get('category')),
      amount: fd.get('kind') === 'in' ? amount : -amount,
    });
    refresh();
  });
  root.querySelectorAll('[data-del]').forEach((btn) => {
    btn.addEventListener('click', () => { removeTransaction(btn.dataset.del); refresh(); });
  });
}

// ------------------------------------------------------------------ Budgets

export function budgetsPage(root) {
  const cats = spendingByCategory(ui.month);
  const totalLimit = cats.reduce((n, c) => n + c.limit, 0);
  const totalSpent = cats.reduce((n, c) => n + c.spent, 0);
  const overallPct = Math.min(100, (totalSpent / totalLimit) * 100);
  const overallColor = totalSpent > totalLimit ? '#c2504a' : '#2e7d4f';
  const cards = cats.map(({ category: c, spent, limit }) => {
    const pct = limit > 0 ? (spent / limit) * 100 : 0;
    const over = spent > limit;
    const cls = over ? 'over' : pct >= 85 ? 'warn' : 'ok';
    const fill = over ? '#c2504a' : pct >= 85 ? '#d97b29' : c.color;
    const stateText = over ? 'Over by ' + formatMoney(spent - limit) : formatMoney(limit - spent) + ' left';
    return `<article class="card budget-card ${cls}">
      <div class="budget-head"><span class="chip"><span class="dot" style="background:${c.color}"></span>${escapeHtml(c.name)}</span>
      <span class="budget-state">${stateText}</span></div>
      <div class="bar"><div class="bar-fill" style="width:${Math.min(100, pct)}%;background:${fill}"></div></div>
      <p class="budget-nums"><strong>${formatMoney(spent)}</strong> of ${formatMoney(limit)} · ${pct.toFixed(0)}%</p>
      <form class="limit-form" data-limit-for="${c.id}">
        <label>New limit $ <input type="number" name="limit" min="0" step="10" value="${limit}"></label>
        <button class="btn small" type="submit">Save</button>
      </form>
    </article>`;
  }).join('');
  root.innerHTML = `
    ${pageHead('Budgets', 'A monthly limit for every category — set from what the household actually spends')}
    <section class="card budget-summary">
      <div><span class="stat-label">Spent across all budgets</span><strong class="stat-value">${formatMoney(totalSpent)}</strong></div>
      <div class="bar big"><div class="bar-fill" style="width:${overallPct}%;background:${overallColor}"></div></div>
      <div><span class="stat-label">Combined limits</span><strong class="stat-value">${formatMoney(totalLimit)}</strong></div>
    </section>
    <section class="budget-grid">${cards}</section>`;
  bindMonthNav(root);
  root.querySelectorAll('.limit-form').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = Number(new FormData(form).get('limit'));
      if (Number.isFinite(v) && v >= 0) { saveLimit(form.dataset.limitFor, v); refresh(); }
    });
  });
}

// -------------------------------------------------------------------- Goals

export function goalsPage(root) {
  const goals = goalProgress();
  const totalSaved = goals.reduce((n, g) => n + g.saved, 0);
  const totalTarget = goals.reduce((n, g) => n + g.target, 0);
  const cards = goals.map((g) => {
    const extra = g.extra > 0 ? ` · includes ${formatMoney(g.extra)} added on this site` : '';
    return `<article class="card goal-card">
      <h2>${escapeHtml(g.name)}</h2>
      <p class="goal-note">${escapeHtml(g.note)}</p>
      <div class="bar big"><div class="bar-fill" style="width:${g.pct}%;background:#2e7d4f"></div></div>
      <p class="goal-nums"><strong>${formatMoney(g.saved)}</strong> of ${formatMoney(g.target)} · ${g.pct.toFixed(0)}% · ${formatMoney(g.remaining)} to go</p>
      <p class="goal-due">Target date: ${escapeHtml(g.due)}${extra}</p>
      <form class="contrib-form" data-goal="${g.id}">
        <label>Add $ <input type="number" name="amount" min="1" step="1" placeholder="50" required></label>
        <button class="btn primary small" type="submit">Add contribution</button>
      </form>
    </article>`;
  }).join('');
  root.innerHTML = `
    ${pageHead('Savings goals', `${formatMoney(totalSaved)} saved toward ${formatMoney(totalTarget)} across ${goals.length} goals`, false)}
    <section class="goal-grid">${cards}</section>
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
      if (v > 0) { addToGoal(form.dataset.goal, v); refresh(); }
    });
  });
}

// ------------------------------------------------------------------ Reports

function frequentMerchant(month) {
  const counts = new Map();
  for (const t of transactionsIn(month)) {
    if (t.amount >= 0) continue;
    const key = t.name.split(' — ')[0];
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0] ?? ['—', 0];
}

export function reportsPage(root) {
  const series = monthlyCashflow();
  const cur = spendingByCategory(ui.month);
  const idx = MONTH_LIST.indexOf(ui.month);
  const prevMonth = idx > 0 ? MONTH_LIST[idx - 1] : null;
  const prev = prevMonth ? spendingByCategory(prevMonth) : [];
  const prevById = new Map(prev.map((p) => [p.category.id, p.spent]));
  const t = monthTotals(ui.month);
  const biggest = cur[0];
  const best = series.reduce((a, b) => (b.left > a.left ? b : a));
  const changes = cur
    .filter((c) => prevById.has(c.category.id))
    .map((c) => ({ ...c, delta: c.spent - (prevById.get(c.category.id) ?? 0) }))
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  const topChange = changes[0];
  const [merchant, visits] = frequentMerchant(ui.month);
  const monthShort = monthName(ui.month).split(' ')[0];
  const prevShort = prevMonth ? monthName(prevMonth).split(' ')[0] : '—';
  const avgRate = series.reduce((n, s) => n + s.savingsRate, 0) / series.length;
  const rows = cur.map((c) => {
    const p = prevById.get(c.category.id);
    const d = p === undefined ? null : c.spent - p;
    let deltaCell = '—';
    let deltaCls = '';
    if (d !== null) {
      if (Math.abs(d) < 0.005) deltaCell = '$0.00';
      else {
        deltaCell = (d > 0 ? '+$' : '−$') + Math.abs(d).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        deltaCls = d > 0 ? 'delta-up' : 'delta-down';
      }
    }
    return `<tr><td>${catChip(c.category.id)}</td><td class="num">${formatMoney(c.spent)}</td>
    <td class="num ${deltaCls}">${deltaCell}</td></tr>`;
  }).join('');
  const changeLine = topChange
    ? `<li><strong>Biggest change:</strong> ${escapeHtml(topChange.category.name)} moved ${topChange.delta > 0 ? 'up' : 'down'} ${formatMoney(Math.abs(topChange.delta))} against ${prevShort}.</li>`
    : '';
  root.innerHTML = `
    ${pageHead('Reports', "Six months of the household's money, honestly totalled")}
    <section class="card">
      <h2>Income vs spending</h2>
      <canvas class="chart chart-trend" id="trend"></canvas>
      <p class="legend"><span class="dot" style="background:#c2504a"></span> Spending <span class="dot dash"></span> Income (dashed)</p>
    </section>
    <section class="two-col">
      <article class="card">
        <h2>${monthName(ui.month)} by category</h2>
        <table class="tx-table"><thead><tr><th>Category</th><th class="num">Spent</th><th class="num">vs ${prevShort}</th></tr></thead>
        <tbody>${rows}</tbody></table>
      </article>
      <article class="card">
        <h2>What stands out</h2>
        <ul class="insight-list">
          <li><strong>Biggest category:</strong> ${escapeHtml(biggest.category.name)} at ${formatMoney(biggest.spent)} — ${(biggest.spent / t.spent * 100).toFixed(0)}% of all spending.</li>
          ${changeLine}
          <li><strong>Savings rate:</strong> ${t.savingsRate.toFixed(0)}% this month; the six-month average is ${avgRate.toFixed(0)}%.</li>
          <li><strong>Most visited:</strong> ${escapeHtml(merchant)}, ${visits} times in ${monthShort}.</li>
          <li><strong>Best month:</strong> ${monthName(best.month)} kept ${formatMoney(best.left)} after all spending.</li>
        </ul>
      </article>
    </section>`;
  bindMonthNav(root);
  trendLines(root.querySelector('#trend'), series);
}
