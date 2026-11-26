// HomeLedger charts: small canvas drawings, no library.
//
// Each drawing takes a canvas that CSS has already sized, scales it for the
// display's pixel ratio, and draws with the category colours from data.js.

function setupCanvas(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(1, Math.round(rect.width * dpr));
  canvas.height = Math.max(1, Math.round(rect.height * dpr));
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  return { ctx, w: rect.width, h: rect.height };
}

function monthTick(ctx, label, x, y, strong) {
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = strong ? '#1e2a26' : '#6d7a72';
  ctx.fillText(label, x, y);
}

// Grouped bars: income (green) against spending (terracotta) per month.
export function cashflowBars(canvas, series, highlightMonth) {
  const { ctx, w, h } = setupCanvas(canvas);
  const top = Math.max(...series.map((s) => Math.max(s.income, s.spent))) * 1.12;
  const padL = 8, padB = 20, padT = 10;
  const plotH = h - padB - padT;
  const groupW = (w - padL * 2) / series.length;
  const barW = Math.min(26, groupW / 3);
  series.forEach((s, i) => {
    const cx = padL + groupW * i + groupW / 2;
    const isHi = s.month === highlightMonth;
    for (const [key, color, dx] of [['income', '#2e7d4f', -barW - 2], ['spent', '#c2504a', 2]]) {
      const bh = (s[key] / top) * plotH;
      ctx.fillStyle = color;
      ctx.globalAlpha = isHi ? 1 : 0.55;
      ctx.beginPath();
      ctx.roundRect(cx + dx, padT + plotH - bh, barW, bh, [4, 4, 0, 0]);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    monthTick(ctx, s.month.slice(5), cx, h - 6, isHi);
  });
}

// Donut of one month's spending by category, with the total in the middle.
export function spendingDonut(canvas, parts, totalLabel) {
  const { ctx, w, h } = setupCanvas(canvas);
  const total = parts.reduce((n, p) => n + p.spent, 0);
  if (total <= 0) return;
  const cx = w / 2, cy = h / 2, r = Math.min(w, h) / 2 - 6, inner = r * 0.62;
  let angle = -Math.PI / 2;
  for (const p of parts) {
    const sweep = (p.spent / total) * Math.PI * 2;
    ctx.fillStyle = p.category.color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, angle, angle + sweep);
    ctx.arc(cx, cy, inner, angle + sweep, angle, true);
    ctx.closePath();
    ctx.fill();
    angle += sweep;
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1e2a26';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(totalLabel, cx, cy + 1);
  ctx.fillStyle = '#6d7a72';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('spent', cx, cy + 17);
}

// Line of monthly spending with a dashed line for monthly income.
export function trendLines(canvas, series) {
  const { ctx, w, h } = setupCanvas(canvas);
  const top = Math.max(...series.map((s) => Math.max(s.income, s.spent))) * 1.15;
  const padL = 8, padR = 8, padT = 12, padB = 20;
  const plotW = w - padL - padR, plotH = h - padT - padB;
  const x = (i) => padL + (plotW * i) / (series.length - 1);
  const y = (v) => padT + plotH - (v / top) * plotH;
  const drawLine = (key, color, dashed) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.setLineDash(dashed ? [6, 5] : []);
    ctx.beginPath();
    series.forEach((s, i) => (i === 0 ? ctx.moveTo(x(i), y(s[key])) : ctx.lineTo(x(i), y(s[key]))));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = color;
    series.forEach((s, i) => { ctx.beginPath(); ctx.arc(x(i), y(s[key]), 3.5, 0, Math.PI * 2); ctx.fill(); });
  };
  drawLine('income', '#2e7d4f', true);
  drawLine('spent', '#c2504a', false);
  series.forEach((s, i) => monthTick(ctx, s.month.slice(5), x(i), h - 6, false));
}
