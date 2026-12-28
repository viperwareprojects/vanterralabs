/* Vanterra Labs operations portal (served at /portal).
   UX copied from the Peptide Portal backend (orders, messages, customers) and the Horizon
   analytical app (lab queues), adapted to the testing lab. All business data lives in this
   browser (localStorage) until the real backend lands — same convention as account.html.
   Access: when Google sign-in is configured (see /admin), the page requires an admin session;
   unconfigured or local previews run as an open demo. */
(() => {
'use strict';

/* ================= utilities ================= */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = c => (c < 0 ? '-$' : '$') + (Math.abs(c) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const DAY = 86400000;
const fdate = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const ftime = t => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const rel = t => {
  const d = Date.now() - t;
  if (d < 60000) return 'now';
  if (d < 3600000) return Math.floor(d / 60000) + 'm';
  if (d < DAY) return Math.floor(d / 3600000) + 'h';
  if (d < 7 * DAY) return Math.floor(d / DAY) + 'd';
  return new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};
const dayKey = t => new Date(t).toDateString();
const dayLabel = t => {
  const k = dayKey(t);
  if (k === dayKey(Date.now())) return 'Today';
  if (k === dayKey(Date.now() - DAY)) return 'Yesterday';
  return new Date(t).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
};
const uid = () => Math.random().toString(36).slice(2, 10);

/* ================= icons ================= */
const I = {
  orders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6l1 4H8l1-4z"/><path d="M10 7v4.5L5.7 18a2 2 0 0 0 1.7 3h9.2a2 2 0 0 0 1.7-3L14 11.5V7"/><path d="M7.5 15.5h9"/></svg>',
  messages: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 7 8.5 6 8.5-6"/></svg>',
  customers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 20c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9.5" r="2.4"/><path d="M16 15.2c2.3.2 4 1.7 4.5 4.3"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 10a6 6 0 0 1 12 0c0 4 1.5 5.5 2 6H4c.5-.5 2-2 2-6z"/><path d="M10 19.5a2.2 2.2 0 0 0 4 0"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3 1a7 7 0 0 0-2-1.2L14.2 3h-4l-.4 2.7a7 7 0 0 0-2 1.2l-2.3-1-2 3.4 2 1.5A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 2 1.2l.4 2.7h4l.4-2.7a7 7 0 0 0 2-1.2l2.3 1 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  dots: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V6"/><path d="m6 12 6-6 6 6"/></svg>',
  reply: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h9a7 7 0 0 1 7 7v3"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m14 6-6 6 6 6"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v13"/><path d="m6 12 6 6 6-6"/></svg>',
  lab: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3v6.5l4.8 8a2 2 0 0 1-1.7 3H6.9a2 2 0 0 1-1.7-3L10 9.5V3"/><path d="M8.5 3h7"/><path d="M7.2 15h9.6"/><circle cx="12" cy="18" r=".4"/></svg>',
  chevR: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>',
};

/* ================= catalog ================= */
/* Testing services, priced per sample. Base prices in cents; a customer's saved price overrides the base. */
const SERVICES = [
  { sku: 'PUR', name: 'Purity & Quantitation', tag: 'HPLC', price: 21500 },
  { sku: 'ID', name: 'Identity Confirmation', tag: 'LC-MS', price: 21500 },
  { sku: 'ENDO', name: 'Endotoxin', tag: 'USP <85>', price: 18000 },
  { sku: 'MET', name: 'Heavy Metals', tag: 'ICP-MS', price: 10500 },
  { sku: 'STER', name: 'Sterility', tag: 'USP <71>', price: 29000 },
  { sku: 'FULL', name: 'Full Panel', tag: '4 tests', price: 79000 },
  { sku: 'P8', name: '8X Core', tag: '8 assays', price: 52000 },
  { sku: 'P10', name: '10X Extended', tag: '10 assays', price: 64000 },
  { sku: 'P12', name: '12X Sequence', tag: '12 assays', price: 76000 },
  { sku: 'P15', name: '15X Vial', tag: '15 assays', price: 92000 },
  { sku: 'P20', name: '20X Full Spectrum', tag: '20 assays', price: 118000 },
];
const SVC = {}; SERVICES.forEach(s => { SVC[s.sku] = s; });

/* ================= order statuses ================= */
const STATUSES = [
  { id: 'draft', label: 'Draft', short: 'Draft' },
  { id: 'awaiting_payment', label: 'Awaiting payment', short: 'Awaiting payment' },
  { id: 'paid_awaiting_samples', label: 'Paid awaiting samples', short: 'Awaiting samples' },
  { id: 'samples_received', label: 'Samples received', short: 'Samples received' },
  { id: 'in_analysis', label: 'In analysis', short: 'In analysis' },
  { id: 'report_ready', label: 'Report ready', short: 'Report ready' },
  { id: 'cancelled', label: 'Cancelled', short: 'Cancelled' },
];
const SMETA = {}; STATUSES.forEach(s => { SMETA[s.id] = s; });

const CRM_STAGES = [
  { v: 'new', label: 'New' },
  { v: 'active', label: 'Active' },
  { v: 'vip', label: 'VIP' },
  { v: 'inactive', label: 'Inactive' },
];

/* Per-line sample/lab lifecycle. "Missing" is distinct from "not received yet": set only when the
   lab explicitly reports it missing, cleared when the sample shows up. Testing starts the turnaround clock. */
const LAB_STATES = {
  waiting: { label: 'Waiting', cls: 'flag-info' },
  missing: { label: 'Missing', cls: 'flag-bad' },
  received: { label: 'Received', cls: 'flag-ok' },
  testing: { label: 'In testing', cls: 'flag-due' },
  complete: { label: 'Complete', cls: 'flag-ok' },
};
const TURNAROUND_DAYS = { standard: 7, rush: 3 };
const dueFor = (startedAt, priority) => startedAt + TURNAROUND_DAYS[priority === 'rush' ? 'rush' : 'standard'] * DAY;
const daysAgo = t => Math.max(0, Math.floor((Date.now() - t) / DAY));

/* ================= store ================= */
const KEY = 'vtl-admin-v1';
let S = null;

function seed() {
  const now = Date.now();
  const d = n => now - n * DAY;
  const customers = [
    { id: 'c1', name: 'Dana Whitfield', business: 'Apex Research Collective', email: 'dana@apexresearch.co', signedIn: true, stage: 'vip', notes: 'Prefers 20X on every GLP-1 lot. Net results by email same day.', discountPct: 10, prices: { P20: 99000, P15: 79000 }, createdAt: d(210) },
    { id: 'c2', name: 'Marcus Lee', business: 'Northgate Peptide Supply', email: 'marcus@northgatepeptides.com', signedIn: true, stage: 'active', notes: '', discountPct: 5, prices: { PUR: 19500 }, createdAt: d(160) },
    { id: 'c3', name: 'Priya Raman', business: 'Helix Labs LLC', email: 'priya@helixlabs.io', signedIn: true, stage: 'active', notes: 'Ships samples FedEx overnight, usually Mondays.', discountPct: 0, prices: {}, createdAt: d(120) },
    { id: 'c4', name: 'Tom Okafor', business: '', email: 'tom.okafor@gmail.com', signedIn: true, stage: 'new', notes: '', discountPct: 0, prices: {}, createdAt: d(18) },
    { id: 'c5', name: 'Rachel Nguyen', business: 'Bluepoint Wellness', email: '', signedIn: false, stage: 'new', notes: 'Met at trade show. Admin-created; email pending.', discountPct: 0, prices: {}, createdAt: d(9) },
    { id: 'c6', name: '', business: '', email: 'orders@silverlinebio.com', signedIn: true, stage: 'active', notes: '', discountPct: 0, prices: {}, createdAt: d(75) },
    { id: 'c7', name: 'Evan Castillo', business: 'Castillo Compounding', email: 'evan@castillorx.com', signedIn: true, stage: 'inactive', notes: 'Paused testing until Q1.', discountPct: 0, prices: {}, createdAt: d(300) },
    { id: 'c8', name: 'Jordan Patel', business: 'Meridian Research Group', email: 'jordan@meridianrg.com', signedIn: false, stage: 'new', notes: '', discountPct: 0, prices: {}, createdAt: d(3) },
  ];
  let n = 1040;
  const mkOrder = (o) => Object.assign({
    id: 'o' + (n), number: 'VTL-' + (n++), createdAt: now, customerId: null,
    snap: null, items: [], discountPct: 0, status: 'awaiting_payment',
    priority: 'standard', payments: [], notes: [], history: [],
    samplesAt: null, reportId: null, reportNumber: null, archived: false,
  }, o);
  const snapOf = c => ({ name: c.name, business: c.business, email: c.email });
  const C = Object.fromEntries(customers.map(c => [c.id, c]));
  const orders = [
    mkOrder({ customerId: 'c7', snap: snapOf(C.c7), createdAt: d(95), items: [{ sku: 'FULL', qty: 2, unit: 79000 }], status: 'report_ready', reportId: 'VTL-DEMO-20X', payments: [{ id: uid(), amount: 158000, method: 'Wire', at: d(93), by: 'Alex' }], samplesAt: d(90) }),
    mkOrder({ customerId: 'c1', snap: snapOf(C.c1), createdAt: d(41), items: [{ sku: 'P20', qty: 3, unit: 99000 }, { sku: 'ENDO', qty: 3, unit: 18000 }], discountPct: 10, status: 'report_ready', reportId: 'VTL-1041-20X', payments: [{ id: uid(), amount: 316000, method: 'Wire', at: d(39), by: 'Alex' }], samplesAt: d(36), notes: [{ by: 'Alex', at: d(36), text: '3 of 3 vials arrived intact, cold pack still frozen.' }] }),
    mkOrder({ customerId: 'c2', snap: snapOf(C.c2), createdAt: d(26), items: [{ sku: 'PUR', qty: 6, unit: 19500 }, { sku: 'ID', qty: 6, unit: 21500 }], discountPct: 5, status: 'in_analysis', payments: [{ id: uid(), amount: 233700, method: 'Zelle', at: d(24), by: 'Alex' }], samplesAt: d(20), notes: [{ by: 'Alex', at: d(20), text: 'Received 6 lots; lot NG-22 label smudged, confirmed by photo with Marcus.' }] }),
    mkOrder({ customerId: 'c3', snap: snapOf(C.c3), createdAt: d(14), items: [{ sku: 'P12', qty: 2, unit: 76000 }], status: 'samples_received', payments: [{ id: uid(), amount: 76000, method: 'Wire', at: d(12), by: 'Sam' }], samplesAt: d(8), notes: [{ by: 'Sam', at: d(8), text: 'Second shipment still on the way — 1 of 2 samples here.' }] }),
    mkOrder({ customerId: 'c1', snap: snapOf(C.c1), createdAt: d(12), items: [{ sku: 'P15', qty: 2, unit: 79000 }], discountPct: 10, status: 'paid_awaiting_samples', payments: [{ id: uid(), amount: 142200, method: 'Wire', at: d(11), by: 'Alex' }] }),
    mkOrder({ customerId: 'c4', snap: snapOf(C.c4), createdAt: d(6), items: [{ sku: 'PUR', qty: 1, unit: 21500 }, { sku: 'ENDO', qty: 1, unit: 18000 }], status: 'awaiting_payment' }),
    mkOrder({ customerId: 'c6', snap: snapOf(C.c6), createdAt: d(5), items: [{ sku: 'STER', qty: 4, unit: 29000 }], status: 'in_analysis', payments: [{ id: uid(), amount: 60000, method: 'Crypto', at: d(4), by: 'Alex' }], samplesAt: d(3) }),
    mkOrder({ customerId: 'c5', snap: snapOf(C.c5), createdAt: d(4), items: [{ sku: 'P10', qty: 1, unit: 64000 }], status: 'awaiting_payment' }),
    mkOrder({ customerId: 'c8', snap: snapOf(C.c8), createdAt: d(2), items: [{ sku: 'P8', qty: 2, unit: 52000 }, { sku: 'MET', qty: 2, unit: 10500 }], status: 'draft' }),
    mkOrder({ customerId: 'c2', snap: snapOf(C.c2), createdAt: d(1), items: [{ sku: 'P10', qty: 3, unit: 64000 }], discountPct: 5, status: 'awaiting_payment' }),
    mkOrder({ customerId: 'c3', snap: snapOf(C.c3), createdAt: d(160), items: [{ sku: 'FULL', qty: 1, unit: 79000 }], status: 'cancelled', notes: [{ by: 'Alex', at: d(159), text: 'Customer pulled the lot before shipping samples.' }] }),
  ];
  const msg = (seq, from, name, body, at, replyTo) => ({ seq, from, senderName: name, body, at, replyToId: replyTo ?? null });
  const threads = {
    c1: { nextSeq: 7, staffReadSeq: 6, messages: [
      msg(1, 'customer', 'Dana Whitfield', 'Hi — three more lots of tirzepatide coming your way Monday. Same 20X depth as last time plus endotoxin.', d(42) + 3600000),
      msg(2, 'staff', 'Alex', 'Sounds good. I built the order and sent the invoice — 3 × 20X Full Spectrum and 3 × endotoxin with your saved pricing.', d(42) + 7200000),
      msg(3, 'customer', 'Dana Whitfield', 'Wire went out this morning.', d(39)),
      msg(4, 'staff', 'Alex', 'Payment received in full, thanks. We’ll confirm when the samples arrive.', d(39) + 3600000),
      msg(5, 'customer', 'Dana Whitfield', 'Any chance the next batch report can break out the related substances table like the demo COA?', d(2)),
      msg(6, 'staff', 'Sam', 'Yes — the 20X report already carries it; I’ll make sure the related-substances page is in the summary PDF too.', d(2) + 1800000, 5),
    ] },
    c2: { nextSeq: 4, staffReadSeq: 1, messages: [
      msg(1, 'staff', 'Alex', 'Heads up: lot NG-22’s label arrived smudged. Photo attached to the order — can you confirm the lot number?', d(20)),
      msg(2, 'customer', 'Marcus Lee', 'Confirmed, that’s NG-22. Thanks for checking.', d(19)),
      msg(3, 'customer', 'Marcus Lee', 'Also — can I get a quote for sterility on the next run? Probably 4 vials.', d(0) - 7200000),
    ] },
    c3: { nextSeq: 3, staffReadSeq: 2, messages: [
      msg(1, 'customer', 'Priya Raman', 'Second sample ships tomorrow, sorry for the split shipment.', d(7)),
      msg(2, 'staff', 'Sam', 'No problem — we logged 1 of 2 received and will start both together.', d(7) + 3600000),
    ] },
    c4: { nextSeq: 2, staffReadSeq: 0, messages: [
      msg(1, 'customer', 'Tom Okafor', 'Just placed my first order — how do I ship the vial to you? Does it need a cold pack?', d(0) - 14400000),
    ] },
    c6: { nextSeq: 2, staffReadSeq: 1, messages: [
      msg(1, 'staff', 'Alex', 'Your sterility run is in the incubation window — results land in about 14 days from receipt.', d(3)),
    ] },
  };
  const notifications = [
    { id: uid(), at: d(0) - 7200000, read: false, text: 'New message from Marcus Lee (Northgate Peptide Supply).', href: '#/messages?c=c2' },
    { id: uid(), at: d(0) - 14400000, read: false, text: 'New message from Tom Okafor.', href: '#/messages?c=c4' },
    { id: uid(), at: d(1), read: false, text: 'Order VTL-1049 created for Marcus Lee — awaiting payment.', href: '#/orders/o1049' },
    { id: uid(), at: d(2), read: true, text: 'New message from Dana Whitfield (Apex Research Collective).', href: '#/messages?c=c1' },
    { id: uid(), at: d(4), read: true, text: 'Payment of $600.00 recorded on VTL-1046.', href: '#/orders/o1046' },
    { id: uid(), at: d(36), read: true, text: 'Report VTL-1041-20X issued for Apex Research Collective.', href: '#/orders/o1041' },
  ];
  const templates = [
    { id: uid(), name: 'Shipping instructions', body: 'You can ship samples to the lab at the address on your order page. Lyophilized vials are fine at ambient temperature; reconstituted or liquid samples need a cold pack. Please include the order number inside the box.' },
    { id: uid(), name: 'Samples received', body: 'Your samples arrived today and have been logged against your order. Analysis starts with the next run; we’ll message you when the report is issued.' },
    { id: uid(), name: 'Report ready', body: 'Your report is issued. You can verify and download it any time from the Verify page using the report ID on your order.' },
    { id: uid(), name: 'Payment reminder', body: 'A balance is still due on your order. Payment details are on the order page — reply here if anything is unclear.' },
  ];
  // Make the seeded lab queues interesting: a rush order and a lot number or two.
  const byNo = Object.fromEntries(orders.map(o => [o.number, o]));
  byNo['VTL-1046'].priority = 'rush';
  byNo['VTL-1041'].items[0].lot = 'APX-2231';
  byNo['VTL-1041'].items[1].lot = 'APX-2231';
  byNo['VTL-1042'].items[0].lot = 'NG-21';
  byNo['VTL-1042'].items[1].lot = 'NG-22';
  const state = migrate({ v: 1, settings: { displayName: 'Alex' }, customers, orders, threads, notifications, templates, nextOrderNo: n });
  // One finished-but-unpaid order so the Delivery queue demos the payment hold.
  byNo['VTL-1046'].items.forEach(it => Object.assign(it.lab, { state: 'complete', completedAt: d(1) }));
  return state;
}

/* v1 → v2: per-item lab lifecycle (lot, receipt, testing clock), order priority/history, report numbers. */
function migrate(p) {
  if (p.v >= 2) return p;
  p.nextReportNo = p.nextReportNo || 1000000;
  const sorted = [...p.orders].sort((a, b) => a.createdAt - b.createdAt);
  for (const o of sorted) {
    o.priority = o.priority || 'standard';
    o.history = o.history || [];
    if (o.reportNumber === undefined) o.reportNumber = null;
    o.items.forEach(it => {
      if (it.lab) return;
      const lab = { lot: it.lot || '', state: 'waiting', receivedAt: null, receivedBy: null, missingNote: '', startedAt: null, dueAt: null, completedAt: null };
      delete it.lot;
      const recvAt = o.samplesAt || o.createdAt + DAY;
      if (o.status === 'samples_received') Object.assign(lab, { state: 'received', receivedAt: recvAt, receivedBy: 'Alex' });
      else if (o.status === 'in_analysis') Object.assign(lab, { state: 'testing', receivedAt: recvAt, receivedBy: 'Alex', startedAt: recvAt, dueAt: dueFor(recvAt, o.priority) });
      else if (o.status === 'report_ready') Object.assign(lab, { state: 'complete', receivedAt: recvAt, receivedBy: 'Alex', startedAt: recvAt, dueAt: dueFor(recvAt, o.priority), completedAt: recvAt + DAY });
      it.lab = lab;
    });
    if (o.status === 'report_ready' && o.reportNumber == null) o.reportNumber = p.nextReportNo++;
  }
  p.v = 2;
  return p;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const p = JSON.parse(raw); if (p && p.v >= 1) return migrate(p); }
  } catch (e) { /* fall through to a fresh seed */ }
  return seed();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Could not save — browser storage is unavailable.', true); } }
S = load(); save();

/* ================= derived ================= */
const cust = id => S.customers.find(c => c.id === id) || null;
const order = id => S.orders.find(o => o.id === id) || null;
const custOrders = id => S.orders.filter(o => o.customerId === id && !o.archived).sort((a, b) => b.createdAt - a.createdAt);

const orderSubtotal = o => o.items.reduce((a, it) => a + it.unit * it.qty, 0);
const orderTotal = o => Math.round(orderSubtotal(o) * (100 - (o.discountPct || 0)) / 100);
const orderPaid = o => o.payments.reduce((a, p) => a + p.amount, 0);
const balanceDue = o => Math.max(0, orderTotal(o) - orderPaid(o));
const samplesTotal = o => o.items.reduce((a, it) => a + it.qty, 0);

/* Header degrade rule: heading = business, else contact name, else email; detail line never repeats the heading. */
const custHeading = c => c.business || c.name || c.email || 'Customer';
const custDetailLine = c => {
  const parts = [];
  if (c.business && c.name) parts.push(esc(c.name));
  if (c.email && (c.business || c.name)) parts.push(`<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`);
  else if (!c.email) parts.push('<span class="note" style="letter-spacing:0">Email to be confirmed</span>');
  return parts.join(' · ');
};
const custLineText = c => [c.business, c.name, c.email].filter(Boolean).join(' · ') || 'Customer';

const unitPriceFor = (c, sku) => (c && c.prices && c.prices[sku] != null) ? c.prices[sku] : SVC[sku].price;

function orderFlags(o) {
  const f = [];
  if (['samples_received', 'in_analysis', 'report_ready'].includes(o.status) && balanceDue(o) > 0) f.push({ cls: 'flag-due', text: 'Payment still due' });
  if (o.items.some(it => it.lab && it.lab.state === 'missing')) f.push({ cls: 'flag-bad', text: 'Sample missing' });
  if (o.status === 'paid_awaiting_samples' && Date.now() - o.createdAt > 10 * DAY) f.push({ cls: 'flag-due', text: 'Samples overdue' });
  if (o.priority === 'rush') f.push({ cls: 'flag-due', text: 'Rush' });
  if (testingOverdue(o)) f.push({ cls: 'flag-bad', text: 'Past due' });
  if (!o.snap.email) f.push({ cls: 'flag-info', text: 'Email to be confirmed' });
  const c = cust(o.customerId);
  if (c && c.signedIn === false) f.push({ cls: 'flag-info', text: 'Not signed in yet' });
  return f;
}
const needsAttention = o => orderFlags(o).some(f => f.cls === 'flag-due' || f.cls === 'flag-bad');
const testingOverdue = o => o.items.some(it => it.lab && it.lab.state === 'testing' && it.lab.dueAt && it.lab.dueAt < Date.now());
const receivedCount = o => o.items.filter(it => it.lab && ['received', 'testing', 'complete'].includes(it.lab.state)).length;
const allComplete = o => o.items.length > 0 && o.items.every(it => it.lab && it.lab.state === 'complete');
const inLab = o => !o.archived && o.status !== 'draft' && o.status !== 'cancelled';

/* ---- lab actions (every row action is also a bulk action on the Lab queues) ---- */
function logEvent(o, text) { o.history.push({ at: Date.now(), by: S.settings.displayName || 'Admin', text }); }
const svcName = it => SVC[it.sku] ? SVC[it.sku].name : it.sku;

function markReceived(o, idx) {
  const lab = o.items[idx].lab;
  if (!['waiting', 'missing'].includes(lab.state)) return;
  Object.assign(lab, { state: 'received', receivedAt: Date.now(), receivedBy: S.settings.displayName || 'Admin', missingNote: '' });
  logEvent(o, `Sample received — ${svcName(o.items[idx])}${lab.lot ? ` (lot ${lab.lot})` : ''}`);
  // Receipt moves the fulfillment stage once everything is here; it never starts testing.
  if (receivedCount(o) === o.items.length) {
    o.samplesAt = o.samplesAt || Date.now();
    if (['awaiting_payment', 'paid_awaiting_samples'].includes(o.status)) o.status = 'samples_received';
  }
}
function markMissing(o, idx, note) {
  const lab = o.items[idx].lab;
  if (!['waiting', 'received'].includes(lab.state)) return;
  Object.assign(lab, { state: 'missing', missingNote: note || '', receivedAt: null, receivedBy: null });
  logEvent(o, `Sample reported missing — ${svcName(o.items[idx])}${note ? `: ${note}` : ''}`);
}
function startTesting(o, idx) {
  const lab = o.items[idx].lab;
  if (lab.state !== 'received') return;
  Object.assign(lab, { state: 'testing', startedAt: Date.now(), dueAt: dueFor(Date.now(), o.priority) });
  logEvent(o, `Testing started — ${svcName(o.items[idx])} (due ${fdate(lab.dueAt)})`);
  if (['samples_received', 'paid_awaiting_samples', 'awaiting_payment'].includes(o.status)) o.status = 'in_analysis';
}
function completeTesting(o, idx) {
  const lab = o.items[idx].lab;
  if (lab.state !== 'testing') return;
  Object.assign(lab, { state: 'complete', completedAt: Date.now() });
  logEvent(o, `Testing complete — ${svcName(o.items[idx])}`);
}
/* Deliver issues the report. A balance due is a payment hold: the report cannot be delivered until it clears. */
function deliverReport(o) {
  if (!allComplete(o) || o.status === 'report_ready') return false;
  if (balanceDue(o) > 0) { toast(`Could not deliver ${o.number} — payment hold (${money(balanceDue(o))} due).`, true); return false; }
  const noCert = o.items.filter(it => it.lab && !it.lab.coa).length;
  if (noCert && !confirm(`${o.number}: ${noCert} of ${o.items.length} ${noCert === 1 ? 'sample has' : 'samples have'} no certificate attached. Deliver the report anyway?`)) return false;
  o.status = 'report_ready';
  o.reportNumber = o.reportNumber ?? S.nextReportNo++;
  o.reportId = o.reportId || o.number + '-R';
  logEvent(o, `Report #${o.reportNumber.toLocaleString('en-US')} delivered (${o.reportId})`);
  notify(`Report ${o.reportId} issued for ${o.snap.business || o.snap.name || o.snap.email}.`, '#/orders/' + o.id);
  return true;
}

function labAttentionCount() {
  let n = 0;
  for (const o of S.orders) {
    if (!inLab(o)) continue;
    n += o.items.filter(it => it.lab && ['waiting', 'missing', 'received'].includes(it.lab.state)).length;
    n += o.items.filter(it => it.lab && it.lab.state === 'testing' && it.lab.dueAt < Date.now()).length;
    if (allComplete(o) && o.status !== 'report_ready') n += 1;
  }
  return n;
}

function threadUnread(t) { return t.messages.filter(m => m.from === 'customer' && m.seq > (t.staffReadSeq || 0)).length; }
function unreadConvCount() { return Object.values(S.threads).filter(t => threadUnread(t) > 0).length; }
function unreadNotifCount() { return S.notifications.filter(x => !x.read).length; }

function notify(text, href) { S.notifications.unshift({ id: uid(), at: Date.now(), read: false, text, href }); }

/* ================= toasts, dialogs, menus ================= */
function toast(text, err) {
  const el = document.createElement('div');
  el.className = 'toast' + (err ? ' err' : '');
  el.textContent = text;
  $('#toasts').append(el);
  setTimeout(() => { el.style.transition = 'opacity .4s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 450); }, 3200);
}

let dirtyDialog = false;
function dialog(html, { onsubmit, onclose } = {}) {
  dirtyDialog = false;
  const root = $('#dialogRoot');
  root.innerHTML = `<div class="dlg-backdrop"><div class="dlg" role="dialog" aria-modal="true">${html}</div></div>`;
  const back = root.firstElementChild, dlg = $('.dlg', root);
  const prev = document.activeElement;
  const close = (force) => {
    if (dirtyDialog && !force && !confirm('Discard your changes?')) return;
    root.innerHTML = '';
    document.removeEventListener('keydown', onKey, true);
    if (prev && prev.focus) prev.focus();
    if (onclose) onclose();
  };
  const onKey = e => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    if (e.key === 'Tab') { // contain focus
      const f = $$('button,input,select,textarea,a[href]', dlg).filter(x => !x.disabled);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };
  document.addEventListener('keydown', onKey, true);
  back.addEventListener('mousedown', e => { if (e.target === back) close(); });
  dlg.addEventListener('input', () => { dirtyDialog = true; });
  $$('[data-close]', dlg).forEach(b => b.addEventListener('click', () => close()));
  const form = $('form', dlg);
  if (form && onsubmit) form.addEventListener('submit', e => { e.preventDefault(); onsubmit(form, () => close(true)); });
  const first = $('input,select,textarea,button', dlg); if (first) first.focus();
  return { close };
}

let openMenu = null;
function popMenu(anchor, itemsHtml, onPick) {
  closeMenu();
  const pop = document.createElement('div');
  pop.className = 'menu-pop'; pop.setAttribute('role', 'menu'); pop.innerHTML = itemsHtml;
  anchor.parentElement.append(pop);
  openMenu = pop;
  pop.addEventListener('click', e => {
    const b = e.target.closest('button[data-act]');
    if (b) { closeMenu(); onPick(b.dataset.act); }
  });
  setTimeout(() => document.addEventListener('click', closeMenuOnOutside), 0);
}
function closeMenuOnOutside(e) { if (openMenu && !openMenu.contains(e.target)) closeMenu(); }
function closeMenu() { if (openMenu) { openMenu.remove(); openMenu = null; document.removeEventListener('click', closeMenuOnOutside); } }

/* ================= shell ================= */
const NAV = [
  { title: 'Overview', items: [
    { href: '#/home', match: p => p[0] === 'home', label: 'Dashboard', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 10.8 12 3.6l8.5 7.2"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/></svg>' },
  ] },
  { title: 'Sales', items: [
    { href: '#/orders', match: p => p[0] === 'orders', label: 'Orders', icon: I.orders },
    { href: '#/lab', match: p => p[0] === 'lab', label: 'Lab queues', icon: I.lab, badge: labAttentionCount },
    { href: '#/messages', match: p => p[0] === 'messages', label: 'Messages', icon: I.messages, badge: unreadConvCount },
    { href: '#/customers', match: p => p[0] === 'customers', label: 'Customers', icon: I.customers },
  ] },
  { title: 'Admin', items: [
    { href: '#/users', match: p => p[0] === 'users', label: 'User management', icon: I.customers },
  ] },
  { title: 'Consoles', items: [
    { href: '/lab', match: () => false, label: 'Lab console', icon: I.lab },
    { href: '/admin-certs', match: () => false, label: 'Certificates', icon: I.orders },
  ] },
  { title: 'Account', items: [
    { href: '#/notifications', match: p => p[0] === 'notifications', label: 'Notifications', icon: I.bell, badge: unreadNotifCount },
    { href: '#/settings', match: p => p[0] === 'settings', label: 'Settings', icon: I.settings },
  ] },
];
const TABS = ['#/orders', '#/messages', '#/customers', '#/notifications'];

function navItemHtml(it, path) {
  const cur = it.match(path) ? ' aria-current="page"' : '';
  const n = it.badge ? it.badge() : 0;
  const badge = n > 0 ? `<span class="nav-badge" aria-label="${n > 99 ? 'More than 99' : n} unread">${n > 99 ? '99+' : n}</span>` : '';
  return `<a class="nav-item" href="${it.href}"${cur}>${it.icon}<span>${it.label}</span>${badge}</a>`;
}

function renderShell(path) {
  $('#sideNav').innerHTML = NAV.map(g =>
    `<div class="nav-group"><p class="nav-group-title">${g.title}</p><ul>${g.items.map(it => `<li>${navItemHtml(it, path)}</li>`).join('')}</ul></div>`).join('');
  const allItems = NAV.flatMap(g => g.items);
  $('#tabbar').innerHTML = TABS.map(h => {
    const it = allItems.find(x => x.href === h);
    const n = it.badge ? it.badge() : 0;
    const badge = n > 0 ? `<span class="tab-count" aria-label="${n > 99 ? 'More than 99' : n} unread">${n > 99 ? '99+' : n}</span>` : '';
    return `<a href="${h}" aria-label="${it.label}"${it.match(path) ? ' aria-current="page"' : ''}>${it.icon}${badge}</a>`;
  }).join('');
  $('#menuSheetBody').innerHTML = NAV.map(g =>
    `<div class="menu-card"><p class="nav-group-title">${g.title}</p>${g.items.map(it => {
      const n = it.badge ? it.badge() : 0;
      return `<a href="${it.href}">${it.icon}<span>${it.label}</span>${n ? `<span class="nav-badge">${n > 99 ? '99+' : n}</span><span></span>` : ''}</a>`;
    }).join('')}</div>`).join('');
}

const menuSheet = $('#menuSheet'), menuBtn = $('#menuBtn');
function setMenu(open) {
  menuSheet.hidden = !open;
  menuBtn.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
  if (open) $('#menuClose').focus();
}
menuBtn.addEventListener('click', () => setMenu(true));
$('#menuClose').addEventListener('click', () => { setMenu(false); menuBtn.focus(); });
menuSheet.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menuSheet.hidden) { setMenu(false); menuBtn.focus(); } });

/* ================= router ================= */
function parseHash() {
  const h = location.hash.replace(/^#\/?/, '') || 'home';
  const [pathPart, qs] = h.split('?');
  const path = pathPart.split('/').filter(Boolean);
  const params = new URLSearchParams(qs || '');
  return { path: path.length ? path : ['home'], params };
}
function go(hash, replace) {
  if (replace) {
    history.replaceState(null, '', hash);
    route();
  } else location.hash = hash;
}
function route() {
  consumeCoaInbox();
  closeMenu();
  const { path, params } = parseHash();
  renderShell(path);
  const view = $('#view');
  try {
    if (path[0] === 'home') return viewHome(view);
    if (path[0] === 'orders' && path.length === 1) return viewBuilder(view);
    if (path[0] === 'orders' && path[1] === 'history') return viewOrderHistory(view, params);
    if (path[0] === 'orders' && path[1]) return viewOrderDetail(view, path[1]);
    if (path[0] === 'lab') return viewLab(view, params);
    if (path[0] === 'messages') return viewMessages(view, params);
    if (path[0] === 'customers') return viewCustomers(view, params);
    if (path[0] === 'notifications') return viewNotifications(view);
    if (path[0] === 'settings') return viewSettings(view);
    if (path[0] === 'users') return viewUsers(view);
  } catch (e) {
    console.error(e);
    view.innerHTML = `<div class="card empty"><b>Something went wrong</b><p>Reload the page to continue.</p></div>`;
    return;
  }
  view.innerHTML = `<div class="card empty"><b>Not found</b><p>That page does not exist.</p><p style="margin-top:10px"><a class="btn sm ghost" href="#/orders">Back to Orders</a></p></div>`;
}
window.addEventListener('hashchange', route);

/* =====================================================================
   DASHBOARD — landing after sign-in
   ===================================================================== */
function viewHome(view) {
  const live = S.orders.filter(o => !o.archived);
  const attn = live.filter(needsAttention).length;
  const ready = live.filter(o => o.status === 'report_ready').length;
  const analysis = live.filter(o => o.status === 'in_analysis').length;
  const lq = labAttentionCount(), msgs = unreadConvCount(), notifs = unreadNotifCount();
  const tile = (href, n, label, hot) =>
    `<a class="home-tile${hot && n > 0 ? ' hot' : ''}" href="${href}"><b class="tnum">${n}</b><span>${label}</span></a>`;
  view.innerHTML = `
  <div class="page-head">
    <div><span class="eyebrow">Overview</span><h1>Dashboard</h1></div>
  </div>


  <p class="flabel" style="margin:18px 0 10px;font-family:var(--f-data);font-size:.64rem;letter-spacing:.14em;text-transform:uppercase;color:var(--ink-3)">Today</p>
  <div class="home-stats">
    ${tile('#/orders/history?status=attention', attn, 'orders need attention', true)}
    ${tile('#/lab', lq, 'lab queue items', true)}
    ${tile('#/messages', msgs, 'unread conversations', false)}
    ${tile('#/notifications', notifs, 'notifications', false)}
    ${tile('#/orders/history?status=in_analysis', analysis, 'in analysis', false)}
    ${tile('#/orders/history?status=report_ready', ready, 'reports ready', false)}
  </div>

  <div class="home-row">
    <a class="btn ghost sm" href="#/orders">New order</a>
    <a class="btn ghost sm" href="/lab">Lab console</a>
    <a class="btn ghost sm" href="/admin-certs">Certificates</a>
    <a class="btn ghost sm" href="#/users">User management</a>
  </div>`;
}

/* =====================================================================
   ORDERS — builder (home)
   ===================================================================== */
/* In-progress order state is memory-only: navigation keeps it, reload warns, submission clears it. */
const draft = { mode: 'existing', customerId: '', newCust: { name: '', business: '', email: '' }, qty: {}, discount: null, issueNow: true, rush: false };
const draftHasItems = () => Object.values(draft.qty).some(q => q > 0);
window.addEventListener('beforeunload', e => { if (draftHasItems()) { e.preventDefault(); e.returnValue = ''; } });

function draftCustomer() { return draft.mode === 'existing' ? cust(draft.customerId) : null; }
function draftDiscount() {
  if (draft.discount != null) return draft.discount;
  const c = draftCustomer();
  return c ? (c.discountPct || 0) : 0;
}

function viewBuilder(view) {
  const c = draftCustomer();
  const lines = SERVICES.filter(s => (draft.qty[s.sku] || 0) > 0).map(s => ({ s, qty: draft.qty[s.sku], unit: unitPriceFor(c, s.sku) }));
  const subtotal = lines.reduce((a, l) => a + l.unit * l.qty, 0);
  const disc = draftDiscount();
  const total = Math.round(subtotal * (100 - disc) / 100);
  const customerChosen = draft.mode === 'existing' ? !!c : !!draft.newCust.name.trim();
  const blocked = !customerChosen || !lines.length;

  view.innerHTML = `
  <div class="page-head">
    <div><span class="eyebrow">Orders</span><h1>New order</h1></div>
    <div class="spacer"></div>
    <a class="btn ghost sm" href="#/orders/history">Order history</a>
  </div>

  <section class="card cust-section" aria-label="Customer" style="margin-bottom:18px">
    <div class="seg" role="group" aria-label="Customer kind">
      <button type="button" data-mode="existing" aria-pressed="${draft.mode === 'existing'}">Existing customer</button>
      <button type="button" data-mode="new" aria-pressed="${draft.mode === 'new'}">New customer</button>
    </div>
    ${draft.mode === 'existing' ? `
      <div class="field-row">
        <label class="field" style="max-width:340px"><span>Customer</span>
          <select id="bCust">
            <option value="">Choose a customer</option>
            ${S.customers.map(x => `<option value="${x.id}"${x.id === draft.customerId ? ' selected' : ''}>${esc(custLineText(x))}</option>`).join('')}
          </select>
        </label>
      </div>
      ${c ? `<div class="cust-meta">
        <span>${c.email ? esc(c.email) : 'Email to be confirmed'}</span>
        <span>Default discount: ${c.discountPct || 0}%</span>
        ${Object.keys(c.prices || {}).length ? `<span>${Object.keys(c.prices).length} saved price${Object.keys(c.prices).length === 1 ? '' : 's'}</span>` : ''}
        ${c.signedIn === false ? '<span class="badge-notsigned">Not signed in yet</span>' : ''}
      </div>` : ''}` : `
      <div class="field-row">
        <label class="field"><span>Full name <span class="req">*</span></span><input type="text" id="bName" value="${esc(draft.newCust.name)}" autocomplete="off"></label>
        <label class="field"><span>Business name</span><input type="text" id="bBiz" value="${esc(draft.newCust.business)}" autocomplete="off" placeholder="Optional"></label>
        <label class="field"><span>Email</span><input type="email" id="bEmail" value="${esc(draft.newCust.email)}" autocomplete="off" placeholder="Optional"></label>
      </div>
      <p class="note" style="letter-spacing:.02em">Business name and email can be filled in later from the order page.</p>`}
  </section>

  <div class="builder">
    <section aria-label="Services">
      <div class="catalog-grid">
        ${SERVICES.map(s => {
          const q = draft.qty[s.sku] || 0;
          const unit = unitPriceFor(c, s.sku);
          const saved = c && c.prices && c.prices[s.sku] != null;
          return `<div class="card svc-card">
            ${q > 0 ? `<span class="pill flag-ok in-order-tag">${q} in order</span>` : ''}
            <span class="svc-tag">${esc(s.tag)}</span>
            <span class="svc-name">${esc(s.name)}</span>
            <span class="svc-price">${money(unit)} <span class="per">/ sample</span>${saved ? '<span class="saved">Saved price</span>' : ''}</span>
            <div class="stepper" data-sku="${s.sku}">
              <button type="button" data-d="-1" aria-label="Fewer ${esc(s.name)} samples">&minus;</button>
              <output aria-live="polite">${q}</output>
              <button type="button" data-d="1" aria-label="More ${esc(s.name)} samples">+</button>
            </div>
          </div>`;
        }).join('')}
      </div>
    </section>

    <aside class="summary-col" aria-label="Order summary">
      <div class="card summary-card" id="orderSummary">
        <h2 style="font-size:1.05rem">Order summary</h2>
        ${lines.length ? `<ul class="summary-lines">
          ${lines.map(l => `<li><span class="nm">${esc(l.s.name)}</span><span class="qty">×${l.qty}</span><span class="amt">${money(l.unit * l.qty)}</span></li>`).join('')}
        </ul>` : `<p style="font-size:.86rem;color:var(--ink-2)">No services selected yet.</p>`}
        <div class="field-row" style="align-items:center">
          <label class="field" style="flex:0 0 auto"><span>Discount (%)</span>
            <input type="number" id="bDisc" min="0" max="100" step="1" value="${disc}" style="width:90px">
          </label>
          ${c && draft.discount == null && (c.discountPct || 0) > 0 ? `<span class="note" style="letter-spacing:.02em;align-self:end;padding-bottom:10px">Customer default</span>` : ''}
        </div>
        <div class="summary-total"><span class="lbl">Estimated total (USD)</span><span class="val">${lines.length ? money(total) : '—'}</span></div>
        <label style="display:flex;gap:8px;align-items:center;font-size:.86rem"><input type="checkbox" id="bRush" ${draft.rush ? 'checked' : ''} style="min-height:0;width:17px;height:17px"> Rush turnaround (${TURNAROUND_DAYS.rush} days from testing start; standard is ${TURNAROUND_DAYS.standard})</label>
        <label style="display:flex;gap:8px;align-items:center;font-size:.86rem"><input type="checkbox" id="bIssue" ${draft.issueNow ? 'checked' : ''} style="min-height:0;width:17px;height:17px"> Issue for payment now</label>
        <button class="btn" id="bSubmit" ${blocked ? 'disabled' : ''}>Create order</button>
        ${!customerChosen ? '<p class="note" style="letter-spacing:.02em">Choose or name a customer first.</p>' : ''}
      </div>
    </aside>
  </div>

  ${lines.length ? `<div class="review-bar" id="reviewBar">
    <span class="sum">${lines.reduce((a, l) => a + l.qty, 0)} sample${lines.reduce((a, l) => a + l.qty, 0) === 1 ? '' : 's'} · ${money(total)}</span>
    <button class="btn sm" id="jumpSummary" style="background:#fff;color:var(--ink)">Review order ${I.down}</button>
  </div>` : ''}`;

  $$('.seg button', view).forEach(b => b.addEventListener('click', () => { draft.mode = b.dataset.mode; viewBuilder(view); }));
  const sel = $('#bCust', view);
  if (sel) sel.addEventListener('change', () => { draft.customerId = sel.value; draft.discount = null; viewBuilder(view); });
  ['bName', 'bBiz', 'bEmail'].forEach(id => {
    const el = $('#' + id, view);
    if (el) el.addEventListener('input', () => {
      draft.newCust[id === 'bName' ? 'name' : id === 'bBiz' ? 'business' : 'email'] = el.value;
      if (id === 'bName') { // only the submit gating depends on the name; avoid re-render per keypress elsewhere
        const btn = $('#bSubmit', view);
        if (btn) btn.disabled = !el.value.trim() || !draftHasItems();
        const hint = btn && btn.nextElementSibling;
        if (hint) hint.hidden = !!el.value.trim();
      }
    });
  });
  $$('.stepper', view).forEach(st => st.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const sku = st.dataset.sku;
    draft.qty[sku] = Math.max(0, (draft.qty[sku] || 0) + Number(b.dataset.d));
    viewBuilder(view);
  }));
  const discEl = $('#bDisc', view);
  discEl.addEventListener('change', () => {
    const v = Math.min(100, Math.max(0, Number(discEl.value) || 0));
    draft.discount = v; viewBuilder(view);
  });
  $('#bIssue', view).addEventListener('change', e => { draft.issueNow = e.target.checked; });
  $('#bRush', view).addEventListener('change', e => { draft.rush = e.target.checked; });
  const jump = $('#jumpSummary', view);
  if (jump) jump.addEventListener('click', () => $('#orderSummary').scrollIntoView({ behavior: 'smooth', block: 'start' }));
  $('#bSubmit', view).addEventListener('click', () => submitOrder(view));
}

function submitOrder(view) {
  let c = draftCustomer();
  if (draft.mode === 'new') {
    const name = draft.newCust.name.trim();
    if (!name) { toast('Could not create the order — the customer needs a name.', true); return; }
    const email = draft.newCust.email.trim().toLowerCase();
    if (email) {
      const clash = S.customers.find(x => x.email && x.email.toLowerCase() === email);
      if (clash) { toast(`Could not create the customer — ${custLineText(clash)} already uses that email.`, true); return; }
    }
    c = { id: 'c' + uid(), name, business: draft.newCust.business.trim(), email, signedIn: false, stage: 'new', notes: '', discountPct: 0, prices: {}, createdAt: Date.now() };
    S.customers.push(c);
  }
  if (!c) { toast('Could not create the order — choose a customer first.', true); return; }
  const items = SERVICES.filter(s => (draft.qty[s.sku] || 0) > 0).map(s => ({
    sku: s.sku, qty: draft.qty[s.sku], unit: unitPriceFor(c, s.sku),
    lab: { lot: '', state: 'waiting', receivedAt: null, receivedBy: null, missingNote: '', startedAt: null, dueAt: null, completedAt: null },
  }));
  if (!items.length) { toast('Could not create the order — add at least one service.', true); return; }
  const o = {
    id: 'o' + S.nextOrderNo, number: 'VTL-' + S.nextOrderNo, createdAt: Date.now(), customerId: c.id,
    snap: { name: c.name, business: c.business, email: c.email },
    items, discountPct: draftDiscount(), status: draft.issueNow ? 'awaiting_payment' : 'draft',
    priority: draft.rush ? 'rush' : 'standard', payments: [], notes: [], history: [],
    samplesAt: null, reportId: null, reportNumber: null, archived: false,
  };
  S.nextOrderNo++;
  S.orders.push(o);
  logEvent(o, `Order created${o.priority === 'rush' ? ' (rush)' : ''}${o.status === 'awaiting_payment' ? ' and issued for payment' : ' as a draft'}`);
  notify(`Order ${o.number} created for ${custLineText(c)}${o.status === 'awaiting_payment' ? ' — awaiting payment' : ' (draft)'}.`, '#/orders/' + o.id);
  save();
  Object.assign(draft, { customerId: '', newCust: { name: '', business: '', email: '' }, qty: {}, discount: null, rush: false });
  toast(`Order ${o.number} created${o.status === 'awaiting_payment' ? ' and issued for payment' : ' as a draft'}.`);
  go('#/orders/' + o.id);
}

/* =====================================================================
   ORDERS — history
   ===================================================================== */
const hist = { q: '', from: '', through: '', sort: 'newest', filtersOpen: false };

const HIST_TABS = [
  { id: 'all', label: 'All' },
  { id: 'attention', label: 'Needs attention' },
  { id: 'draft', label: 'Draft' },
  { id: 'awaiting_payment', label: 'Awaiting payment' },
  { id: 'paid_awaiting_samples', label: 'Awaiting samples' },
  { id: 'samples_received', label: 'Samples received' },
  { id: 'in_analysis', label: 'In analysis' },
  { id: 'report_ready', label: 'Report ready' },
  { id: 'cancelled', label: 'Cancelled' },
];

function histMatchesNarrowing(o) {
  const q = hist.q.trim().toLowerCase();
  if (q) {
    const hay = [o.number, o.snap.name, o.snap.business, o.snap.email].join(' ').toLowerCase();
    if (!hay.includes(q)) return false;
  }
  if (hist.from) { const t = new Date(hist.from + 'T00:00').getTime(); if (!isNaN(t) && o.createdAt < t) return false; }
  if (hist.through) { const t = new Date(hist.through + 'T23:59:59').getTime(); if (!isNaN(t) && o.createdAt > t) return false; }
  return true;
}
const histTabMatch = (o, tab) => tab === 'all' ? true : tab === 'attention' ? needsAttention(o) : o.status === tab;

function viewOrderHistory(view, params) {
  const tab = HIST_TABS.some(t => t.id === params.get('status')) ? params.get('status') : 'all';
  const base = S.orders.filter(o => !o.archived && histMatchesNarrowing(o));
  // Counts on every tab follow the search and date filters but never the chosen tab.
  const counts = Object.fromEntries(HIST_TABS.map(t => [t.id, base.filter(o => histTabMatch(o, t.id)).length]));
  let list = base.filter(o => histTabMatch(o, tab));
  list.sort((a, b) => hist.sort === 'oldest' ? a.createdAt - b.createdAt
    : hist.sort === 'total' ? orderTotal(b) - orderTotal(a)
    : b.createdAt - a.createdAt);
  const hiddenFilters = (hist.from ? 1 : 0) + (hist.through ? 1 : 0);

  view.innerHTML = `
  <div class="page-head">
    <div><span class="eyebrow">Orders</span><h1>Order history</h1></div>
    <div class="spacer"></div>
    <a class="btn sm" href="#/orders">${I.plus} New order</a>
  </div>

  <div class="tabstrip" role="tablist" aria-label="Filter orders by status">
    ${HIST_TABS.map(t => `<button role="tab" aria-selected="${t.id === tab}" data-tab="${t.id}" class="${t.id === 'attention' && counts.attention > 0 ? 'attn' : ''}">${t.label} (${counts[t.id]})</button>`).join('')}
  </div>

  <div class="toolbar">
    <div class="search-wrap">${I.search}<input type="search" id="hq" placeholder="Search orders" aria-label="Search orders" value="${esc(hist.q)}"></div>
    <span class="chooser"><label for="hsort">Sort:</label>
      <select id="hsort">
        <option value="newest"${hist.sort === 'newest' ? ' selected' : ''}>Newest first</option>
        <option value="oldest"${hist.sort === 'oldest' ? ' selected' : ''}>Oldest first</option>
        <option value="total"${hist.sort === 'total' ? ' selected' : ''}>Highest total</option>
      </select></span>
    <button class="btn ghost sm" id="hFilters" aria-expanded="${hist.filtersOpen}">Filters${hiddenFilters && !hist.filtersOpen ? ` <span class="nav-badge">${hiddenFilters}</span>` : ''}</button>
  </div>

  ${hist.filtersOpen ? `<div class="filters-panel">
    <label class="field"><span>From</span><input type="date" id="hfrom" value="${esc(hist.from)}"></label>
    <label class="field"><span>Through</span><input type="date" id="hthrough" value="${esc(hist.through)}"></label>
    <button class="btn ghost sm" id="hClear">Clear dates</button>
  </div>` : ''}

  ${list.length ? `
  <div class="card" style="overflow:visible">
    <table class="order-table">
      <thead><tr><th>Order</th><th style="width:38%">Customer</th><th>Samples</th><th>Status</th><th style="text-align:right">Total</th><th></th></tr></thead>
      ${list.map(o => orderRowHtml(o)).join('')}
    </table>
  </div>
  <ul class="stack-list only-phone" aria-label="Orders">${list.map(o => orderCardHtml(o)).join('')}</ul>`
  : `<div class="card empty"><b>No orders match</b><p>${hist.q || hiddenFilters ? 'Change the search or filters.' : 'Orders appear here once created.'}</p>${hist.q ? '<p style="margin-top:10px"><button class="btn ghost sm" id="hClearSearch">Clear search</button></p>' : ''}</div>`}`;

  $$('.tabstrip [role=tab]', view).forEach(b => b.addEventListener('click', () => {
    go(b.dataset.tab === 'all' ? '#/orders/history' : '#/orders/history?status=' + b.dataset.tab, true);
  }));
  const hq = $('#hq', view);
  let deb;
  hq.addEventListener('input', () => { hist.q = hq.value; clearTimeout(deb); deb = setTimeout(() => { const pos = hq.selectionStart; viewOrderHistory(view, params); const n = $('#hq'); n.focus(); n.setSelectionRange(pos, pos); }, 220); });
  $('#hsort', view).addEventListener('change', e => { hist.sort = e.target.value; viewOrderHistory(view, params); });
  $('#hFilters', view).addEventListener('click', () => { hist.filtersOpen = !hist.filtersOpen; viewOrderHistory(view, params); });
  const hf = $('#hfrom', view), ht = $('#hthrough', view), hc = $('#hClear', view);
  if (hf) hf.addEventListener('change', () => { hist.from = hf.value; viewOrderHistory(view, params); });
  if (ht) ht.addEventListener('change', () => { hist.through = ht.value; viewOrderHistory(view, params); });
  if (hc) hc.addEventListener('click', () => { hist.from = ''; hist.through = ''; viewOrderHistory(view, params); });
  const hcs = $('#hClearSearch', view); if (hcs) hcs.addEventListener('click', () => { hist.q = ''; viewOrderHistory(view, params); });

  $$('[data-status-for]', view).forEach(sel => sel.addEventListener('change', () => setOrderStatus(sel.dataset.statusFor, sel.value, () => viewOrderHistory(view, params))));
  $$('[data-order-menu]', view).forEach(btn => btn.addEventListener('click', e => {
    e.stopPropagation();
    const id = btn.dataset.orderMenu;
    popMenu(btn, `<button data-act="open">Open order</button><button data-act="message">Message customer</button><button class="danger" data-act="archive">Archive</button>`,
      act => {
        const o = order(id);
        if (act === 'open') go('#/orders/' + id);
        if (act === 'message') go('#/messages?c=' + o.customerId);
        if (act === 'archive') { o.archived = true; save(); toast(`Order ${o.number} archived.`); viewOrderHistory(view, params); }
      });
  }));
}

function statusControlHtml(o, attrs) {
  return `<select class="status-select" aria-label="Order status" title="${SMETA[o.status].label}" ${attrs}>
    ${STATUSES.map(s => `<option value="${s.id}"${s.id === o.status ? ' selected' : ''}>${s.short}</option>`).join('')}
  </select>`;
}

function orderRowHtml(o) {
  const flags = orderFlags(o);
  const due = balanceDue(o);
  const showDueUnderTotal = due > 0 && o.status !== 'draft' && o.status !== 'cancelled';
  return `<tbody>
    <tr>
      <td rowspan="2"><span class="order-no"><a href="#/orders/${o.id}">${o.number}</a></span><br><span class="order-date">${fdate(o.createdAt)}</span></td>
      <td><span class="cust-name">${esc(o.snap.business || o.snap.name || o.snap.email || 'Customer')}</span></td>
      <td rowspan="2" class="items-count">${samplesTotal(o)} sample${samplesTotal(o) === 1 ? '' : 's'}</td>
      <td>${statusControlHtml(o, `data-status-for="${o.id}"`)}</td>
      <td rowspan="2" style="text-align:right"><span class="money">${money(orderTotal(o))}</span>${showDueUnderTotal ? `<span class="money-due">${money(due)} due</span>` : ''}</td>
      <td rowspan="2" style="text-align:right"><span class="row-menu"><button class="icon-btn" aria-label="Order actions" data-order-menu="${o.id}">${I.dots}</button></span></td>
    </tr>
    <tr><td colspan="2" class="cell-sub"><span class="subline"><span class="email">${esc(o.snap.email) || 'Email to be confirmed'}</span>${flags.map(f => `<span class="pill ${f.cls}">${f.text}</span>`).join('')}</span></td></tr>
  </tbody>`;
}

function orderCardHtml(o) {
  const flags = orderFlags(o);
  const due = balanceDue(o);
  return `<li class="card stack-card">
    <div class="head">
      <span class="order-no"><a href="#/orders/${o.id}">${o.number}</a></span>
      ${statusControlHtml(o, `data-status-for="${o.id}" style="flex:1;max-width:15rem"`)}
      <span class="row-menu"><button class="icon-btn" aria-label="Order actions" data-order-menu="${o.id}">${I.dots}</button></span>
    </div>
    <dl>
      <dt>Customer</dt><dd>${esc(o.snap.business || o.snap.name || o.snap.email || 'Customer')}</dd>
      <dt>Date</dt><dd class="mono" style="font-size:.78rem">${fdate(o.createdAt)}</dd>
      <dt>Samples</dt><dd>${samplesTotal(o)}</dd>
      <dt>Total</dt><dd><span class="money">${money(orderTotal(o))}</span>${due > 0 && o.status !== 'draft' && o.status !== 'cancelled' ? ` <span class="money-due" style="display:inline">${money(due)} due</span>` : ''}</dd>
    </dl>
    ${flags.length ? `<div class="subline" style="margin-top:8px">${flags.map(f => `<span class="pill ${f.cls}">${f.text}</span>`).join('')}</div>` : ''}
  </li>`;
}

function setOrderStatus(id, status, rerender) {
  const o = order(id);
  if (!o) return;
  if (o.status === 'cancelled' && status !== 'cancelled' && !confirm('This order is cancelled. Reopen it?')) { rerender(); return; }
  const fromLabel = SMETA[o.status].label;
  o.status = status;
  if (status === 'samples_received' && !o.samplesAt) o.samplesAt = Date.now();
  if (status === 'report_ready') {
    if (o.reportNumber == null) o.reportNumber = S.nextReportNo++;
    if (!o.reportId) {
      o.reportId = o.number + '-R';
      notify(`Report ${o.reportId} issued for ${o.snap.business || o.snap.name || o.snap.email}.`, '#/orders/' + o.id);
    }
  }
  logEvent(o, `Status moved from ${fromLabel} to ${SMETA[status].label}`);
  save();
  toast(`${o.number} moved to ${SMETA[status].label}.`);
  rerender();
}

/* =====================================================================
   ORDERS — detail
   ===================================================================== */
function viewOrderDetail(view, id) {
  const o = order(id);
  if (!o) { view.innerHTML = `<div class="card empty"><b>Order not found</b><p><a href="#/orders/history">Back to Order history</a></p></div>`; return; }
  const c = cust(o.customerId);
  const total = orderTotal(o), paid = orderPaid(o), due = balanceDue(o);
  const flags = orderFlags(o);
  const cancelled = o.status === 'cancelled';

  const payTile = paid === 0 ? `No payments yet<span class="sub">${money(total)} total</span>`
    : due === 0 ? `Paid in full<span class="sub">${money(paid)} received</span>`
    : `${money(paid)} received<span class="sub">${money(due)} still due</span>`;
  const recv = receivedCount(o), missing = o.items.filter(it => it.lab && it.lab.state === 'missing').length;
  const sampleTile = recv === 0 ? `Not received yet<span class="sub">${o.items.length} line${o.items.length === 1 ? '' : 's'} expected${missing ? ` · ${missing} reported missing` : ''}</span>`
    : recv === o.items.length ? `All received${o.samplesAt ? ` ${fdate(o.samplesAt)}` : ''}<span class="sub">${o.items.length} of ${o.items.length} line${o.items.length === 1 ? '' : 's'}</span>`
    : `Received ${recv} of ${o.items.length}<span class="sub">${missing ? `${missing} reported missing` : 'Waiting on the rest'}</span>`;
  const reportTile = o.reportId ? `Report #${(o.reportNumber ?? 0).toLocaleString('en-US')}<span class="sub">${esc(o.reportId)} — the Verify page accepts this ID</span>` : `Not issued yet<span class="sub">Delivered when testing completes${balanceDue(o) > 0 ? ' and payment clears' : ''}</span>`;

  view.innerHTML = `
  <div class="page-head">
    <a class="icon-btn" href="#/orders/history" aria-label="Back to Order history">${I.back}</a>
    <div><span class="eyebrow">Order</span><h1 class="mono" style="letter-spacing:0">${o.number}</h1></div>
    <span class="order-date">${fdate(o.createdAt)}</span>
    ${flags.map(f => `<span class="pill ${f.cls}">${f.text}</span>`).join('')}
    <div class="spacer"></div>
    <button class="btn ghost sm" id="odMessage">Message customer</button>
    <span class="row-menu"><button class="icon-btn" aria-label="Order actions" id="odMenu">${I.dots}</button></span>
  </div>

  <dl class="glance">
    <div class="card tile"><dt>Payment</dt><dd>${payTile}${due > 0 && !cancelled ? '<a class="jump" href="#od-payments">Record payment</a>' : ''}</dd></div>
    <div class="card tile"><dt>Samples</dt><dd>${sampleTile}${recv < o.items.length && !cancelled && o.status !== 'draft' ? '<a class="jump" href="#od-samples">Receive samples</a>' : ''}</dd></div>
    <div class="card tile"><dt>Report</dt><dd>${reportTile}${o.reportId ? ` <a class="jump" href="verify.html?id=${encodeURIComponent(o.reportId)}" target="_blank" rel="noopener">Open in Verify</a>` : ''}</dd></div>
  </dl>

  <div class="detail-grid">
    <div style="display:flex;flex-direction:column;gap:16px;min-width:0">
      <section class="card card-pad" aria-label="Services">
        <div class="panel-title">Services</div>
        <div style="overflow-x:auto"><table class="items-table">
          <thead><tr><th>Service</th><th>Lot</th><th class="r">Samples</th><th class="r">Unit</th><th class="r">Amount</th></tr></thead>
          <tbody>
            ${o.items.map(it => `<tr><td>${esc(SVC[it.sku] ? SVC[it.sku].name : it.sku)} <span class="note" style="letter-spacing:.04em">${esc(SVC[it.sku] ? SVC[it.sku].tag : '')}</span></td><td class="mono" style="font-size:.78rem">${esc(it.lab && it.lab.lot) || '—'}</td><td class="r">${it.qty}</td><td class="r">${money(it.unit)}</td><td class="r">${money(it.unit * it.qty)}</td></tr>`).join('')}
            <tr><td colspan="4" style="text-align:right;color:var(--ink-2)">Subtotal</td><td class="r">${money(orderSubtotal(o))}</td></tr>
            ${o.discountPct ? `<tr><td colspan="4" style="text-align:right;color:var(--ink-2)">Discount (${o.discountPct}%)</td><td class="r">&minus;${money(orderSubtotal(o) - total)}</td></tr>` : ''}
            <tr><td colspan="4" style="text-align:right;font-weight:600">Total (USD)</td><td class="r" style="font-weight:700">${money(total)}</td></tr>
          </tbody>
        </table></div>
      </section>

      ${o.status !== 'draft' && !cancelled ? `<section class="card card-pad" id="od-samples" aria-label="Samples">
        <div class="panel-title">Samples <a class="btn ghost sm" href="#/lab">Open Lab queues</a></div>
        <ul class="sample-list">
          ${o.items.map((it, idx) => {
            const lab = it.lab, sm = LAB_STATES[lab.state];
            const fact = lab.state === 'received' ? `Received ${fdate(lab.receivedAt)} by ${esc(lab.receivedBy)}`
              : lab.state === 'testing' ? `Started ${fdate(lab.startedAt)} · due ${fdate(lab.dueAt)}${lab.dueAt < Date.now() ? ' · past due' : ''}`
              : lab.state === 'complete' ? `Completed ${fdate(lab.completedAt)}${lab.coa ? ` · certificate ${esc(lab.coa.reportId || '')}` : ' · no certificate'}`
              : lab.state === 'missing' ? esc(lab.missingNote) || 'Reported missing' : 'Not received yet';
            const actions = lab.state === 'waiting' || lab.state === 'missing' ? `<button class="btn sm" data-lab-recv="${idx}">Mark received</button>${lab.state === 'waiting' ? ` <button class="btn ghost sm" data-lab-miss="${idx}">Missing…</button>` : ''}`
              : lab.state === 'received' ? `<button class="btn sm" data-lab-start="${idx}">Start testing</button>`
              : lab.state === 'testing' ? `<a class="btn sm" href="${coaEntryUrl(o, idx)}">Enter results</a> <button class="btn ghost sm" data-lab-done="${idx}">Mark complete</button>`
              : lab.state === 'complete' && lab.coa ? `<button class="btn ghost sm" data-lab-cert="${idx}">View certificate</button>` : '';
            return `<li><div class="s-main"><b>${esc(svcName(it))}</b> <span class="pill ${sm.cls}">${sm.label}</span><span class="s-fact">${fact}</span></div>
              <input type="text" class="lot-input" value="${esc(lab.lot)}" placeholder="Lot" aria-label="Lot number for ${esc(svcName(it))}" data-lab-lot="${idx}">
              <span class="s-actions">${actions}</span></li>`;
          }).join('')}
        </ul>
        ${allComplete(o) && o.status !== 'report_ready' ? `<div style="display:flex;align-items:center;gap:10px;margin-top:12px;flex-wrap:wrap">
          <button class="btn" id="odDeliver" ${due > 0 ? 'disabled' : ''}>Deliver report</button>
          ${due > 0 ? `<span class="pill flag-due">Payment hold — ${money(due)} due</span>` : ''}
        </div>` : ''}
      </section>` : ''}

      <section class="card card-pad" aria-label="Customer">
        <div class="panel-title">Customer <button class="btn ghost sm" id="odEditCust" ${cancelled ? 'disabled' : ''}>Edit customer details</button></div>
        <dl class="kv">
          <dt>Name</dt><dd>${esc(o.snap.name) || 'Name to be confirmed'}</dd>
          <dt>Business</dt><dd>${esc(o.snap.business) || 'Business name to be confirmed'}</dd>
          <dt>Email</dt><dd>${o.snap.email ? `<a href="mailto:${esc(o.snap.email)}">${esc(o.snap.email)}</a>` : 'Email to be confirmed'}</dd>
          ${c ? `<dt>Profile</dt><dd><a href="#/customers?c=${c.id}">View in Customers</a>${c.signedIn === false ? ' <span class="badge-notsigned">Not signed in yet</span>' : ''}</dd>` : ''}
        </dl>
      </section>

      <section class="card card-pad" aria-label="Order notes">
        <div class="panel-title">Order notes <span class="badge-admin">Admin only</span></div>
        <form id="odNoteForm" style="display:flex;gap:8px;align-items:flex-start">
          <textarea id="odNote" rows="2" placeholder="Add a note" style="flex:1" maxlength="4000"></textarea>
          <button class="btn sm" type="submit">Add note</button>
        </form>
        ${o.notes.length ? `<ul class="note-list">${[...o.notes].reverse().map(nt => `<li><p class="meta">${esc(nt.by)} · ${fdate(nt.at)} ${ftime(nt.at)}</p>${esc(nt.text)}</li>`).join('')}</ul>`
          : '<p style="font-size:.84rem;color:var(--ink-3);margin-top:10px">No notes yet.</p>'}
      </section>
    </div>

    <aside style="display:flex;flex-direction:column;gap:16px;min-width:0">
      <section class="card card-pad" aria-label="Balance">
        <div class="balance-line"><span style="font-size:.9rem;color:var(--ink-2)">Balance due</span><span class="val">${money(due)}</span></div>
        <p class="note" style="letter-spacing:.03em;margin-top:4px">Payments received: ${money(paid)}</p>
      </section>

      <section class="card card-pad" id="od-status" aria-label="Status">
        <div class="panel-title">Status</div>
        ${cancelled ? `<p class="pill flag-bad">Cancelled</p><p style="font-size:.82rem;color:var(--ink-2);margin-top:8px">Cancelled orders are not editable. Reopen it from the status control on Order history.</p>`
        : statusControlHtml(o, `data-status-for="${o.id}" style="width:100%"`)}
      </section>

      <section class="card card-pad" id="od-payments" aria-label="Payments">
        <div class="panel-title">Payments received ${!cancelled && due > 0 ? `<button class="btn sm" id="odPay">Record payment</button>` : ''}</div>
        ${o.payments.length ? `<ul class="pay-list">${[...o.payments].reverse().map(p => `<li><span>${esc(p.method)} · ${fdate(p.at)}</span><span class="amt">${money(p.amount)}</span></li>`).join('')}</ul>`
          : '<p style="font-size:.84rem;color:var(--ink-3)">No payments recorded.</p>'}
      </section>

      ${(o.history || []).length ? `<section class="card card-pad" aria-label="History">
        <div class="panel-title">History</div>
        <ul class="note-list" style="margin-top:0">${[...o.history].reverse().slice(0, 12).map(h => `<li style="border-top:0;padding-top:0"><p class="meta">${esc(h.by)} · ${fdate(h.at)} ${ftime(h.at)}</p><span style="font-size:.82rem">${esc(h.text)}</span></li>`).join('')}</ul>
      </section>` : ''}
    </aside>
  </div>`;

  $('#odMessage', view).addEventListener('click', () => { ensureThread(o.customerId); go('#/messages?c=' + o.customerId); });
  $('#odMenu', view).addEventListener('click', e => {
    e.stopPropagation();
    popMenu(e.currentTarget, `<button data-act="archive">${o.archived ? 'Unarchive' : 'Archive'}</button>${!cancelled ? '<button class="danger" data-act="cancel">Cancel order</button>' : ''}`, act => {
      if (act === 'archive') { o.archived = !o.archived; save(); toast(`Order ${o.number} ${o.archived ? 'archived' : 'restored'}.`); viewOrderDetail(view, id); }
      if (act === 'cancel' && confirm(`Cancel ${o.number}? Recorded payments are kept.`)) { o.status = 'cancelled'; save(); toast(`${o.number} cancelled.`); viewOrderDetail(view, id); }
    });
  });
  const st = $('[data-status-for]', view);
  if (st) st.addEventListener('change', () => setOrderStatus(id, st.value, () => viewOrderDetail(view, id)));
  $('#odNoteForm', view).addEventListener('submit', e => {
    e.preventDefault();
    const t = $('#odNote', view).value.trim();
    if (!t) return;
    o.notes.push({ by: S.settings.displayName || 'Admin', at: Date.now(), text: t });
    save(); viewOrderDetail(view, id);
  });
  const payBtn = $('#odPay', view);
  if (payBtn) payBtn.addEventListener('click', () => recordPaymentDialog(o, () => viewOrderDetail(view, id)));
  $('#odEditCust', view).addEventListener('click', () => editOrderCustomerDialog(o, () => viewOrderDetail(view, id)));

  const relab = () => { save(); renderShell(parseHash().path); viewOrderDetail(view, id); };
  $$('[data-lab-lot]', view).forEach(inp => inp.addEventListener('change', () => { o.items[Number(inp.dataset.labLot)].lab.lot = inp.value.trim(); save(); }));
  $$('[data-lab-recv]', view).forEach(b => b.addEventListener('click', () => { markReceived(o, Number(b.dataset.labRecv)); relab(); }));
  $$('[data-lab-start]', view).forEach(b => b.addEventListener('click', () => { startTesting(o, Number(b.dataset.labStart)); relab(); }));
  $$('[data-lab-done]', view).forEach(b => b.addEventListener('click', () => { completeTesting(o, Number(b.dataset.labDone)); relab(); }));
  $$('[data-lab-cert]', view).forEach(b => b.addEventListener('click', () => {
    const it = o.items[Number(b.dataset.labCert)];
    if (it && it.lab && it.lab.coa) openCertificate(it.lab.coa);
  }));
  $$('[data-lab-miss]', view).forEach(b => b.addEventListener('click', () => {
    const idx = Number(b.dataset.labMiss);
    dialog(`
      <h2>Report sample missing</h2>
      <p class="dlg-sub">${o.number} · ${esc(svcName(o.items[idx]))}. Distinct from "not received yet" — cleared if the sample shows up.</p>
      <form>
        <label class="field"><span>Note</span><input name="note" type="text" maxlength="300" autocomplete="off"></label>
        <div class="dlg-actions"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn" type="submit">Mark missing</button></div>
      </form>`, { onsubmit(form, close) { markMissing(o, idx, form.note.value.trim()); close(); relab(); } });
  }));
  const deliver = $('#odDeliver', view);
  if (deliver) deliver.addEventListener('click', () => { if (deliverReport(o)) toast(`Report delivered for ${o.number}.`); relab(); });
}

function recordPaymentDialog(o, done) {
  const due = balanceDue(o);
  dialog(`
    <h2>Record payment</h2>
    <p class="dlg-sub">${o.number} · ${money(due)} due</p>
    <form>
      <div class="field-row">
        <label class="field"><span>Amount (USD) <span class="req">*</span></span><input name="amount" type="number" min="0.01" step="0.01" value="${(due / 100).toFixed(2)}" required></label>
        <label class="field"><span>Method</span><select name="method"><option>Wire</option><option>Zelle</option><option>Crypto</option><option>Other</option></select></label>
      </div>
      <div class="dlg-actions"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn" type="submit">Save</button></div>
    </form>`, {
    onsubmit(form, close) {
      const amount = Math.round(Number(form.amount.value) * 100);
      if (!amount || amount <= 0) { toast('Could not record the payment — enter an amount.', true); return; }
      o.payments.push({ id: uid(), amount, method: form.method.value, at: Date.now(), by: S.settings.displayName || 'Admin' });
      if (balanceDue(o) === 0 && o.status === 'awaiting_payment') o.status = 'paid_awaiting_samples';
      notify(`Payment of ${money(amount)} recorded on ${o.number}.`, '#/orders/' + o.id);
      save(); toast(`Payment of ${money(amount)} recorded.${balanceDue(o) === 0 ? ' Paid in full.' : ''}`);
      close(); done();
    },
  });
}

/* Edit the order's customer details. Until the customer signs in, the admin maintains the profile identity:
   a correction here also updates the unclaimed profile. Signed-in customers keep their own profile; only the order changes. */
function editOrderCustomerDialog(o, done) {
  const c = cust(o.customerId);
  const claimed = c && c.signedIn !== false;
  dialog(`
    <h2>Edit customer details</h2>
    <p class="dlg-sub">${claimed ? 'This customer manages their own profile — only this order’s details change.' : 'This profile is not claimed yet, so these details also update the customer profile.'}</p>
    <form>
      <label class="field"><span>Full name</span><input name="name" type="text" value="${esc(o.snap.name)}" autocomplete="off"></label>
      <label class="field"><span>Business name</span><input name="business" type="text" value="${esc(o.snap.business)}" autocomplete="off"></label>
      <label class="field"><span>Email</span><input name="email" type="email" value="${esc(o.snap.email)}" autocomplete="off"></label>
      <div class="dlg-actions"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn" type="submit">Save</button></div>
    </form>`, {
    onsubmit(form, close) {
      const email = form.email.value.trim().toLowerCase();
      if (email) {
        const clash = S.customers.find(x => x.id !== o.customerId && x.email && x.email.toLowerCase() === email);
        if (clash) { toast(`Could not save — ${custLineText(clash)} already uses that email.`, true); return; }
      }
      o.snap = { name: form.name.value.trim(), business: form.business.value.trim(), email };
      if (c && !claimed) { c.name = o.snap.name; c.business = o.snap.business; c.email = o.snap.email; }
      save(); toast('Customer details saved.');
      close(); done();
    },
  });
}

/* =====================================================================
   LAB QUEUES — one pipeline. Every queue page opens with the same strip, so
   staff always see where a sample is, what comes before and after, and how
   much is sitting at each stage. Every row action is also a bulk action.
   ===================================================================== */
const LAB_STAGES = [
  { id: 'packages', label: 'Packages' },
  { id: 'testing', label: 'Testing' },
  { id: 'running', label: 'In testing' },
  { id: 'delivery', label: 'Delivery' },
];
const labSel = new Set();
let labStage = 'packages';

function labRows(stage) {
  const live = S.orders.filter(inLab).sort((a, b) => (a.priority === 'rush' ? 0 : 1) - (b.priority === 'rush' ? 0 : 1) || a.createdAt - b.createdAt);
  if (stage === 'delivery') return live.filter(o => allComplete(o) && o.status !== 'report_ready').map(o => ({ key: o.id, o }));
  const states = stage === 'packages' ? ['waiting', 'missing'] : stage === 'testing' ? ['received'] : ['testing'];
  const rows = [];
  for (const o of live) o.items.forEach((it, idx) => { if (it.lab && states.includes(it.lab.state)) rows.push({ key: o.id + ':' + idx, o, it, idx }); });
  return rows;
}

function viewLab(view, params) {
  const stage = LAB_STAGES.some(s => s.id === params.get('stage')) ? params.get('stage') : labStage;
  if (stage !== labStage) { labStage = stage; labSel.clear(); }
  labStage = stage;
  const rows = labRows(stage);
  const counts = Object.fromEntries(LAB_STAGES.map(s => [s.id, labRows(s.id).length]));
  for (const k of [...labSel]) if (!rows.some(r => r.key === k)) labSel.delete(k);

  const rush = rows.filter(r => r.o.priority === 'rush').length;
  const overdue = stage === 'running' ? rows.filter(r => r.it.lab.dueAt < Date.now()).length : 0;
  const held = stage === 'delivery' ? rows.filter(r => balanceDue(r.o) > 0).length : 0;
  const missing = stage === 'packages' ? rows.filter(r => r.it.lab.state === 'missing').length : 0;
  const facts = [
    rush ? `<span class="fact warn">${rush} rush</span>` : '',
    overdue ? `<span class="fact danger">${overdue} past due</span>` : '',
    missing ? `<span class="fact danger">${missing} missing</span>` : '',
    held ? `<span class="fact warn">${held} on payment hold</span>` : '',
  ].filter(Boolean).join('');

  const noun = stage === 'delivery' ? ['report', 'reports'] : stage === 'running' ? ['test', 'tests'] : ['sample', 'samples'];
  const headline = stage === 'packages' ? 'waiting to arrive' : stage === 'testing' ? 'ready to start' : stage === 'running' ? 'in testing' : 'ready to deliver';
  const bulkLabel = stage === 'packages' ? 'Mark received' : stage === 'testing' ? 'Start testing' : stage === 'running' ? 'Mark complete' : 'Deliver reports';

  view.innerHTML = `
  <div class="page-head">
    <div><span class="eyebrow">Lab</span><h1>Lab queues</h1></div>
    <div class="actions"><a class="btn ghost sm" href="/lab" target="_blank" rel="noopener">Lab console · enter results ↗</a> <a class="btn ghost sm" href="/admin-certs" target="_blank" rel="noopener">Certificates · issue &amp; download ↗</a></div>
  </div>
  <nav class="pipeline" aria-label="Lab pipeline">
    <ol>
      ${LAB_STAGES.map((s, i) => `${i ? `<li class="sep" aria-hidden="true">${I.chevR}</li>` : ''}
        <li><a href="#/lab?stage=${s.id}" ${s.id === stage ? 'aria-current="page"' : ''} data-stage="${s.id}">${s.label} <span class="cnt">${counts[s.id]}</span></a></li>`).join('')}
    </ol>
  </nav>
  <div class="queue-headline"><b>${rows.length}</b> ${rows.length === 1 ? noun[0] : noun[1]} ${headline}${facts ? `<span class="facts">${facts}</span>` : ''}</div>

  ${rows.length ? `<div class="card" style="overflow-x:auto">
    <table class="queue-table">
      <thead><tr>
        <th style="width:34px"><input type="checkbox" id="qAll" aria-label="Select all" ${labSel.size === rows.length ? 'checked' : ''}></th>
        <th>Order</th><th>Customer</th>
        ${stage === 'delivery' ? '<th>Services</th><th style="text-align:right">Balance</th>' : `<th>Service</th><th>Lot</th><th>Priority</th>${stage === 'packages' ? '<th>Waiting</th>' : stage === 'testing' ? '<th>Received</th>' : '<th>Started</th><th>Due</th>'}`}
        <th></th>
      </tr></thead>
      <tbody>${rows.map(r => labRowHtml(stage, r)).join('')}</tbody>
    </table>
  </div>` : `<div class="card empty"><b>Nothing here</b><p>${stage === 'packages' ? 'Every expected sample has arrived.' : stage === 'testing' ? 'No received samples are waiting to start.' : stage === 'running' ? 'Nothing is on the instruments.' : 'No completed orders are waiting to deliver.'}</p></div>`}

  ${labSel.size ? `<div class="sel-bar" role="toolbar" aria-label="Selection">
    <span class="sum">${labSel.size} selected</span>
    <button class="btn sm" id="qBulk" style="background:#fff;color:#0f172a">${bulkLabel}</button>
    <button class="sel-clear" id="qClear">Clear</button>
  </div>` : ''}`;

  $$('.pipeline a', view).forEach(a => a.addEventListener('click', e => { e.preventDefault(); go('#/lab?stage=' + a.dataset.stage, true); }));
  const rerender = () => { save(); renderShell(parseHash().path); viewLab(view, new URLSearchParams([['stage', stage]])); };

  const qAll = $('#qAll', view);
  if (qAll) qAll.addEventListener('change', () => { labSel.clear(); if (qAll.checked) rows.forEach(r => labSel.add(r.key)); viewLab(view, new URLSearchParams([['stage', stage]])); });
  $$('[data-sel]', view).forEach(cb => cb.addEventListener('change', () => { cb.checked ? labSel.add(cb.dataset.sel) : labSel.delete(cb.dataset.sel); viewLab(view, new URLSearchParams([['stage', stage]])); }));
  $$('[data-lot]', view).forEach(inp => inp.addEventListener('change', () => {
    const [oid, idx] = inp.dataset.lot.split(':');
    const o = order(oid); if (!o) return;
    o.items[Number(idx)].lab.lot = inp.value.trim(); save();
  }));

  const act = (r) => {
    if (stage === 'packages') markReceived(r.o, r.idx);
    else if (stage === 'testing') startTesting(r.o, r.idx);
    else if (stage === 'running') completeTesting(r.o, r.idx);
    else return deliverReport(r.o);
    return true;
  };
  $$('[data-act-row]', view).forEach(b => b.addEventListener('click', () => {
    const r = rows.find(x => x.key === b.dataset.actRow); if (!r) return;
    if (act(r)) toast(stage === 'delivery' ? `Report delivered for ${r.o.number}.` : `${bulkLabel} — ${r.o.number}.`);
    rerender();
  }));
  $$('[data-missing]', view).forEach(b => b.addEventListener('click', () => {
    const r = rows.find(x => x.key === b.dataset.missing); if (!r) return;
    dialog(`
      <h2>Report sample missing</h2>
      <p class="dlg-sub">${r.o.number} · ${esc(svcName(r.it))}. Distinct from "not received yet" — cleared if the sample shows up.</p>
      <form>
        <label class="field"><span>Note</span><input name="note" type="text" maxlength="300" autocomplete="off" placeholder="What the customer said, carrier status…"></label>
        <div class="dlg-actions"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn" type="submit">Mark missing</button></div>
      </form>`, {
      onsubmit(form, close) { markMissing(r.o, r.idx, form.note.value.trim()); close(); toast('Marked missing.'); rerender(); },
    });
  }));
  const bulk = $('#qBulk', view);
  if (bulk) bulk.addEventListener('click', () => {
    let done = 0, heldN = 0;
    rows.filter(r => labSel.has(r.key)).forEach(r => {
      if (stage === 'delivery' && balanceDue(r.o) > 0) { heldN++; return; }
      if (act(r)) done++;
    });
    labSel.clear();
    if (done) toast(`${bulkLabel} — ${done} ${done === 1 ? noun[0] : noun[1]}.`);
    if (heldN) toast(`Could not deliver ${heldN} ${heldN === 1 ? 'report' : 'reports'} — payment hold.`, true);
    rerender();
  });
  const clear = $('#qClear', view);
  if (clear) clear.addEventListener('click', () => { labSel.clear(); viewLab(view, new URLSearchParams([['stage', stage]])); });
}

function labRowHtml(stage, r) {
  const { o, it, idx, key } = r;
  const custCell = `<td><span class="cust-name" style="font-weight:500">${esc(o.snap.business || o.snap.name || o.snap.email || 'Customer')}</span></td>`;
  const orderCell = `<td><span class="order-no"><a href="#/orders/${o.id}">${o.number}</a></span></td>`;
  const check = `<td><input type="checkbox" data-sel="${key}" aria-label="Select ${o.number}" ${labSel.has(key) ? 'checked' : ''}></td>`;
  const prio = `<td>${o.priority === 'rush' ? '<span class="pill flag-due">Rush</span>' : '<span class="pill flag-info">Standard</span>'}</td>`;
  if (stage === 'delivery') {
    const due = balanceDue(o);
    const summary = o.items.map(x => svcName(x)).join(', ');
    return `<tr>${check}${orderCell}${custCell}
      <td style="max-width:320px;overflow-wrap:anywhere">${esc(summary)}</td>
      <td style="text-align:right">${due > 0 ? `<span class="money-due" style="display:inline">${money(due)} due</span> <span class="pill flag-due">Payment hold</span>` : '<span class="pill flag-ok">Paid in full</span>'}</td>
      <td style="text-align:right;white-space:nowrap"><a class="btn ghost sm" href="/admin-certs" target="_blank" rel="noopener" title="Issue and download the certificate">Issue COA ↗</a> <button class="btn sm" data-act-row="${key}" ${due > 0 ? 'disabled title="Payment hold — the balance must clear before delivery"' : ''}>Deliver report</button></td>
    </tr>`;
  }
  const lab = it.lab;
  const lotCell = `<td><input type="text" class="lot-input" value="${esc(lab.lot)}" placeholder="Lot" aria-label="Lot number for ${esc(svcName(it))}" data-lot="${o.id}:${idx}"></td>`;
  const svcCell = `<td>${esc(svcName(it))} <span class="note" style="letter-spacing:.04em">×${it.qty}</span>${lab.state === 'missing' ? ` <span class="pill flag-bad" title="${esc(lab.missingNote)}">Missing</span>` : ''}</td>`;
  if (stage === 'packages') {
    return `<tr>${check}${orderCell}${custCell}${svcCell}${lotCell}${prio}
      <td class="mono" style="font-size:.78rem;white-space:nowrap">${daysAgo(o.createdAt)}d</td>
      <td style="text-align:right;white-space:nowrap"><button class="btn ghost sm" data-missing="${key}" ${lab.state === 'missing' ? 'disabled' : ''}>Missing…</button> <button class="btn sm" data-act-row="${key}">Mark received</button></td>
    </tr>`;
  }
  if (stage === 'testing') {
    return `<tr>${check}${orderCell}${custCell}${svcCell}${lotCell}${prio}
      <td class="mono" style="font-size:.78rem;white-space:nowrap">${fdate(lab.receivedAt)}</td>
      <td style="text-align:right"><button class="btn sm" data-act-row="${key}">Start testing</button></td>
    </tr>`;
  }
  const over = lab.dueAt < Date.now();
  return `<tr>${check}${orderCell}${custCell}${svcCell}${lotCell}${prio}
    <td class="mono" style="font-size:.78rem;white-space:nowrap">${fdate(lab.startedAt)}</td>
    <td class="mono" style="font-size:.78rem;white-space:nowrap;${over ? 'color:var(--fail);font-weight:600' : ''}">${fdate(lab.dueAt)}${over ? ' · past due' : ''}</td>
    <td style="text-align:right;white-space:nowrap"><a class="btn sm" href="${coaEntryUrl(o, idx)}">Enter results</a> <button class="btn ghost sm" data-act-row="${key}" title="Complete without a certificate (non-chromatography services)">Mark complete</button></td>
  </tr>`;
}

/* ---- certificates: hand-off to and back from the lab console (lab.html) ---- */
function coaEntryUrl(o, idx) {
  const it = o.items[idx];
  return 'lab.html?' + new URLSearchParams({
    order: o.id, item: String(idx), onum: o.number,
    svc: svcName(it), lot: it.lab.lot || '', report: `${o.number}-S${idx + 1}`,
  });
}
function consumeCoaInbox() {
  let box = null;
  try { box = JSON.parse(localStorage.getItem('vtl-coa-inbox') || 'null'); localStorage.removeItem('vtl-coa-inbox'); } catch (e) { return; }
  if (!box || !box.record) return;
  const o = order(box.order); if (!o) return;
  const idx = Number(box.item), it = o.items[idx]; if (!it || !it.lab) return;
  it.lab.coa = box.record;
  logEvent(o, `Certificate attached — ${svcName(it)} (${box.record.reportId || 'no report id'}, source SHA-256 ${(box.record.source && box.record.source.sha256 || '').slice(0, 12)}…)`);
  if (it.lab.state === 'testing') completeTesting(o, idx);
  save();
  toast(`Certificate ${box.record.reportId || ''} attached to ${o.number}.`);
}
function openCertificate(rec) {
  try { localStorage.setItem('vtl-coa-view', JSON.stringify(rec)); } catch (e) { toast('Could not open — browser storage unavailable.', true); return; }
  window.open('lab.html?view=1', '_blank');
}

/* =====================================================================
   MESSAGES
   ===================================================================== */
const msgState = { q: '', show: 'all', replyTo: null, draftBody: {}, openId: null };

function ensureThread(custId) {
  if (!S.threads[custId]) S.threads[custId] = { nextSeq: 1, staffReadSeq: 0, messages: [] };
  return S.threads[custId];
}
function lastMessage(t) { return t.messages[t.messages.length - 1] || null; }

function viewMessages(view, params) {
  const sel = params.get('c');
  if (sel && cust(sel)) { msgState.openId = sel; ensureThread(sel); }
  const open = msgState.openId && cust(msgState.openId) ? msgState.openId : null;

  // Opening a conversation reads it (one shared staff marker), before the list renders its badges.
  if (open) {
    const t = ensureThread(open);
    const maxSeq = t.messages.reduce((a, m) => Math.max(a, m.seq), 0);
    if ((t.staffReadSeq || 0) < maxSeq) { t.staffReadSeq = maxSeq; save(); }
  }

  const rows = S.customers
    .map(c => ({ c, t: S.threads[c.id] }))
    .filter(x => x.t && (x.t.messages.length || x.c.id === open))
    .filter(x => {
      const q = msgState.q.trim().toLowerCase();
      if (q && !custLineText(x.c).toLowerCase().includes(q)) return false;
      if (msgState.show === 'unread') return threadUnread(x.t) > 0;
      if (msgState.show !== 'all') return x.c.stage === msgState.show;
      return true;
    })
    .sort((a, b) => (lastMessage(b.t)?.at || 0) - (lastMessage(a.t)?.at || 0));

  const teamUnread = Object.values(S.threads).reduce((a, t) => a + threadUnread(t), 0);
  const phoneOpen = open && window.matchMedia('(max-width: 1023px)').matches;

  view.innerHTML = `
  <div class="page-head">
    <div><span class="eyebrow">Sales</span><h1>Messages</h1></div>
    <span class="mono" style="font-size:.74rem;color:var(--ink-3)">${teamUnread} unread</span>
    <div class="spacer"></div>
  </div>
  <div class="msg-grid">
    <div ${phoneOpen ? 'hidden' : ''}>
      <div class="toolbar" style="margin-top:0">
        <div class="search-wrap">${I.search}<input type="search" id="mq" placeholder="Search customers" aria-label="Search customers" value="${esc(msgState.q)}"></div>
        <span class="chooser"><label for="mshow">Show:</label>
          <select id="mshow">
            <option value="all"${msgState.show === 'all' ? ' selected' : ''}>All customers</option>
            <option value="unread"${msgState.show === 'unread' ? ' selected' : ''}>Unread messages</option>
            ${CRM_STAGES.map(s => `<option value="${s.v}"${msgState.show === s.v ? ' selected' : ''}>${s.label}</option>`).join('')}
          </select></span>
      </div>
      ${rows.length ? `<ul class="conv-list">${rows.map(({ c, t }) => {
        const last = lastMessage(t);
        const un = threadUnread(t);
        return `<li><button class="conv-row" data-open="${c.id}" ${c.id === open ? 'aria-current="true"' : ''}>
          <span class="who"><span class="nm">${esc(custHeading(c))}</span><span class="prev">${last ? esc((last.from === 'staff' ? 'You: ' : '') + last.body) : 'No messages yet'}</span></span>
          <span class="end">${last ? `<time>${rel(last.at)}</time>` : ''}${un ? `<span class="unread-dot">${un}</span>` : ''}</span>
        </button></li>`;
      }).join('')}</ul>` : `<div class="card empty"><b>No customers match</b><p>${msgState.q ? 'Change the search.' : 'Conversations appear once a customer writes in or you message them from an order.'}</p></div>`}
    </div>
    ${open ? msgDetailHtml(open, phoneOpen) : `<div class="card empty" style="align-self:stretch"><b>Select a customer</b><p>Choose a conversation from the list.</p></div>`}
  </div>`;

  const mq = $('#mq', view);
  if (mq) { let deb; mq.addEventListener('input', () => { msgState.q = mq.value; clearTimeout(deb); deb = setTimeout(() => { const pos = mq.selectionStart; viewMessages(view, new URLSearchParams()); const n = $('#mq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 220); }); }
  const mshow = $('#mshow', view);
  if (mshow) mshow.addEventListener('change', () => { msgState.show = mshow.value; viewMessages(view, new URLSearchParams()); });
  $$('[data-open]', view).forEach(b => b.addEventListener('click', () => {
    msgState.replyTo = null;
    go('#/messages?c=' + b.dataset.open, true);
  }));
  if (open) bindMsgDetail(view, open);
}

function msgDetailHtml(custId, phoneOpen) {
  const c = cust(custId);
  const t = ensureThread(custId);
  const orders = custOrders(custId);
  const paid = orders.reduce((a, o) => a + orderPaid(o), 0);
  const due = orders.reduce((a, o) => a + (o.status === 'cancelled' ? 0 : balanceDue(o)), 0);
  const placed = orders.filter(o => o.status !== 'draft' && o.status !== 'cancelled').length;
  const customerWrote = t.messages.some(m => m.from === 'customer');
  const hasUnread = threadUnread(t) > 0;

  let lastDay = '', lastSender = '';
  const bubbles = t.messages.map(m => {
    let h = '';
    if (dayKey(m.at) !== lastDay) { lastDay = dayKey(m.at); h += `<div class="day-sep">${dayLabel(m.at)}</div>`; lastSender = ''; }
    const me = m.from === 'staff';
    const senderKey = m.from + ':' + m.senderName;
    const grouped = senderKey === lastSender;
    lastSender = senderKey;
    const label = me
      ? (m.senderName === (S.settings.displayName || 'Admin') ? 'You' : esc(m.senderName))
      : esc(m.senderName || custHeading(c));
    if (!grouped) h += `<div class="sender" style="${me ? 'align-self:flex-end' : ''}">${label}</div>`;
    const orig = m.replyToId ? t.messages.find(x => x.seq === m.replyToId) : null;
    const quote = orig ? `<button type="button" class="quote" data-jump="${orig.seq}" aria-label="In reply to ${esc(orig.senderName)}: ${esc(orig.body.slice(0, 80))}. Show that message"><span class="qn">${orig.from === 'staff' ? (orig.senderName === (S.settings.displayName || 'Admin') ? 'You' : esc(orig.senderName)) : esc(orig.senderName)}</span><span class="qb">${esc(orig.body)}</span></button>` : '';
    h += `<div class="bubble-row ${me ? 'me' : 'them'}">
      <div class="bubble" data-seq="${m.seq}">${quote}${esc(m.body)}</div>
      <button type="button" class="reply-btn" data-reply="${m.seq}" aria-label="Reply to ${me ? 'your' : esc(m.senderName) + '’s'} message" title="Reply">${I.reply}</button>
    </div>
    <div class="bubble-time ${me ? 'me' : ''}">${ftime(m.at)}</div>`;
    return h;
  }).join('');

  const replyTo = msgState.replyTo ? t.messages.find(x => x.seq === msgState.replyTo) : null;

  return `
  <div style="display:flex;flex-direction:column;gap:14px;min-width:0">
    ${phoneOpen ? `<button class="btn ghost sm" id="mBack" style="align-self:flex-start">${I.back} Back</button>` : ''}
    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px">
      <div style="min-width:0"><span style="font-weight:600">Messages</span> <span class="visnote">Visible to customer</span></div>
      <span style="position:relative;margin-left:auto">
        <button class="btn soft sm" id="mTemplates" aria-expanded="false">Templates</button>
      </span>
    </div>
    <section class="card thread-card" aria-label="Conversation">
      <div class="thread-scroll" id="mScroll">
        ${t.messages.length ? bubbles : '<div class="empty"><b>No messages yet</b><p>Send the first message below.</p></div>'}
      </div>
      <form class="composer" id="mComposer">
        ${replyTo ? `<div class="reply-preview"><div class="body"><b>Replying to ${replyTo.from === 'staff' ? (replyTo.senderName === (S.settings.displayName || 'Admin') ? 'you' : esc(replyTo.senderName)) : esc(replyTo.senderName)}</b><p>${esc(replyTo.body)}</p></div><button type="button" class="icon-btn" id="mCancelReply" aria-label="Cancel reply" style="width:28px;height:28px;border:0">✕</button></div>` : ''}
        <div class="row">
          <textarea id="mBody" rows="1" placeholder="Message" aria-label="Message" maxlength="8000">${esc(msgState.draftBody[custId] || '')}</textarea>
          <button class="send" type="submit" aria-label="Send" disabled>${I.send}</button>
        </div>
      </form>
    </section>
  </div>

  <aside style="display:flex;flex-direction:column;gap:14px;min-width:0">
    <section class="card cust-head" aria-label="Customer">
      <h2>${esc(custHeading(c))}</h2>
      <div class="line">${custDetailLine(c)} ${c.signedIn === false ? '<span class="badge-notsigned">Not signed in yet</span>' : ''} <span class="pill stage stage-${c.stage}">${CRM_STAGES.find(s => s.v === c.stage)?.label || c.stage}</span></div>
      <div class="actions">
        <a class="btn ghost sm" href="#/customers?c=${c.id}">View in Customers</a>
        <a class="btn ghost sm" href="#/orders">Start an order</a>
        ${customerWrote && !hasUnread ? `<button class="btn ghost sm" id="mMarkUnread">Mark as unread</button>` : ''}
      </div>
      <dl class="metric-row">
        <div class="m"><dt>Orders</dt><dd>${placed}</dd></div>
        <div class="m"><dt>Total paid</dt><dd>${money(paid)}</dd></div>
        <div class="m"><dt>Balance due</dt><dd${due > 0 ? ' style="color:#8a5a0a"' : ''}>${money(due)}</dd></div>
      </dl>
    </section>
    <section class="card card-pad" aria-label="Stage and notes">
      <div class="panel-title">Stage and notes <span class="badge-admin">Admin only</span></div>
      <div class="stage-pills" role="group" aria-label="Stage">
        ${CRM_STAGES.map(s => `<button type="button" data-stage="${s.v}" aria-pressed="${c.stage === s.v}">${s.label}</button>`).join('')}
      </div>
      <textarea id="mNotes" rows="5" placeholder="Internal notes" aria-label="Notes" maxlength="10000">${esc(c.notes)}</textarea>
      <div style="display:flex;justify-content:flex-end;margin-top:8px"><button class="btn sm" id="mSaveNotes">Save</button></div>
    </section>
    <section class="card card-pad" aria-label="Orders">
      <div class="panel-title">Orders</div>
      ${orders.length ? `<ul class="mini-orders">${orders.slice(0, 8).map(o => `<li>
        <a href="#/orders/${o.id}" class="mono" style="font-weight:600">${o.number}</a>
        <span style="font-size:.76rem;color:var(--ink-3)">${SMETA[o.status].short}</span>
        <span class="tok">${money(orderTotal(o))}${balanceDue(o) > 0 && o.status !== 'cancelled' && o.status !== 'draft' ? ` · ${money(balanceDue(o))} due` : ''}</span>
      </li>`).join('')}</ul>` : '<p style="font-size:.84rem;color:var(--ink-3)">No orders yet.</p>'}
    </section>
  </aside>`;
}

function bindMsgDetail(view, custId) {
  const c = cust(custId);
  const t = ensureThread(custId);
  const scroll = $('#mScroll', view);
  if (scroll) scroll.scrollTop = scroll.scrollHeight;

  const back = $('#mBack', view);
  if (back) back.addEventListener('click', () => { msgState.openId = null; go('#/messages', true); });

  const body = $('#mBody', view), send = $('.composer .send', view), composer = $('#mComposer', view);
  const fit = () => { body.style.height = 'auto'; body.style.height = Math.min(160, body.scrollHeight) + 'px'; send.disabled = !body.value.trim(); };
  body.addEventListener('input', () => { msgState.draftBody[custId] = body.value; fit(); });
  fit();
  body.addEventListener('keydown', e => {
    // Enter sends on fine-pointer devices; Shift+Enter is a newline. Touch keyboards keep Enter as newline.
    if (e.key === 'Enter' && !e.shiftKey && window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
      e.preventDefault(); composer.requestSubmit();
    }
  });
  composer.addEventListener('submit', e => {
    e.preventDefault();
    const text = body.value.trim();
    if (!text) return;
    t.messages.push({ seq: t.nextSeq++, from: 'staff', senderName: S.settings.displayName || 'Admin', body: text, at: Date.now(), replyToId: msgState.replyTo || null });
    t.staffReadSeq = t.nextSeq - 1;
    msgState.replyTo = null;
    msgState.draftBody[custId] = '';
    save();
    viewMessages(view, new URLSearchParams([['c', custId]]));
  });

  $$('[data-reply]', view).forEach(b => b.addEventListener('click', () => {
    msgState.replyTo = Number(b.dataset.reply);
    viewMessages(view, new URLSearchParams([['c', custId]]));
    const nb = $('#mBody'); if (nb) nb.focus();
  }));
  const cancelReply = $('#mCancelReply', view);
  if (cancelReply) cancelReply.addEventListener('click', () => { msgState.replyTo = null; viewMessages(view, new URLSearchParams([['c', custId]])); const nb = $('#mBody'); if (nb) nb.focus(); });

  $$('[data-jump]', view).forEach(q => q.addEventListener('click', () => {
    const el = $(`.bubble[data-seq="${q.dataset.jump}"]`, view);
    if (!el) return;
    scroll.scrollTo({ top: el.offsetTop - scroll.clientHeight / 2 + el.offsetHeight / 2, behavior: 'smooth' });
    el.setAttribute('data-flash', '');
    setTimeout(() => el.removeAttribute('data-flash'), 1600);
  }));

  const markUnread = $('#mMarkUnread', view);
  if (markUnread) markUnread.addEventListener('click', () => {
    // Lower the staff marker to the last staff message before the customer's newest; never raise it.
    const lastCust = [...t.messages].reverse().find(m => m.from === 'customer');
    if (!lastCust) return;
    const before = t.messages.filter(m => m.from === 'staff' && m.seq < lastCust.seq);
    const target = before.length ? before[before.length - 1].seq : 0;
    if (target < (t.staffReadSeq || 0)) { t.staffReadSeq = target; save(); }
    toast('Marked as unread.');
    msgState.openId = null;
    go('#/messages', true);
  });

  const tmplBtn = $('#mTemplates', view);
  tmplBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (openMenu) { closeMenu(); return; }
    const pop = document.createElement('div');
    pop.className = 'tmpl-pop';
    pop.innerHTML = S.templates.map(tp => `<button type="button" data-tmpl="${tp.id}"><span class="tn">${esc(tp.name)}</span><span class="tb">${esc(tp.body)}</span></button>`).join('') || '<p style="padding:10px;font-size:.82rem;color:var(--ink-3)">No templates yet.</p>';
    tmplBtn.parentElement.append(pop);
    openMenu = pop;
    pop.addEventListener('click', ev => {
      const b = ev.target.closest('[data-tmpl]');
      if (!b) return;
      const tp = S.templates.find(x => x.id === b.dataset.tmpl);
      const nb = $('#mBody');
      nb.value = (nb.value ? nb.value.replace(/\s+$/, '') + '\n' : '') + tp.body;
      msgState.draftBody[custId] = nb.value;
      nb.dispatchEvent(new Event('input'));
      closeMenu(); nb.focus();
    });
    setTimeout(() => document.addEventListener('click', closeMenuOnOutside), 0);
  });

  $$('[data-stage]', view).forEach(b => b.addEventListener('click', () => {
    c.stage = b.dataset.stage; save();
    $$('[data-stage]', view).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    toast('Stage saved.');
  }));
  $('#mSaveNotes', view).addEventListener('click', () => { c.notes = $('#mNotes', view).value; save(); toast('Notes saved.'); });
}

/* =====================================================================
   CUSTOMERS
   ===================================================================== */
const custState = { q: '', sort: 'recent', expanded: new Set() };

function viewCustomers(view, params) {
  const focus = params.get('c');
  if (focus) custState.expanded.add(focus);
  const q = custState.q.trim().toLowerCase();
  let rows = S.customers
    .map(c => {
      const orders = custOrders(c.id);
      const placed = orders.filter(o => o.status !== 'draft' && o.status !== 'cancelled');
      return { c, orders, placed, paid: orders.reduce((a, o) => a + orderPaid(o), 0), last: placed[0] || null };
    })
    .filter(x => !q || custLineText(x.c).toLowerCase().includes(q));
  rows.sort((a, b) => custState.sort === 'paid' ? b.paid - a.paid
    : custState.sort === 'name' ? custHeading(a.c).localeCompare(custHeading(b.c))
    : (b.last?.createdAt || b.c.createdAt) - (a.last?.createdAt || a.c.createdAt));

  view.innerHTML = `
  <div class="page-head">
    <div><span class="eyebrow">Sales</span><h1>Customers</h1></div>
    <div class="spacer"></div>
    <button class="btn sm" id="cNew">${I.plus} New customer</button>
  </div>
  <div class="toolbar">
    <div class="search-wrap">${I.search}<input type="search" id="cq" placeholder="Search customers" aria-label="Search customers" value="${esc(custState.q)}"></div>
    <span class="chooser"><label for="csort">Sort:</label>
      <select id="csort">
        <option value="recent"${custState.sort === 'recent' ? ' selected' : ''}>Most recent order</option>
        <option value="paid"${custState.sort === 'paid' ? ' selected' : ''}>Most paid</option>
        <option value="name"${custState.sort === 'name' ? ' selected' : ''}>Name</option>
      </select></span>
  </div>
  ${rows.length ? `<div class="card" style="overflow:visible">
    <table class="cust-table responsive">
      <thead><tr><th style="width:42%">Customer</th><th class="r">Orders placed</th><th class="r">Total paid</th><th>Last order</th><th></th></tr></thead>
      <tbody>
        ${rows.map(x => custRowHtml(x)).join('')}
      </tbody>
    </table>
  </div>` : `<div class="card empty"><b>No customers match</b>${q ? '<p style="margin-top:8px"><button class="btn ghost sm" id="cClear">Clear search</button></p>' : '<p>Customers appear once created.</p>'}</div>`}`;

  const cq = $('#cq', view);
  let deb;
  cq.addEventListener('input', () => { custState.q = cq.value; clearTimeout(deb); deb = setTimeout(() => { const pos = cq.selectionStart; viewCustomers(view, new URLSearchParams()); const n = $('#cq'); n.focus(); n.setSelectionRange(pos, pos); }, 220); });
  $('#csort', view).addEventListener('change', e => { custState.sort = e.target.value; viewCustomers(view, new URLSearchParams()); });
  const cc = $('#cClear', view); if (cc) cc.addEventListener('click', () => { custState.q = ''; viewCustomers(view, new URLSearchParams()); });
  $('#cNew', view).addEventListener('click', () => newCustomerDialog(() => viewCustomers(view, new URLSearchParams())));
  $$('.expander', view).forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.exp;
    custState.expanded.has(id) ? custState.expanded.delete(id) : custState.expanded.add(id);
    viewCustomers(view, new URLSearchParams());
  }));
  $$('[data-edit-cust]', view).forEach(b => b.addEventListener('click', () => editCustomerDialog(b.dataset.editCust, () => viewCustomers(view, new URLSearchParams()))));
  if (focus) {
    const el = $(`[data-exp="${focus}"]`, view);
    if (el) el.scrollIntoView({ block: 'center' });
    go('#/customers', true);
  }
}

function custRowHtml({ c, orders, placed, paid, last }) {
  const openRow = custState.expanded.has(c.id);
  const services = [...new Set(placed.flatMap(o => o.items.map(it => SVC[it.sku] ? SVC[it.sku].name : it.sku)))];
  return `
  <tr>
    <td>
      <button class="expander" aria-expanded="${openRow}" data-exp="${c.id}">${I.chev}<span>${esc(custHeading(c))}</span></button>
      <div style="font-size:.78rem;color:var(--ink-3);padding-left:20px;overflow-wrap:anywhere">${custDetailLine(c)} ${c.signedIn === false ? '<span class="badge-notsigned">Not signed in yet</span>' : ''} <span class="pill stage stage-${c.stage}" style="font-size:.64rem">${CRM_STAGES.find(s => s.v === c.stage)?.label || ''}</span></div>
    </td>
    <td class="r">${placed.length}</td>
    <td class="r">${money(paid)}</td>
    <td>${last ? `<span class="mono" style="font-size:.78rem">${fdate(last.createdAt)}</span>` : '<span style="color:var(--ink-3)">—</span>'}</td>
    <td class="r" style="white-space:nowrap">
      <a class="btn ghost sm" href="#/messages?c=${c.id}">Open in Messages</a>
      <button class="btn ghost sm" data-edit-cust="${c.id}">Edit</button>
    </td>
  </tr>
  ${openRow ? `<tr class="hist-row"><td colspan="5"><div class="hist-inner">
    ${orders.length ? `<ul class="mini-orders">
      ${orders.map(o => `<li>
        <a href="#/orders/${o.id}" class="mono" style="font-weight:600">${o.number}</a>
        <span style="font-size:.76rem;color:var(--ink-3)">${fdate(o.createdAt)}</span>
        <span class="pill flag-info" style="font-size:.64rem">${SMETA[o.status].short}</span>
        <span class="tok">${money(orderTotal(o))}${balanceDue(o) > 0 && o.status !== 'cancelled' && o.status !== 'draft' ? ` · ${money(balanceDue(o))} due` : ''}</span>
      </li>`).join('')}
    </ul>
    ${services.length ? `<p class="bought">Services bought: ${services.map(esc).join(', ')}</p>` : ''}`
    : '<p style="font-size:.84rem;color:var(--ink-3);padding:6px 0">No orders yet. <a href="#/orders">Start an order</a>.</p>'}
  </div></td></tr>` : ''}`;
}

function newCustomerDialog(done) {
  dialog(`
    <h2>New customer</h2>
    <p class="dlg-sub">Business name and email are optional and can be filled in later.</p>
    <form>
      <label class="field"><span>Full name <span class="req">*</span></span><input name="name" type="text" required autocomplete="off"></label>
      <label class="field"><span>Business name</span><input name="business" type="text" autocomplete="off"></label>
      <label class="field"><span>Email</span><input name="email" type="email" autocomplete="off"></label>
      <div class="dlg-actions"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn" type="submit">Create customer</button></div>
    </form>`, {
    onsubmit(form, close) {
      const email = form.email.value.trim().toLowerCase();
      if (email) {
        const clash = S.customers.find(x => x.email && x.email.toLowerCase() === email);
        if (clash) { toast(`Could not create the customer — ${custLineText(clash)} already uses that email.`, true); return; }
      }
      const c = { id: 'c' + uid(), name: form.name.value.trim(), business: form.business.value.trim(), email, signedIn: false, stage: 'new', notes: '', discountPct: 0, prices: {}, createdAt: Date.now() };
      S.customers.push(c);
      save(); toast('Customer created.');
      close(); done();
    },
  });
}

function editCustomerDialog(id, done) {
  const c = cust(id);
  if (!c) return;
  dialog(`
    <h2>Edit customer</h2>
    <p class="dlg-sub">Negotiated prices are the base the discount is applied to. Changes apply to new orders; past orders keep their original pricing.</p>
    <form>
      <div class="field-row">
        <label class="field"><span>Full name</span><input name="name" type="text" value="${esc(c.name)}" autocomplete="off"></label>
        <label class="field"><span>Business name</span><input name="business" type="text" value="${esc(c.business)}" autocomplete="off"></label>
      </div>
      <div class="field-row">
        <label class="field"><span>Email</span><input name="email" type="email" value="${esc(c.email)}" autocomplete="off"></label>
        <label class="field" style="flex:0 0 140px"><span>Default discount (%)</span><input name="discount" type="number" min="0" max="100" step="1" value="${c.discountPct || 0}"></label>
      </div>
      <fieldset style="border:1px dashed var(--rim-hi);border-radius:12px;padding:12px;min-width:0">
        <legend style="font-size:.8rem;font-weight:600;color:var(--ink-2);padding:0 6px">Saved prices (per sample, USD) — blank uses the list price</legend>
        <div class="field-row">
          ${SERVICES.map(s => `<label class="field" style="flex:0 0 150px"><span>${esc(s.name)} <span class="note" style="letter-spacing:0">(${money(s.price)})</span></span>
            <input name="price_${s.sku}" type="number" min="0" step="0.01" value="${c.prices && c.prices[s.sku] != null ? (c.prices[s.sku] / 100).toFixed(2) : ''}" placeholder="—"></label>`).join('')}
        </div>
      </fieldset>
      <div class="dlg-actions"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn" type="submit">Save</button></div>
    </form>`, {
    onsubmit(form, close) {
      const email = form.email.value.trim().toLowerCase();
      if (email) {
        const clash = S.customers.find(x => x.id !== id && x.email && x.email.toLowerCase() === email);
        if (clash) { toast(`Could not save — ${custLineText(clash)} already uses that email.`, true); return; }
      }
      c.name = form.name.value.trim();
      c.business = form.business.value.trim();
      c.email = email;
      c.discountPct = Math.min(100, Math.max(0, Number(form.discount.value) || 0));
      const prices = {};
      SERVICES.forEach(s => {
        const v = form['price_' + s.sku].value;
        if (v !== '' && Number(v) >= 0) prices[s.sku] = Math.round(Number(v) * 100);
      });
      c.prices = prices;
      save(); toast('Customer saved.');
      close(); done();
    },
  });
}

/* =====================================================================
   NOTIFICATIONS
   ===================================================================== */
function viewNotifications(view) {
  const list = [...S.notifications].sort((a, b) => b.at - a.at);
  const unread = list.filter(x => !x.read).length;
  view.innerHTML = `
  <div class="page-head">
    <div><span class="eyebrow">Account</span><h1>Notifications</h1></div>
    <div class="spacer"></div>
    ${unread ? `<button class="btn ghost sm" id="nAll">Mark all read</button>` : ''}
  </div>
  ${list.length ? `<div class="card"><ul class="notif-list">
    ${list.map(x => `<li class="${x.read ? '' : 'unread'}"><span class="dot"></span><div class="body"><p style="font-size:.9rem">${esc(x.text)}</p>${x.href ? `<a href="${esc(x.href)}" data-read="${x.id}" style="font-size:.8rem">Open</a>` : ''}</div><time>${rel(x.at)}</time></li>`).join('')}
  </ul></div>` : `<div class="card empty"><b>No notifications</b><p>Order and message activity appears here.</p></div>`}`;
  const all = $('#nAll', view);
  if (all) all.addEventListener('click', () => { S.notifications.forEach(x => { x.read = true; }); save(); viewNotifications(view); renderShell(parseHash().path); });
  $$('[data-read]', view).forEach(a => a.addEventListener('click', () => {
    const x = S.notifications.find(n => n.id === a.dataset.read);
    if (x) { x.read = true; save(); }
  }));
}

/* =====================================================================
   SETTINGS
   ===================================================================== */
function viewSettings(view) {
  view.innerHTML = `
  <div class="page-head"><div><span class="eyebrow">Account</span><h1>Settings</h1></div></div>
  <div style="display:grid;gap:16px;max-width:640px">
    <section class="card card-pad">
      <div class="panel-title">Display name</div>
      <p style="font-size:.84rem;color:var(--ink-2);margin-bottom:10px">Shown on your message replies and order notes.</p>
      <form id="sNameForm" style="display:flex;gap:10px;flex-wrap:wrap">
        <input type="text" id="sName" value="${esc(S.settings.displayName || '')}" maxlength="60" style="flex:1;min-width:180px" aria-label="Display name">
        <button class="btn sm" type="submit">Save</button>
      </form>
    </section>
    <section class="card card-pad">
      <div class="panel-title">Message templates</div>
      <ul class="note-list" style="margin-top:0">
        ${S.templates.map(t => `<li style="display:flex;gap:10px;align-items:flex-start"><div style="flex:1;min-width:0"><p class="meta">${esc(t.name)}</p><p style="font-size:.84rem;color:var(--ink-2);overflow-wrap:anywhere">${esc(t.body)}</p></div><button class="btn ghost sm" data-del-tmpl="${t.id}">Delete</button></li>`).join('') || '<li style="border-top:0;color:var(--ink-3);font-size:.84rem">No templates yet.</li>'}
      </ul>
      <button class="btn ghost sm" id="sNewTmpl" style="margin-top:12px">${I.plus} New template</button>
    </section>
    <section class="card card-pad">
      <div class="panel-title">Demo data</div>
      <p style="font-size:.84rem;color:var(--ink-2);margin-bottom:10px">Everything in this workspace is kept in this browser only. Resetting restores the sample customers, orders and messages.</p>
      <button class="btn danger-ghost sm" id="sReset">Reset demo data</button>
    </section>
  </div>`;
  $('#sNameForm', view).addEventListener('submit', e => {
    e.preventDefault();
    const v = $('#sName', view).value.trim();
    if (!v) { toast('Could not save — enter a name.', true); return; }
    S.settings.displayName = v; save(); toast('Saved.');
  });
  $$('[data-del-tmpl]', view).forEach(b => b.addEventListener('click', () => {
    if (!confirm('Delete this template?')) return;
    S.templates = S.templates.filter(t => t.id !== b.dataset.delTmpl);
    save(); viewSettings(view);
  }));
  $('#sNewTmpl', view).addEventListener('click', () => {
    dialog(`
      <h2>New template</h2>
      <form>
        <label class="field"><span>Name <span class="req">*</span></span><input name="name" type="text" required maxlength="80" autocomplete="off"></label>
        <label class="field"><span>Body <span class="req">*</span></span><textarea name="body" rows="5" required maxlength="4000"></textarea></label>
        <div class="dlg-actions"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn" type="submit">Save</button></div>
      </form>`, {
      onsubmit(form, close) {
        S.templates.push({ id: uid(), name: form.name.value.trim(), body: form.body.value.trim() });
        save(); close(); viewSettings(view);
      },
    });
  });
  $('#sReset', view).addEventListener('click', () => {
    if (!confirm('Reset the demo data? Everything you changed in this browser is replaced with the sample workspace.')) return;
    S = seed(); save(); toast('Demo data reset.');
    go('#/orders');
  });
}

/* ================= users (admin — merged in from the old admin console) ================= */
function userRowEl(u, self) {
  const row = document.createElement('div');
  row.className = 'urow' + (u.status === 'suspended' ? ' suspended' : '');
  const ava = document.createElement('span'); ava.className = 'uava'; ava.textContent = (u.name || u.email)[0].toUpperCase();
  const id = document.createElement('div'); id.className = 'uid';
  const b = document.createElement('b'); b.textContent = u.name || u.email;
  const s = document.createElement('span');
  s.textContent = u.email + (u.lastSeen ? ' · last seen ' + u.lastSeen.slice(0, 10) : u.created ? ' · added ' + u.created : ' · not signed in yet');
  id.append(b, s);
  const mkSel = (opts, val, label) => {
    const sel = document.createElement('select'); sel.setAttribute('aria-label', label + ' for ' + u.email);
    opts.forEach(o => { const op = document.createElement('option'); op.value = o; op.textContent = o; sel.appendChild(op); });
    sel.value = val; return sel;
  };
  const roleSel = mkSel(['client', 'admin'], u.role, 'User type');
  const statusSel = mkSel(['active', 'suspended'], u.status, 'Access');
  const saveB = document.createElement('button'); saveB.className = 'btn sm'; saveB.type = 'button'; saveB.textContent = 'Save'; saveB.disabled = true;
  if (u.locked || u.email === self) {
    roleSel.disabled = statusSel.disabled = true; saveB.hidden = true;
    const chip = document.createElement('span'); chip.className = 'lockchip'; chip.textContent = u.email === self ? 'you' : 'env admin';
    row.append(ava, id, roleSel, statusSel, chip);
  } else {
    const dirty = () => { saveB.disabled = roleSel.value === u.role && statusSel.value === u.status; };
    roleSel.addEventListener('change', dirty); statusSel.addEventListener('change', dirty);
    saveB.addEventListener('click', () => {
      saveB.disabled = true; saveB.textContent = '…';
      fetch('/api/admin/users', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: u.email, role: roleSel.value, status: statusSel.value })
      }).then(r => r.ok ? r.json() : Promise.reject())
        .then(d => { u.role = d.user.role; u.status = d.user.status; saveB.textContent = 'Save'; row.classList.toggle('suspended', u.status === 'suspended'); toast('Saved ' + u.email + '.'); })
        .catch(() => { saveB.textContent = 'Save'; saveB.disabled = false; toast('Could not save ' + u.email + '.', true); });
    });
    row.append(ava, id, roleSel, statusSel, saveB);
  }
  return row;
}
function viewUsers(view) {
  view.innerHTML = `
  <div class="page-head"><div><span class="eyebrow">Admin</span><h1>User management</h1></div></div>
  <div style="display:grid;gap:16px">
    <section class="card card-pad">
      <div class="panel-title">Operations snapshot</div>
      <div class="ustats" id="uStats"><span style="color:var(--ink-3);font-size:.84rem">Loading…</span></div>
    </section>
    <section class="card card-pad">
      <div class="panel-title">Accounts</div>
      <p style="font-size:.84rem;color:var(--ink-2);margin:6px 0 10px">Set each account's <b>user type</b> (client / admin) and <b>access</b> (active / suspended). Changes apply on the account's next request. Accounts from <code>ADMIN_EMAILS</code> are locked as active admins, and you can't edit your own account.</p>
      <div class="ulist" id="uList"><span style="color:var(--ink-3);font-size:.84rem">Loading users…</span></div>
      <form class="uadd" id="uAdd" hidden>
        <input type="email" id="uEmail" placeholder="person@company.com" aria-label="Email to add" required>
        <select id="uRole" aria-label="User type"><option value="client">client</option><option value="admin">admin</option></select>
        <button class="btn sm" type="submit">Add user</button>
      </form>
      <p style="font-size:.78rem;color:var(--ink-3);margin-top:14px"><b>Client</b> — anyone who signs in with Google; sees their own requests, lots and certificates on the account page. <b>Admin</b> — lab staff; the email is on the admin list, which unlocks the staff consoles and the admin APIs. Role checks happen server-side on every request.</p>
    </section>
    <section class="card card-pad" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
      <p style="font-size:.84rem;color:var(--ink-2)">Signed in as <b id="uSelf">—</b></p>
      <button class="btn ghost sm" id="uSignout" type="button">Sign out</button>
    </section>
  </div>`;
  fetch('/api/admin/overview').then(r => r.ok ? r.json() : Promise.reject())
    .then(d => {
      $('#uStats', view).innerHTML = [
        [esc(String(d.adminsConfigured)), 'admins on the list'],
        [d.screeningConfigured ? 'on' : 'off', 'AI screening backend'],
        [esc(String(d.queues.requests ?? 'n/a')), 'testing requests'],
        [esc(String(d.queues.screenings ?? 'n/a')), 'remote screenings'],
        [esc(String(d.queues.certificates ?? 'n/a')), 'COA issuance'],
      ].map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
    })
    .catch(() => { $('#uStats', view).innerHTML = '<span style="color:var(--ink-3);font-size:.84rem">Snapshot unavailable — the admin APIs answer only on the deployed site with an admin session.</span>'; });
  function loadUsers() {
    fetch('/api/admin/users').then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(d => {
        $('#uSelf', view).textContent = d.self || '—';
        const list = $('#uList', view); list.innerHTML = '';
        $('#uAdd', view).hidden = !d.configured;
        if (!d.configured) {
          const n = document.createElement('p'); n.style.cssText = 'font-size:.8rem;color:var(--ink-3)';
          n.textContent = 'The user directory needs a KV store: add the Upstash for Redis integration to the Vercel project (KV_REST_API_URL / KV_REST_API_TOKEN). Until then only ADMIN_EMAILS accounts are listed, read-only.';
          list.appendChild(n);
        }
        if (!d.users.length) { const n = document.createElement('p'); n.style.cssText = 'font-size:.8rem;color:var(--ink-3)'; n.textContent = 'No users yet.'; list.appendChild(n); }
        d.users.forEach(u => list.appendChild(userRowEl(u, d.self)));
      })
      .catch(() => { $('#uList', view).innerHTML = '<span style="color:#ff5d7d;font-size:.84rem">Could not load the user list — this page needs an admin session on the deployed site.</span>'; });
  }
  loadUsers();
  $('#uAdd', view).addEventListener('submit', e => {
    e.preventDefault();
    const email = $('#uEmail', view).value.trim().toLowerCase();
    if (!email) return;
    fetch('/api/admin/users', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, role: $('#uRole', view).value })
    }).then(r => r.ok ? r.json() : r.json().then(d => Promise.reject(d.error)))
      .then(() => { $('#uEmail', view).value = ''; toast('Added ' + email + '.'); loadUsers(); })
      .catch(err => toast(err === 'cannot_edit_self' ? 'That’s your own account.' : err === 'locked_admin' ? 'That email is already a locked env admin.' : 'Could not add ' + email + '.', true));
  });
  $('#uSignout', view).addEventListener('click', () => {
    fetch('/api/auth/signout', { method: 'POST' }).catch(() => {}).finally(() => location.reload());
  });
}

/* ================= boot ================= */
/* Role checks happen server-side on the admin APIs; this gate only decides what to render.
   The portal's own data is browser-local, so there is nothing an unauthorized viewer could
   read from the server here — but staff expect the console rules to apply everywhere. */
async function boot() {
  let me = null;
  try {
    const r = await fetch('/api/auth/me', { credentials: 'include' });
    if (r.ok) me = await r.json();
  } catch (e) { /* no API in local preview — run as the open demo */ }
  if (me && me.configured && !(me.user && me.user.role === 'admin')) {
    window.removeEventListener('hashchange', route);
    document.body.innerHTML = `<div style="min-height:100dvh;display:grid;place-items:center;padding:20px">
      <div style="background:var(--hull);border:1px solid var(--rim);border-radius:18px;padding:28px;max-width:420px;display:grid;gap:12px">
        <p class="note" style="letter-spacing:.14em">STAFF ONLY</p>
        <h1 style="font-size:1.4rem">This area is restricted.</h1>
        <p style="color:var(--ink-2);font-size:.95rem">${me.suspended ? 'This account is suspended.' : me.user ? 'You are signed in with a client account. The operations portal is limited to lab staff.' : 'Sign in with your staff Google account to continue.'}</p>
        <div id="gBtn"></div>
        <p class="note" id="gMsg" role="status"></p>
        ${me.user ? '<button class="btn ghost sm" id="gSwitch" type="button" style="justify-self:start">Sign out / switch account</button>' : ''}
      </div></div>`;
    const gMsg = document.getElementById('gMsg');
    const gSwitch = document.getElementById('gSwitch');
    if (gSwitch) gSwitch.addEventListener('click', () => {
      fetch('/api/auth/signout', { method: 'POST' }).catch(() => {}).finally(() => location.reload());
    });
    if (!me.user) {
      if (!me.clientId) { gMsg.textContent = 'Google sign-in is not configured on this deployment.'; return; }
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.defer = true;
      s.onload = () => {
        google.accounts.id.initialize({
          client_id: me.clientId, ux_mode: 'popup',
          callback: resp => {
            gMsg.textContent = 'Signing in…';
            fetch('/api/auth/google', {
              method: 'POST', headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ credential: resp.credential })
            }).then(r => r.ok ? location.reload() : r.json().then(d => Promise.reject(d.error)).catch(e => Promise.reject(e)))
              .catch(err => { gMsg.textContent = err === 'suspended' ? 'This account has been suspended.' : 'Sign-in failed — please try again.'; });
          }
        });
        google.accounts.id.renderButton(document.getElementById('gBtn'), { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', width: 280, text: 'signin_with' });
      };
      s.onerror = () => { gMsg.textContent = 'Could not load Google sign-in.'; };
      document.head.appendChild(s);
    }
    return;
  }
  route();
}
boot();
})();
