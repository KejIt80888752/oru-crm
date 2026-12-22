import React from 'react';
import { STEPS } from '../data.js';
import { lvl, canSee, canStep, scopeCust } from '../access.js';
import { currentStep, allDone, addDays, diffDays, fmt, since, inr, TODAY } from '../utils.js';
import { useStore } from '../store.jsx';
import { Kpi, Empty } from '../components/ui.jsx';

const cols = (c) => ({ '--cols': c });

/* ---------- Orders: department status (requirement 4) ---------- */
export function Orders() {
  const { state, dispatch } = useStore();
  const f = state.ui.ordF;
  const q = state.ui.q.trim().toLowerCase();
  const rows = state.orders.filter((o) => {
    if (f === 'progress' && allDone(o)) return false;
    if (f === 'done' && !allDone(o)) return false;
    return !q || [o.id, o.cust, o.product].join(' ').toLowerCase().includes(q);
  });
  const filters = [['all', 'All'], ['progress', 'In progress'], ['done', 'Completed']];
  return (
    <>
      <div className="toolbar">
        <div className="chips">
          {filters.map(([k, l]) => (
            <button key={k} className={'pill ' + (f === k ? 'on' : '')} onClick={() => dispatch({ type: 'UI', key: 'ordF', value: k })}>{l}</button>
          ))}
        </div>
        <div className="grow" />
        <span className="muted sm">
          Each department updates only its own step{lvl(state, 'orders') === 'full' ? ' (Admin & Manager can update all)' : ''}.
        </span>
      </div>
      {rows.length ? rows.map((o) => {
        const cur = currentStep(o);
        return (
          <div className="ocard" key={o.id}>
            <div className="oh">
              <div>
                <b>{o.id}</b> · <b>{o.cust}</b>
                <div className="muted sm">{o.product} · {inr(o.amount)} · placed {fmt(o.date)}</div>
              </div>
              <span className={'chip ' + (cur ? 'info' : 'ok')}>{cur ? 'Waiting: ' + cur.l : 'Completed'}</span>
            </div>
            <div className="steps">
              {STEPS.map((s) => {
                const on = !!o.steps[s.d];
                const can = canStep(state, s.d);
                return (
                  <button
                    key={s.d}
                    className={'step ' + (on ? 'done' : '')}
                    disabled={!can}
                    title={can ? 'Tap to update: ' + s.l : 'Only the ' + s.d + ' team can update this step'}
                    onClick={() => dispatch({ type: 'STEP', id: o.id, dept: s.d })}
                  >
                    <span className="dot">{on ? '✓' : ''}</span>
                    <small>{s.d}</small>
                    <b>{s.l}</b>
                  </button>
                );
              })}
            </div>
          </div>
        );
      }) : <Empty big>No orders match.</Empty>}
    </>
  );
}

/* ---------- Payments & UPI reminders (requirement 6) ---------- */
export function Payments() {
  const { state, dispatch } = useStore();
  if (!canSee(state, 'payments')) return <Empty big>No payments access for your role.</Empty>;
  const full = lvl(state, 'payments') === 'full';
  const unpaid = state.orders
    .filter((o) => !o.steps.Accounts)
    .sort((a, b) => addDays(15, a.date).localeCompare(addDays(15, b.date)));
  const outstanding = unpaid.reduce((s, o) => s + o.amount, 0);
  const overdue = unpaid.filter((o) => addDays(15, o.date) < TODAY());
  const overdueAmt = overdue.reduce((s, o) => s + o.amount, 0);
  const collected = state.orders.filter((o) => o.steps.Accounts).reduce((s, o) => s + o.amount, 0);
  const upiLink = (o) =>
    `upi://pay?pa=${encodeURIComponent(state.upiId)}&pn=${encodeURIComponent(state.upiName)}&am=${o.amount}&cu=INR&tn=${encodeURIComponent(o.id + ' ' + o.product)}`;
  const grid = '1.7fr 1fr 1.3fr 1.2fr 2.4fr';

  return (
    <>
      <div className="grid g4" style={{ marginBottom: 18 }}>
        <Kpi label="Outstanding" value={inr(outstanding)} sub={`${unpaid.length} open invoices`} tone="purple" />
        <Kpi label="Overdue" value={overdue.length} sub={`${inr(overdueAmt)} past due`} tone="bad" />
        <Kpi label="Collected" value={inr(collected)} sub="Payment cleared" tone="ok" />
      </div>
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.6fr) minmax(0,1fr)' }}>
        <div className="tbl">
          <div className="ch" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '16px 20px', borderBottom: '1px solid var(--line)' }}>
            <h3 style={{ margin: 0, fontSize: 15 }}>Open invoices</h3>
            <span className="muted sm">Reminders include a UPI payment link</span>
          </div>
          <div className="tr th" style={cols(grid)}><div>Customer</div><div>Amount</div><div>Due</div><div>Last reminder</div><div /></div>
          {unpaid.map((o) => {
            const due = addDays(15, o.date);
            const late = due < TODAY();
            const days = Math.abs(diffDays(TODAY(), due));
            const last = o.reminders[o.reminders.length - 1];
            const ch = state.ui.invCh[o.id] || 'WhatsApp';
            return (
              <div className="tr" key={o.id} style={cols(grid)}>
                <div><b>{o.cust}</b><div className="muted sm">{o.id} · {o.product}</div></div>
                <div><b>{inr(o.amount)}</b></div>
                <div>{fmt(due)} {late ? <span className="chip bad">{days}d overdue</span> : <span className="chip ok">in {days}d</span>}</div>
                <div className="sm">{last ? `${fmt(last.d)} · ${last.ch}` : <span className="muted">Not sent</span>}</div>
                <div className="right" style={{ flexWrap: 'wrap' }}>
                  <select className="inp" style={{ width: 'auto', margin: 0 }} value={ch} disabled={!full}
                    onChange={(e) => dispatch({ type: 'UI', key: 'invCh', value: { ...state.ui.invCh, [o.id]: e.target.value } })}>
                    {['WhatsApp', 'SMS', 'Email'].map((c) => <option key={c}>{c}</option>)}
                  </select>
                  <button className="btn sm p" disabled={!full} onClick={() => dispatch({ type: 'INV_SEND', id: o.id, ch })}>Send reminder</button>
                  <button className="btn sm" onClick={() => dispatch({ type: 'UI', key: 'modal', value: { k: 'pay', id: o.id } })}>Payment link</button>
                  {full && <button className="btn sm ok" onClick={() => dispatch({ type: 'PAID', id: o.id })}>Mark paid</button>}
                </div>
              </div>
            );
          })}
          {!unpaid.length && <Empty big>No open invoices.</Empty>}
        </div>
        <div className="card">
          <div className="ch"><h3>UPI collection</h3></div>
          <div className="cb">
            <label className="field">Merchant UPI ID
              <input key={state.upiId} className="inp" defaultValue={state.upiId} disabled={!full}
                onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== state.upiId) dispatch({ type: 'UPI', upi: v }); }} />
            </label>
            <label className="field">Payee name
              <input className="inp" value={state.upiName} disabled readOnly />
            </label>
            <div className="note">
              Demo: the UPI link is generated in the browser. A real flow needs a payment gateway (e.g. Razorpay / Cashfree) for hosted links and a webhook to auto-mark payments cleared.
            </div>
            <div className="muted sm">Reminder channels: WhatsApp, SMS, Email. Each reminder is logged on the invoice.</div>
          </div>
        </div>
      </div>
    </>
  );
}

/* ---------- Win-back reminders (requirement 5) ---------- */
export function WinBack() {
  const { state, dispatch } = useStore();
  if (!canSee(state, 'winback')) return <Empty big>No win-back access for your role.</Empty>;
  const full = lvl(state, 'winback') === 'full';
  const list = scopeCust(state).filter((c) => since(c.last) >= state.winbackDays).sort((a, b) => since(b.last) - since(a.last));
  const sample = list[0];
  const fill = (t, c) => t.replace(/\{name\}/g, c.name).replace(/\{product\}/g, c.products[0] || 'purchase').replace(/\{days\}/g, since(c.last));
  return (
    <div className="grid g2">
      <div className="card">
        <div className="ch">
          <h3>Inactive customers</h3>
          <div className="grow" />
          <select className="inp" style={{ width: 'auto', margin: 0 }} value={state.winbackDays}
            onChange={(e) => dispatch({ type: 'WB_DAYS', days: +e.target.value })}>
            {[90, 180, 270, 365].map((d) => <option key={d} value={d}>No purchase in {d} days</option>)}
          </select>
        </div>
        <div className="cb">
          {list.map((c) => {
            const sent = c.reminders.some((r) => r.d === TODAY());
            return (
              <div className="rowline" key={c.id} style={{ justifyContent: 'space-between', padding: '12px 0' }}>
                <div><b>{c.name}</b><div className="muted sm">{c.products.join(', ')} · last bought {fmt(c.last)}</div></div>
                <div className="right">
                  <span className="chip warn">{since(c.last)} days</span>
                  {sent
                    ? <span className="chip ok">Sent today</span>
                    : <button className="btn sm p" disabled={!full} onClick={() => dispatch({ type: 'WB_SEND', id: c.id })}>Send reminder</button>}
                </div>
              </div>
            );
          })}
          {!list.length && <Empty>Nobody in this window.</Empty>}
        </div>
      </div>
      <div className="card">
        <div className="ch"><h3>Message template</h3></div>
        <div className="cb">
          <label className="field">WhatsApp / SMS text
            <textarea rows={6} defaultValue={state.winbackTpl} disabled={!full}
              onBlur={(e) => dispatch({ type: 'WB_TPL', tpl: e.target.value || state.winbackTpl })} />
          </label>
          <div className="muted sm">Variables: {'{name}'} {'{product}'} {'{days}'}</div>
          <div className="preview" style={{ marginTop: 12 }}>
            {sample ? fill(state.winbackTpl, sample) : 'A preview appears when there are candidates.'}
          </div>
        </div>
      </div>
    </div>
  );
}
