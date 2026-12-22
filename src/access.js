// Role-based access helpers. Everything is derived from state.access (editable in Team & access).
import { PERSONAS } from './data.js';
import { isOpen } from './utils.js';

export const me = (s) => PERSONAS.find((p) => p.id === s.persona) || PERSONAS[0];
export const lvl = (s, mod) => (s.access[mod] && s.access[mod][me(s).role]) || 'none';
export const canSee = (s, mod) => lvl(s, mod) !== 'none';

export function canTouch(s, mod, e) {
  const l = lvl(s, mod);
  if (l === 'full') return true;
  return l === 'own' && !!e && !!me(s).agentId && e.assignee === me(s).agentId;
}
export function canStep(s, dept) {
  const l = lvl(s, 'orders');
  return l === 'full' || (l === 'own' && me(s).dept === dept);
}
export function scopeEnq(s, mod) {
  const l = lvl(s, mod);
  if (l === 'full') return s.enquiries;
  if (l === 'own' && me(s).agentId) return s.enquiries.filter((e) => e.assignee === me(s).agentId);
  return [];
}
export function scopeCust(s) {
  const l = lvl(s, 'customers');
  if (l === 'full' || l === 'view') return s.customers;
  if (l === 'own' && me(s).agentId) {
    const reg = (s.agents.find((a) => a.id === me(s).agentId) || {}).region;
    return s.customers.filter((c) => c.region === reg);
  }
  return [];
}
export const openCount = (list) => list.filter(isOpen).length;
