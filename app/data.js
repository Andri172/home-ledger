// HomeLedger demo data: one household, six months of money in and out.
//
// Every figure the site shows is computed from the history built here, so
// the dashboard, the budgets and the reports always agree with each other.
// The history comes from the tables below through a seeded random
// generator: the same figures come out on every load, on every machine.

export const FAMILY = {
  name: 'The Harper Household',
  members: 'Alex, Priya, Milo (7) and June (4)',
  currency: 'USD',
};

// A category's colour is drawn as dots and bars by the pages; `limit` is the
// monthly budget the Budgets page measures spending against.
export const CATS = [
  { color: '#38618c', id: 'housing', limit: 1950, name: 'Housing' },
  { color: '#2e7d4f', id: 'groceries', limit: 1450, name: 'Groceries' },
  { color: '#7a5ea8', id: 'transport', limit: 420, name: 'Transport' },
  { color: '#b07d2b', id: 'utilities', limit: 650, name: 'Utilities & Bills' },
  { color: '#c2504a', id: 'dining', limit: 300, name: 'Dining Out' },
  { color: '#2a9d8f', id: 'health', limit: 260, name: 'Health' },
  { color: '#d97b29', id: 'kids', limit: 900, name: 'Kids' },
  { color: '#4a90b8', id: 'leisure', limit: 240, name: 'Leisure' },
  { color: '#8c6d3f', id: 'shopping', limit: 350, name: 'Shopping' },
  { color: '#1f6f4a', id: 'income', limit: 0, name: 'Income' },
];

export const MONTH_LIST = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];

export function monthName(month) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

// Recurring items land on the same day every month. Utilities drift a little
// with the season, which the seeded generator below reproduces.
const RECURRING = [
  { amount: 4850, category: 'income', day: 1, name: 'Salary — Alex (design studio)' },
  { amount: 3620, category: 'income', day: 15, name: 'Salary — Priya (city hospital)' },
  { amount: -1850, category: 'housing', day: 1, name: 'Rent — Maple Street flat' },
  { amount: -640, category: 'kids', day: 5, name: 'Childcare — Little Oaks' },
  { amount: -212, category: 'utilities', day: 9, name: 'Insurance — home & car' },
  { amount: -69, category: 'utilities', day: 3, name: 'Internet — Fibreline' },
  { amount: -95, category: 'utilities', day: 12, name: 'Phones — two lines' },
  { amount: -58, category: 'leisure', day: 20, name: 'Gym — Riverside Fitness' },
  { amount: -37, category: 'leisure', day: 22, name: 'Subscriptions — music, cloud, news' },
];

// Variable spending per category: merchant, typical amount, visits in a
// typical month. The generator jitters each amount and spreads the visits
// over the month.
const SPENDING = {
  groceries: [
    { merchant: 'Greenmart Supermarket', typical: 118, visits: 5 },
    { merchant: 'Greenmart Supermarket', typical: 64, visits: 4 },
    { merchant: 'Bakers & Co.', typical: 23, visits: 4 },
    { merchant: 'Farmers Market — Saturday', typical: 41, visits: 3 },
    { merchant: 'Spice Route Grocery', typical: 36, visits: 2 },
  ],
  transport: [
    { merchant: 'City Transit Pass', typical: 84, visits: 1 },
    { merchant: 'Fuel — Shell', typical: 52, visits: 3 },
    { merchant: 'Parking — city centre', typical: 14, visits: 3 },
    { merchant: 'Taxi — Cabify', typical: 19, visits: 2 },
  ],
  utilities: [
    { merchant: 'Electricity — NorthGrid', typical: 96, visits: 1 },
    { merchant: 'Water — City Utilities', typical: 48, visits: 1 },
    { merchant: 'Gas — NorthGrid', typical: 57, visits: 1 },
  ],
  dining: [
    { merchant: 'Trattoria Luna', typical: 68, visits: 1 },
    { merchant: 'Noodle Bar', typical: 34, visits: 2 },
    { merchant: 'Coffee — Daily Grind', typical: 9, visits: 6 },
    { merchant: 'Burger Joint', typical: 27, visits: 1 },
    { merchant: 'Sushi Go', typical: 44, visits: 1 },
  ],
  health: [
    { merchant: 'Pharmacy — MedPlus', typical: 28, visits: 2 },
    { merchant: 'Dentist — BrightSmile', typical: 120, visits: 0 },
    { merchant: 'Optician — ClearView', typical: 85, visits: 0 },
  ],
  kids: [
    { merchant: 'School supplies — PaperTree', typical: 32, visits: 1 },
    { merchant: 'Swimming lessons', typical: 60, visits: 1 },
    { merchant: 'Kids shoes — StepUp', typical: 54, visits: 0 },
    { merchant: 'Library & books', typical: 18, visits: 2 },
  ],
  leisure: [
    { merchant: 'Cinema — Odeon', typical: 31, visits: 1 },
    { merchant: 'Streaming films', typical: 15, visits: 1 },
    { merchant: 'Bookshop — Chapter One', typical: 26, visits: 1 },
    { merchant: 'Concert tickets', typical: 74, visits: 0 },
  ],
  shopping: [
    { merchant: 'Clothing — H&M', typical: 73, visits: 1 },
    { merchant: 'Homeware — Casa', typical: 45, visits: 1 },
    { merchant: 'Electronics — TechWorld', typical: 129, visits: 0 },
    { merchant: 'Garden centre', typical: 38, visits: 1 },
  ],
};

// A tiny deterministic generator (mulberry32) so the demo history is stable.
function seededRandom(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildHistory() {
  const rows = [];
  let seq = 0;
  const add = (month, day, name, category, amount) => {
    rows.push({
      amount: Math.round(amount * 100) / 100,
      category,
      date: `${month}-${String(day).padStart(2, '0')}`,
      id: 'seed-' + ++seq,
      month,
      name,
    });
  };
  MONTH_LIST.forEach((month, mi) => {
    const rng = seededRandom(202600 + mi * 77);
    for (const f of RECURRING) add(month, f.day, f.name, f.category, f.amount);
    // Utilities that drift with the season.
    const seasonal = 1 + (mi === 0 || mi === 5 ? 0.22 : mi === 2 ? -0.12 : 0);
    for (const [name, base] of [['Electricity — NorthGrid', 96], ['Water — City Utilities', 48], ['Gas — NorthGrid', 57]]) {
      add(month, 17, name, 'utilities', -(base * seasonal * (0.92 + rng() * 0.16)));
    }
    // Occasional extras that make the months differ from each other.
    if (mi === 1) add(month, 18, 'Freelance — logo commission', 'income', 420);
    if (mi === 3) add(month, 8, 'Freelance — logo commission', 'income', 380);
    if (mi === 2) add(month, 21, 'Car service & MOT', 'transport', -236);
    if (mi === 4) add(month, 26, 'Dentist — BrightSmile', 'health', -120);
    if (mi === 5) add(month, 14, 'Winter coats — StepUp', 'kids', -96);
    for (const [category, merchants] of Object.entries(SPENDING)) {
      if (category === 'utilities') continue; // handled above with the season drift
      for (const { merchant, typical, visits } of merchants) {
        const count = Math.max(0, Math.round(visits * (0.7 + rng() * 0.6)));
        for (let i = 0; i < count; i++) {
          const day = 2 + Math.floor(rng() * 26);
          add(month, day, merchant, category, -(typical * (0.8 + rng() * 0.45)));
        }
      }
    }
  });
  rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id.localeCompare(b.id)));
  return rows;
}

export const ALL_TRANSACTIONS = buildHistory();

export const SAVING_GOALS = [
  { due: 'June 2027', id: 'emergency', name: 'Emergency fund', note: 'Six months of essentials, kept in a separate savings account.', saved: 8450, target: 12000 },
  { due: 'April 2027', id: 'lisbon', name: 'Family trip to Lisbon', note: 'Flights, a week in Alfama, and the tram pass fund.', saved: 1975, target: 3200 },
  { due: 'October 2027', id: 'car', name: 'Next car deposit', note: 'The current car is at 148,000 km; replacing it before it decides for us.', saved: 2380, target: 6000 },
];

// Bills due in the month after the latest data month, from the fixed items.
export function nextBills() {
  return [
    { amount: 1850, day: 'Dec 1', name: 'Rent — Maple Street flat' },
    { amount: 69, day: 'Dec 3', name: 'Internet — Fibreline' },
    { amount: 640, day: 'Dec 5', name: 'Childcare — Little Oaks' },
    { amount: 212, day: 'Dec 9', name: 'Insurance — home & car' },
    { amount: 95, day: 'Dec 12', name: 'Phones — two lines' },
  ];
}
