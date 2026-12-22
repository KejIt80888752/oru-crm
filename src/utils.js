import { STEPS } from './data.js';

export const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');

export function ymd(d) {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
}
export const TODAY = () => ymd(new Date());
export function addDays(n, base) {
  const d = new Date((base || TODAY()) + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return ymd(d);
}
export function diffDays(a, b) {
  return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
}
export const since = (d) => diffDays(d, TODAY());
export function fmt(d) {
  if (!d) return '—';
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}
export function fmtLong(d) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
}
export const initials = (n) =>
  String(n || '?').split(' ').map((w) => w[0] || '').slice(0, 2).join('').toUpperCase();
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export const isOpen = (e) => e.stage !== 'Won' && e.stage !== 'Lost';
export const isDue = (e) => isOpen(e) && !!e.nextFollowUp && e.nextFollowUp <= TODAY();
export const allDone = (o) => STEPS.every((s) => o.steps[s.d]);
export const currentStep = (o) => STEPS.find((s) => !o.steps[s.d]);
export const timeNow = () => new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
