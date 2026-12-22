// Pure business logic: auto-assignment, follow-up sequence, recommendations, seed data.
// Functions that "mutate" take a state object that the reducer has already cloned.
import {
  PRICE, PRODUCTS, RELATED, STEPS, DEFAULT_ACCESS, AGENTS, RULES0, NAMES, WIN_TPL,
  DEFAULT_SEQUENCE, REGIONS, SOURCES, STAGES,
} from './data.js';
import { addDays, TODAY, since, rng, isOpen, timeNow } from './utils.js';

export const agentName = (s, id) => (s.agents.find((a) => a.id === id) || {}).name || '';
export const enqById = (s, id) => s.enquiries.find((e) => e.id === id);
export const custById = (s, id) => s.customers.find((c) => c.id === id);
export const orderById = (s, id) => s.orders.find((o) => o.id === id);

export function activity(s, text, who) {
  s.activity.unshift({ t: timeNow(), who: who || 'System', text });
  s.activity = s.activity.slice(0, 60);
}
export function toast(s, msg) {
  s.toasts = [...s.toasts, { id: Date.now() + Math.random(), msg }].slice(-4);
}

/* ---------- 1. Auto-assignment ---------- */
export function poolFor(s, product, region, enqs) {
  const load = (id) => enqs.filter((e) => e.assignee === id && isOpen(e)).length;
  let c = s.agents.filter((a) => a.region === region && a.products.includes(product));
  if (!c.length) c = s.agents.filter((a) => a.region === region);
  if (!c.length) c = s.agents.filter((a) => a.products.includes(product));
  if (!c.length) return null;
  return [...c].sort((a, b) => load(a.id) - load(b.id))[0].id;
}
export function pickAssignment(s, product, region, enqs) {
  for (const r of s.rules) {
    if (!r.enabled) continue;
    if ((r.product === 'Any' || r.product === product) && (r.region === 'Any' || r.region === region)) {
      if (r.target !== 'pool') return { agentId: r.target, rule: r.name };
      const pid = poolFor(s, product, region, enqs);
      if (pid) return { agentId: pid, rule: r.name };
    }
  }
  const pid = poolFor(s, product, region, enqs);
  return pid
    ? { agentId: pid, rule: 'Fallback: least-loaded agent' }
    : { agentId: null, rule: 'No agent available' };
}

export function createEnquiry(s, d) {
  const e = {
    id: 'E-' + ++s.seq.enq,
    name: String(d.name).trim(),
    phone: String(d.phone),
    region: d.region,
    product: d.product,
    source: d.source || 'Website',
    stage: 'New',
    attempts: 0,
    nextFollowUp: TODAY(),
    created: TODAY(),
    log: [],
    lostReason: '',
    notes: d.notes || '',
    assignee: null,
    rule: '',
  };
  const r = pickAssignment(s, e.product, e.region, s.enquiries);
  e.assignee = r.agentId;
  e.rule = r.rule;
  s.enquiries.unshift(e);
  activity(s, `New enquiry ${e.id} (${e.product}, ${e.region}) → ${e.assignee ? agentName(s, e.assignee) : 'unassigned queue'}`);
  toast(s, e.assignee ? `Auto-assigned to ${agentName(s, e.assignee)} — ${r.rule}` : 'No agent free — kept in the unassigned queue');
  return e;
}

/* ---------- 2. Follow-up sequence ---------- */
export function logAttempt(s, id, res) {
  const e = enqById(s, id);
  if (!e) return;
  const step = s.sequence[e.attempts];
  const ch = step ? step.ch : 'Call';
  const n = e.attempts + 1;
  e.attempts = n;
  if (res === 'connected') {
    e.log.push({ d: TODAY(), t: `Attempt ${n} (${ch}) — connected` });
    e.nextFollowUp = null;
    if (e.stage === 'New') e.stage = 'Contacted';
    activity(s, `${e.name}: connected on attempt ${n} — sequence paused`);
    toast(s, 'Logged. Sequence paused — move the enquiry forward in the pipeline');
    return;
  }
  e.log.push({ d: TODAY(), t: `Attempt ${n} (${ch}) — no answer` });
  if (n >= s.sequence.length) {
    e.stage = 'Lost';
    e.nextFollowUp = null;
    e.lostReason = `No response after ${n} attempts`;
    activity(s, `${e.name} closed as lost after ${n} attempts`);
    toast(s, 'Sequence finished — enquiry moved to Lost');
  } else {
    const nx = s.sequence[n];
    e.nextFollowUp = addDays(nx.gap);
    activity(s, `${e.name}: no answer on attempt ${n}; next ${nx.ch} on ${e.nextFollowUp}`);
    toast(s, `Next: attempt ${n + 1} (${nx.ch}) scheduled`);
  }
}

/* ---------- Pipeline → Orders ---------- */
export function applyStage(s, id, st) {
  const e = enqById(s, id);
  if (!e || e.stage === st) return;
  e.stage = st;
  if (st === 'Won') {
    e.nextFollowUp = null;
    let c = s.customers.find((x) => x.phone === e.phone);
    if (!c) {
      c = { id: 'c' + Date.now().toString(36), name: e.name, phone: e.phone, region: e.region, products: [], last: TODAY(), reminders: [] };
      s.customers.push(c);
    }
    if (!c.products.includes(e.product)) c.products.push(e.product);
    c.last = TODAY();
    const steps = {};
    STEPS.forEach((x) => (steps[x.d] = false));
    steps.Sales = true;
    const o = { id: 'ORD-' + ++s.seq.ord, cid: c.id, cust: c.name, product: e.product, amount: PRICE[e.product], date: TODAY(), steps, reminders: [] };
    s.orders.unshift(o);
    activity(s, `${e.name} won — ${o.id} created; Warehouse can pack it`);
    toast(s, `Won! ${o.id} created — Warehouse can pack now`);
  } else if (st === 'Lost') {
    e.nextFollowUp = null;
    e.lostReason = e.lostReason || 'Closed from pipeline';
    activity(s, `${e.name} marked lost`);
  } else {
    if (!e.nextFollowUp) e.nextFollowUp = TODAY();
    activity(s, `${e.name} moved to ${st}`);
  }
}

/* ---------- 7. Recommendations ---------- */
export function recommend(s, c) {
  const owned = new Set(c.products);
  const score = {};
  const why = {};
  PRODUCTS.forEach((p) => { if (!owned.has(p)) score[p] = 0; });
  c.products.forEach((q) =>
    (RELATED[q] || []).forEach((p) => {
      if (!owned.has(p)) { score[p] += 3; why[p] = `Works with your ${q}`; }
    }),
  );
  s.customers.forEach((o) => {
    if (o.id === c.id || !o.products.some((p) => owned.has(p))) return;
    o.products.forEach((p) => {
      if (!owned.has(p)) { score[p] += 1; why[p] = why[p] || 'Customers with similar purchases also bought this'; }
    });
  });
  return Object.keys(score)
    .filter((p) => score[p] > 0)
    .sort((a, b) => score[b] - score[a])
    .slice(0, 3)
    .map((p) => ({ p, why: why[p] }));
}

/* ---------- Seed demo data ---------- */
export function seed() {
  const R = rng(20261222);
  const pick = (a) => a[Math.floor(R() * a.length)];
  const s = {
    v: 2,
    persona: 'p_admin',
    loggedIn: false,
    access: structuredClone(DEFAULT_ACCESS),
    agents: structuredClone(AGENTS),
    rules: structuredClone(RULES0),
    sequence: structuredClone(DEFAULT_SEQUENCE),
    winbackDays: 180,
    winbackTpl: WIN_TPL,
    upiId: 'oru.store@upi',
    upiName: 'Oru Store',
    customers: [],
    enquiries: [],
    orders: [],
    activity: [],
    seq: { enq: 200, ord: 1100 },
    // not persisted:
    ui: { modal: null, enqF: 'all', ordF: 'all', custTab: 'all', q: '', invCh: {} },
    toasts: [],
  };
  NAMES.slice(0, 22).forEach((name, i) => {
    const products = [];
    const n = R() < 0.35 ? 2 : 1;
    while (products.length < n) {
      const p = pick(PRODUCTS);
      if (!products.includes(p)) products.push(p);
    }
    const c = { id: 'c' + (i + 1), name, phone: '98' + String(Math.floor(R() * 1e8)).padStart(8, '0'), region: pick(REGIONS), products, last: '', reminders: [] };
    s.customers.push(c);
    const first = addDays(-(5 + Math.floor(R() * 400)));
    products.forEach((p, k) => {
      const date = k === 0 ? first : addDays(-(30 + Math.floor(R() * 200)), first);
      const age = since(date);
      const done = age > 30 ? 5 : age > 20 ? 4 : age > 12 ? 3 : age > 6 ? 2 : 1;
      const steps = {};
      STEPS.forEach((st, idx) => (steps[st.d] = idx < done));
      s.orders.push({ id: 'ORD-' + ++s.seq.ord, cid: c.id, cust: name, product: p, amount: PRICE[p], date, steps, reminders: [] });
    });
    c.last = s.orders.filter((o) => o.cid === c.id).map((o) => o.date).sort().slice(-1)[0];
  });
  const ENQ_STAGES = ['New', 'New', 'Contacted', 'Contacted', 'Interested', 'Quote', 'Won', 'Lost', 'New', 'Contacted'];
  for (let i = 0; i < 22; i++) {
    const name = NAMES[(i + 22) % NAMES.length];
    const region = pick(REGIONS), product = pick(PRODUCTS), stage = pick(ENQ_STAGES);
    const created = addDays(-Math.floor(R() * 20));
    const e = {
      id: 'E-' + ++s.seq.enq, name, phone: '97' + String(Math.floor(R() * 1e8)).padStart(8, '0'), region, product,
      source: pick(SOURCES), stage, attempts: 0, nextFollowUp: null, created, log: [], lostReason: '', notes: '', assignee: null, rule: '',
    };
    if (stage === 'New' || stage === 'Contacted') {
      e.attempts = Math.floor(R() * 3);
      e.nextFollowUp = addDays(pick([-2, -1, 0, 0, 1, 2]));
      for (let k = 0; k < e.attempts; k++) e.log.push({ d: created, t: `Attempt ${k + 1} (${s.sequence[k].ch}) — no answer` });
    } else if (stage === 'Interested' || stage === 'Quote') {
      e.attempts = 1;
      e.nextFollowUp = addDays(pick([1, 2, 3, 5]));
      e.log.push({ d: created, t: 'Attempt 1 (Call) — connected' });
    } else if (stage === 'Lost') {
      e.lostReason = 'Price too high';
    }
    const r = pickAssignment(s, product, region, s.enquiries);
    e.assignee = r.agentId;
    e.rule = r.rule;
    s.enquiries.push(e);
  }
  s.activity = [
    { t: '09:12', who: 'System', text: 'Auto-assigned 4 web enquiries by product and region' },
    { t: '10:40', who: 'Divya Sundar', text: 'Moved a Chennai enquiry to Quote' },
    { t: '11:05', who: 'Murugan P', text: 'Packed ORD-1107 for dispatch' },
    { t: '12:30', who: 'Lakshmi V', text: 'Payment reminders sent to 3 customers' },
  ];
  return s;
}

export { STAGES };
