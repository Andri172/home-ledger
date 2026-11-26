// HomeLedger demo data: one household, six months of money in and out.
//
// Everything the site shows is computed from the transactions built here, so
// the dashboard, the budgets and the reports always agree with each other.
// The history is generated from the tables below with a seeded random
// generator: the same figures come out on every load, on every machine.

export const HOUSEHOLD = {
  name: 'The Harper Household',
  members: 'Alex, Priya, Milo (7) and June (4)',
  currency: 'USD',
};

// Category colours are drawn as dots and bars by the views; `limit` is the
// monthly budget the Budgets page measures spending against.
export const CATEGORIES = [
  { id: 'housing', name: 'Housing', color: '#38618c', limit: 1950 },
  { id: 'groceries', name: 'Groceries', color: '#2e7d4f', limit: 1450 },
  { id: 'transport', name: 'Transport', color: '#7a5ea8', limit: 420 },
  { id: 'utilities', name: 'Utilities & Bills', color: '#b07d2b', limit: 650 },
  { id: 'dining', name: 'Dining Out', color: '#c2504a', limit: 300 },
  { id: 'health', name: 'Health', color: '#2a9d8f', limit: 260 },
  { id: 'kids', name: 'Kids', color: '#d97b29', limit: 900 },
  { id: 'leisure', name: 'Leisure', color: '#4a90b8', limit: 240 },
  { id: 'shopping', name: 'Shopping', color: '#8c6d3f', limit: 350 },
  { id: 'income', name: 'Income', color: '#1f6f4a', limit: 0 },
];

export const MONTHS = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];

export function monthLabel(month) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

// Fixed items land on the same day every month. Utilities drift a little with
// the season, which the seeded generator below reproduces.
const FIXED = [
  { day: 1, name: 'Salary — Alex (design studio)', category: 'income', amount: 4850 },
  { day: 15, name: 'Salary — Priya (city hospital)', category: 'income', amount: 3620 },
  { day: 1, name: 'Rent — Maple Street flat', category: 'housing', amount: -1850 },
  { day: 5, name: 'Childcare — Little Oaks', category: 'kids', amount: -640 },
  { day: 9, name: 'Insurance — home & car', category: 'utilities', amount: -212 },
  { day: 3, name: 'Internet — Fibreline', category: 'utilities', amount: -69 },
  { day: 12, name: 'Phones — two lines', category: 'utilities', amount: -95 },
  { day: 20, name: 'Gym — Riverside Fitness', category: 'leisure', amount: -58 },
  { day: 22, name: 'Subscriptions — music, cloud, news', category: 'leisure', amount: -37 },
];

// Variable spending: [merchant, typical amount, visits in a typical month].
// The generator jitters each amount and spreads the visits over the month.
const VARIABLE = {
  groceries: [
    ['Greenmart Supermarket', 118, 5], ['Greenmart Supermarket', 64, 4], ['Bakers & Co.', 23, 4],
    ['Farmers Market — Saturday', 41, 3], ['Spice Route Grocery', 36, 2],
  ],
  transport: [
    ['City Transit Pass', 84, 1], ['Fuel — Shell', 52, 3], ['Parking — city centre', 14, 3], ['Taxi — Cabify', 19, 2],
  ],
  utilities: [
    ['Electricity — NorthGrid', 96, 1], ['Water — City Utilities', 48, 1], ['Gas — NorthGrid', 57, 1],
  ],
  dining: [
    ['Trattoria Luna', 68, 1], ['Noodle Bar', 34, 2], ['Coffee — Daily Grind', 9, 6], ['Burger Joint', 27, 1], ['Sushi Go', 44, 1],
  ],
  health: [
    ['Pharmacy — MedPlus', 28, 2], ['Dentist — BrightSmile', 120, 0], ['Optician — ClearView', 85, 0],
  ],
  kids: [
    ['School supplies — PaperTree', 32, 1], ['Swimming lessons', 60, 1], ['Kids shoes — StepUp', 54, 0], ['Library & books', 18, 2],
  ],
  leisure: [
    ['Cinema — Odeon', 31, 1], ['Streaming films', 15, 1], ['Bookshop — Chapter One', 26, 1], ['Concert tickets', 74, 0],
  ],
  shopping: [
    ['Clothing — H&M', 73, 1], ['Homeware — Casa', 45, 1], ['Electronics — TechWorld', 129, 0], ['Garden centre', 38, 1],
  ],
};

// A tiny deterministic generator (mulberry32) so the demo history is stable.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildTransactions() {
  const rows = [];
  let seq = 0;
  const push = (month, day, name, category, amount) => {
    rows.push({
      id: 'seed-' + ++seq,
      date: `${month}-${String(day).padStart(2, '0')}`,
      month, name, category,
      amount: Math.round(amount * 100) / 100,
    });
  };
  MONTHS.forEach((month, mi) => {
    const rng = mulberry32(202600 + mi * 77);
    for (const f of FIXED) {
      let amount = f.amount;
      if (f.category === 'utilities' && f.name.startsWith('Insurance')) amount = f.amount; // flat
      push(month, f.day, f.name, f.category, amount);
    }
    // Utilities that drift with the season.
    const seasonal = 1 + (mi === 0 || mi === 5 ? 0.22 : mi === 2 ? -0.12 : 0);
    for (const [name, base] of [['Electricity — NorthGrid', 96], ['Water — City Utilities', 48], ['Gas — NorthGrid', 57]]) {
      push(month, 17, name, 'utilities', -(base * seasonal * (0.92 + rng() * 0.16)));
    }
    // Occasional extras that make the months differ from each other.
    if (mi === 1) push(month, 18, 'Freelance — logo commission', 'income', 420);
    if (mi === 3) push(month, 8, 'Freelance — logo commission', 'income', 380);
    if (mi === 2) push(month, 21, 'Car service & MOT', 'transport', -236);
    if (mi === 4) push(month, 26, 'Dentist — BrightSmile', 'health', -120);
    if (mi === 5) push(month, 14, 'Winter coats — StepUp', 'kids', -96);
    for (const [category, merchants] of Object.entries(VARIABLE)) {
      if (category === 'utilities') continue; // handled above with the season drift
      for (const [name, typical, visits] of merchants) {
        const count = Math.max(0, Math.round(visits * (0.7 + rng() * 0.6)));
        for (let i = 0; i < count; i++) {
          const day = 2 + Math.floor(rng() * 26);
          push(month, day, name, category, -(typical * (0.8 + rng() * 0.45)));
        }
      }
    }
  });
  rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id.localeCompare(b.id)));
  return rows;
}

export const TRANSACTIONS = buildTransactions();

export const GOALS = [
  { id: 'emergency', name: 'Emergency fund', target: 12000, saved: 8450, due: 'June 2027', note: 'Six months of essentials, kept in a separate savings account.' },
  { id: 'lisbon', name: 'Family trip to Lisbon', target: 3200, saved: 1975, due: 'April 2027', note: 'Flights, a week in Alfama, and the tram pass fund.' },
  { id: 'car', name: 'Next car deposit', target: 6000, saved: 2380, due: 'October 2027', note: 'The current car is at 148,000 km; replacing it before it decides for us.' },
];

// Bills due in the month after the latest data month, from the fixed items.
export function upcomingBills() {
  return [
    { day: 'Dec 1', name: 'Rent — Maple Street flat', amount: 1850 },
    { day: 'Dec 3', name: 'Internet — Fibreline', amount: 69 },
    { day: 'Dec 5', name: 'Childcare — Little Oaks', amount: 640 },
    { day: 'Dec 9', name: 'Insurance — home & car', amount: 212 },
    { day: 'Dec 12', name: 'Phones — two lines', amount: 95 },
  ];
}
