import React, { createContext, useContext, useEffect, useReducer } from 'react';
import { STEPS, MODULES, PERSONAS } from './data.js';
import { seed, createEnquiry, pickAssignment, applyStage, logAttempt, enqById, custById, orderById, agentName, activity, toast, recommend } from './engine.js';
import { canStep, canTouch, lvl, me, scopeCust } from './access.js';
import { ROLES, LEVELS } from './data.js';
import { addDays, TODAY, since, timeNow } from './utils.js';

const KEY = 'oru-crm-react-v1';

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && saved.v === 2) return { ...saved, ui: seed().ui, toasts: [] };
  } catch (e) { /* ignore */ }
  return seed();
}

function save(state) {
  try {
    const { ui, toasts, ...persisted } = state; // eslint-disable-line no-unused-vars
    localStorage.setItem(KEY, JSON.stringify(persisted));
  } catch (e) { /* storage full or blocked */ }
}

function reduce(state, a) {
  const s = structuredClone(state);
  switch (a.type) {
    case 'UI':
      s.ui[a.key] = a.value;
      break;
    case 'PERSONA':
      s.persona = a.id;
      s.ui.modal = null;
      break;
    case 'LOGIN':
      s.persona = a.id;
      s.loggedIn = true;
      s.ui.modal = null;
      s.ui.q = '';
      activity(s, `${(PERSONAS.find((p) => p.id === a.id) || {}).name || 'User'} signed in`, 'System');
      break;
    case 'LOGOUT':
      s.loggedIn = false;
      s.ui.modal = null;
      break;
    case 'TOAST_DEL':
      s.toasts = s.toasts.filter((t) => t.id !== a.id);
      break;
    case 'ENQ_CREATE':
      createEnquiry(s, a.data);
      s.ui.modal = null;
      break;
    case 'ENQ_AUTO': {
      const e = enqById(s, a.id);
      if (!e) break;
      const r = pickAssignment(s, e.product, e.region, s.enquiries.filter((x) => x !== e));
      e.assignee = r.agentId;
      e.rule = r.rule;
      activity(s, `Auto-assigned ${e.name} → ${r.agentId ? agentName(s, r.agentId) : 'queue'}`, me(s).name);
      toast(s, r.agentId ? `Assigned to ${agentName(s, r.agentId)} — ${r.rule}` : 'Still no agent free');
      break;
    }
    case 'ENQ_ASSIGN': {
      const e = enqById(s, a.id);
      if (!e) break;
      e.assignee = a.agentId || null;
      e.rule = 'Manual reassignment';
      activity(s, `${e.name} reassigned to ${e.assignee ? agentName(s, e.assignee) : 'queue'}`, me(s).name);
      break;
    }
    case 'ENQ_STAGE': {
      const e = enqById(s, a.id);
      if (!e) break;
      if (!canTouch(s, 'pipeline', e) && !canTouch(s, 'enquiries', e)) { toast(s, 'Your role cannot move this enquiry'); break; }
      applyStage(s, a.id, a.stage);
      break;
    }
    case 'ATTEMPT': {
      const e = enqById(s, a.id);
      if (!e) break;
      if (!canTouch(s, 'followups', e) && lvl(s, 'followups') !== 'full') { toast(s, 'Not allowed for your role'); break; }
      logAttempt(s, a.id, a.res);
      break;
    }
    case 'OFFER': {
      const c = custById(s, a.cid);
      if (!c) break;
      createEnquiry(s, { name: c.name, phone: c.phone, region: c.region, product: a.product, source: 'Cross-sell', notes: 'Suggested by recommendation engine' });
      s.ui.modal = null;
      break;
    }
    case 'STEP': {
      const o = orderById(s, a.id);
      if (!o) break;
      if (!canStep(s, a.dept)) { toast(s, 'Only the ' + a.dept + ' team can update this step'); break; }
      o.steps[a.dept] = !o.steps[a.dept];
      const label = STEPS.find((x) => x.d === a.dept).l;
      activity(s, `${o.id}: ${label} ${o.steps[a.dept] ? 'done' : 'reopened'} (${a.dept})`, me(s).name);
      break;
    }
    case 'PAID': {
      const o = orderById(s, a.id);
      if (!o || lvl(s, 'payments') !== 'full') break;
      o.steps.Accounts = true;
      activity(s, `${o.id}: payment cleared`, me(s).name);
      toast(s, 'Marked as paid');
      break;
    }
    case 'INV_SEND': {
      const o = orderById(s, a.id);
      if (!o || lvl(s, 'payments') !== 'full') { toast(s, 'Your role cannot send reminders'); break; }
      o.reminders.push({ d: TODAY(), ch: a.ch });
      activity(s, `Payment reminder for ${o.id} sent to ${o.cust} via ${a.ch} (with UPI link)`, me(s).name);
      toast(s, `Reminder sent via ${a.ch} with UPI link`);
      break;
    }
    case 'WB_SEND': {
      const c = custById(s, a.id);
      if (!c || lvl(s, 'winback') !== 'full') { toast(s, 'Your role cannot send reminders'); break; }
      c.reminders.push({ d: TODAY(), ch: 'WhatsApp', kind: 'winback' });
      activity(s, `Win-back reminder sent to ${c.name}`, me(s).name);
      toast(s, `Win-back message sent to ${c.name}`);
      break;
    }
    case 'WB_DAYS':
      s.winbackDays = a.days;
      activity(s, `Win-back window set to ${a.days} days`, me(s).name);
      break;
    case 'WB_TPL':
      s.winbackTpl = a.tpl;
      break;
    case 'UPI':
      s.upiId = a.upi;
      activity(s, 'UPI ID updated', me(s).name);
      break;
    case 'SEQ_ADD':
      s.sequence.push({ ch: 'Call', gap: 3 });
      activity(s, 'Follow-up sequence: attempt added', me(s).name);
      break;
    case 'SEQ_DEL':
      if (s.sequence.length <= 1) { toast(s, 'At least one attempt is needed'); break; }
      s.sequence.splice(a.i, 1);
      activity(s, 'Follow-up sequence: attempt removed', me(s).name);
      break;
    case 'SEQ_SET':
      s.sequence[a.i][a.field] = a.value;
      break;
    case 'RULE_ADD':
      s.rules.push({ id: 'R' + Date.now().toString(36), enabled: true, ...a.rule });
      activity(s, `Auto-assign rule added: ${a.rule.name}`, me(s).name);
      toast(s, 'Rule added — applies to new enquiries');
      break;
    case 'RULE_TOGGLE': {
      const r = s.rules.find((x) => x.id === a.id);
      if (r) { r.enabled = !r.enabled; activity(s, `Rule “${r.name}” ${r.enabled ? 'enabled' : 'disabled'}`, me(s).name); }
      break;
    }
    case 'RULE_DEL':
      s.rules = s.rules.filter((r) => r.id !== a.id);
      activity(s, 'Auto-assign rule deleted', me(s).name);
      break;
    case 'RULE_MOVE': {
      const i = s.rules.findIndex((r) => r.id === a.id);
      const j = i + a.dir;
      if (i < 0 || j < 0 || j >= s.rules.length) break;
      [s.rules[i], s.rules[j]] = [s.rules[j], s.rules[i]];
      break;
    }
    case 'ACCESS': {
      if (lvl(s, 'team') !== 'full') break;
      s.access[a.mod][a.role] = a.level;
      const modLabel = (MODULES.find((m) => m[0] === a.mod) || [])[1];
      activity(s, `Access: ${modLabel} · ${ROLES[a.role]} → ${LEVELS[a.level]}`, me(s).name);
      break;
    }
    case 'RESET':
      return seed();
    default:
      return state;
  }
  return s;
}

const StoreCtx = createContext(null);

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reduce, undefined, load);
  useEffect(() => { save(state); }, [state]);
  return <StoreCtx.Provider value={{ state, dispatch }}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreCtx);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

// Re-export helpers the views need, so they can import from one place.
export { recommend, scopeCust, addDays, since, timeNow };
