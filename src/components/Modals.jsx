import React, { useState } from 'react';
import { PRODUCTS, REGIONS, SOURCES, STAGES, STEPS, PRICE } from '../data.js';
import { enqById, custById, orderById, agentName, pickAssignment, recommend } from '../engine.js';
import { lvl, canTouch } from '../access.js';
import { fmt, since, addDays, inr, isOpen, allDone, currentStep } from '../utils.js';
import { useStore } from '../store.jsx';

/* Builds {title, body, foot, wide} for the modal currently open in state.ui.modal = {k, id} */
export function renderModal(m, state, dispatch, close) {
  if (m.k === 'new') return { title: 'New enquiry', body: <NewEnquiryForm state={state} dispatch={dispatch} />, foot: null };
  if (m.k === 'enq') return enquiryModal(m.id, state, dispatch, close);
  if (m.k === 'cust') return customerModal(m.id, state, dispatch, close);
  if (m.k === 'pay') return paymentModal(m.id, state, close);
  return { title: 'Details', body: null, foot: null };
}

function NewEnquiryForm({ state, dispatch }) {
  const [product, setProduct] = useState(PRODUCTS[0]);
  const [region, setRegion] = useState(REGIONS[0]);
  const preview = pickAssignment(state, product, region, state.enquiries);
  const submit = (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    if (!/^\d{10}$/.test(d.phone)) return;
    dispatch({ type: 'ENQ_CREATE', data: d });
  };
  return (
    <form className="form2" onSubmit={submit}>
      <label className="field full">Customer name
        <input name="name" required maxLength={60} placeholder="e.g. Lakshmi Narayanan" />
      </label>
      <label className="field">Mobile
        <input name="phone" required inputMode="numeric" pattern="[0-9]{10}" placeholder="10-digit number" />
      </label>
      <label className="field">Source
        <select name="source">{SOURCES.map((s) => <option key={s}>{s}</option>)}</select>
      </label>
      <label className="field">Product
        <select name="product" value={product} onChange={(e) => setProduct(e.target.value)}>{PRODUCTS.map((p) => <option key={p}>{p}</option>)}</select>
      </label>
      <label className="field">Region
        <select name="region" value={region} onChange={(e) => setRegion(e.target.value)}>{REGIONS.map((r) => <option key={r}>{r}</option>)}</select>
      </label>
      <label className="field full">Notes
        <textarea name="notes" rows={2} />
      </label>
      <div className="preview full">
        {preview.agentId
          ? <>Will be auto-assigned to <b>{agentName(state, preview.agentId)}</b> <span className="muted">via rule “{preview.rule}”</span></>
          : <>No agent available — goes to the <b>unassigned queue</b></>}
      </div>
      <div className="full right" style={{ justifyContent: 'flex-end' }}>
        <button type="submit" className="btn p">Save &amp; auto-assign</button>
      </div>
    </form>
  );
}

function enquiryModal(id, state, dispatch, close) {
  const e = enqById(state, id);
  if (!e) return { title: 'Not found', body: null };
  const can = canTouch(state, 'pipeline', e) || canTouch(state, 'enquiries', e);
  const open = isOpen(e);
  const next = state.sequence[e.attempts];
  const body = (
    <>
      <div className="kv">
        <div><span>Phone</span><b>{e.phone}</b></div>
        <div><span>Source</span><b>{e.source}</b></div>
        <div><span>Product</span><b>{e.product}</b></div>
        <div><span>Region</span><b>{e.region}</b></div>
      </div>
      <div className="form2">
        <label className="field">Stage
          <select className="inp" value={e.stage} disabled={!can}
            onChange={(ev) => dispatch({ type: 'ENQ_STAGE', id: e.id, stage: ev.target.value })}>
            {STAGES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="field">Assigned to
          <select className="inp" value={e.assignee || ''} disabled={lvl(state, 'enquiries') !== 'full'}
            onChange={(ev) => dispatch({ type: 'ENQ_ASSIGN', id: e.id, agentId: ev.target.value })}>
            <option value="">Unassigned</option>
            {state.agents.map((a) => <option key={a.id} value={a.id}>{a.name} · {a.region}</option>)}
          </select>
        </label>
      </div>
      <h4>Follow-up sequence</h4>
      <div className="preview">
        {open
          ? (next
            ? <>Attempt <b>{e.attempts + 1} of {state.sequence.length}</b> · channel <b>{next.ch}</b> · {e.nextFollowUp ? `due ${fmt(e.nextFollowUp)}` : 'not scheduled'}</>
            : 'Sequence complete')
          : <>Closed as <b>{e.stage}</b>{e.lostReason ? ` — ${e.lostReason}` : ''}</>}
      </div>
      {open && canTouch(state, 'followups', e) && (
        <div className="right" style={{ justifyContent: 'flex-start', marginBottom: 6 }}>
          <button className="btn ok" onClick={() => dispatch({ type: 'ATTEMPT', id: e.id, res: 'connected' })}>✓ Connected</button>
          <button className="btn" onClick={() => dispatch({ type: 'ATTEMPT', id: e.id, res: 'noanswer' })}>✕ No answer</button>
        </div>
      )}
      <h4>Activity</h4>
      <ul className="tl">
        {e.log.length
          ? e.log.slice().reverse().map((l, i) => <li key={i}><span className="muted">{fmt(l.d)}</span><span>{l.t}</span></li>)
          : <li><span className="muted">—</span><span>No attempts yet</span></li>}
      </ul>
    </>
  );
  return { title: e.name, body, foot: <button className="btn" onClick={close}>Close</button> };
}

function customerModal(id, state, dispatch, close) {
  const c = custById(state, id);
  if (!c) return { title: 'Not found', body: null };
  const ords = state.orders.filter((o) => o.cid === c.id);
  const ltv = ords.reduce((s, o) => s + o.amount, 0);
  const recs = recommend(state, c);
  const body = (
    <>
      <div className="kv">
        <div><span>Phone</span><b>{c.phone}</b></div>
        <div><span>Region</span><b>{c.region}</b></div>
        <div><span>Last purchase</span><b>{fmt(c.last)} · {since(c.last)} days ago</b></div>
        <div><span>Lifetime value</span><b>{inr(ltv)}</b></div>
      </div>
      <h4>Owned products</h4>
      <div className="chips">{c.products.map((p) => <span key={p} className="chip brand">{p}</span>)}</div>
      <h4>Suggested products</h4>
      {recs.length
        ? recs.map((r) => (
          <div className="rec" key={r.p}>
            <div><b>{r.p}</b><div className="muted sm">{r.why}</div></div>
            <div className="grow" />
            <span className="muted sm">{inr(PRICE[r.p])}</span>
            <button className="btn sm p" disabled={lvl(state, 'enquiries') === 'none'}
              onClick={() => dispatch({ type: 'OFFER', cid: c.id, product: r.p })}>Offer</button>
          </div>
        ))
        : <div className="muted">No suggestions yet.</div>}
      <h4>Orders</h4>
      {ords.length
        ? ords.map((o) => (
          <div className="rowline" key={o.id}>
            <b>{o.id}</b> {o.product} <span className="muted sm">· {fmt(o.date)}</span>
            <span className="grow" />{inr(o.amount)}
            <span className="chip">{allDone(o) ? 'Completed' : 'Waiting: ' + currentStep(o).l}</span>
          </div>
        ))
        : <div className="muted">No orders yet</div>}
      <h4>Reminders sent</h4>
      {c.reminders.length
        ? c.reminders.slice().reverse().map((r, i) => (
          <div className="rowline sm" key={i}><span className="muted">{fmt(r.d)}</span> {r.ch} · {r.kind === 'winback' ? 'Win-back' : 'General'}</div>
        ))
        : <div className="muted">None</div>}
    </>
  );
  return {
    title: c.name,
    wide: true,
    body,
    foot: <><a className="btn" href={'tel:+91' + c.phone}>Call</a><button className="btn" onClick={close}>Close</button></>,
  };
}

function upiLink(state, o) {
  return `upi://pay?pa=${encodeURIComponent(state.upiId)}&pn=${encodeURIComponent(state.upiName)}&am=${o.amount}&cu=INR&tn=${encodeURIComponent(o.id + ' ' + o.product)}`;
}

function paymentModal(id, state, close) {
  const o = orderById(state, id);
  if (!o) return { title: 'Not found', body: null };
  const link = upiLink(state, o);
  const copy = () => {
    if (navigator.clipboard) navigator.clipboard.writeText(link).catch(() => {});
  };
  return {
    title: 'Payment link · ' + o.id,
    body: (
      <>
        <div className="kv">
          <div><span>Customer</span><b>{o.cust}</b></div>
          <div><span>Amount</span><b>{inr(o.amount)}</b></div>
          <div><span>Due</span><b>{fmt(addDays(15, o.date))}</b></div>
          <div><span>Product</span><b>{o.product}</b></div>
        </div>
        <label className="field">UPI deep link (paste into WhatsApp / SMS)
          <div className="linkbox">
            <input readOnly value={link} aria-label="UPI link" onFocus={(e) => e.target.select()} />
            <button className="btn p" onClick={copy}>Copy</button>
          </div>
        </label>
        <div className="muted sm">
          The customer taps this on a phone with any UPI app to pay {inr(o.amount)} to <b>{state.upiName}</b> ({state.upiId}).
          Auto-reconciliation needs the payment gateway or bank webhook (not in this demo).
        </div>
      </>
    ),
    foot: <><a className="btn" href={link}>Open in UPI app</a><button className="btn" onClick={close}>Close</button></>,
  };
}

export { enqById, custById, orderById, STEPS, isOpen };
