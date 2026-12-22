import React from 'react';
import { REGIONS, PRODUCTS, STAGES, PRICE } from '../data.js';
import { scopeEnq, scopeCust, lvl, canTouch, canSee, me } from '../access.js';
import { isOpen, isDue, addDays, fmt, fmtLong, since, inr, TODAY } from '../utils.js';
import { useStore } from '../store.jsx';
import { Kpi, Bars, Empty } from '../components/ui.jsx';

export default function Dashboard() {
  const { state, dispatch } = useStore();
  const enq = scopeEnq(state, 'dashboard');
  const open = enq.filter(isOpen);
  const due = enq.filter(isDue).sort((a, b) => a.nextFollowUp.localeCompare(b.nextFollowUp));
  const pool = lvl(state, 'enquiries') === 'full' ? state.enquiries : enq;
  const unassigned = pool.filter((e) => !e.assignee && isOpen(e)).length;
  const unpaid = state.orders.filter((o) => !o.steps.Accounts);
  const outstanding = unpaid.reduce((s, o) => s + o.amount, 0);
  const overdueAmt = unpaid.filter((o) => addDays(15, o.date) < TODAY()).reduce((s, o) => s + o.amount, 0);
  const inprog = state.orders.filter((o) => !Object.values(o.steps).every(Boolean)).length;
  const wb = scopeCust(state).filter((c) => since(c.last) >= state.winbackDays).length;
  const hr = new Date().getHours();
  const greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';

  const byStage = STAGES.map((s) => ({ l: s, v: enq.filter((e) => e.stage === s).length }));
  const byProd = PRODUCTS.map((p) => {
    const v = state.orders.filter((o) => o.product === p).reduce((s, o) => s + o.amount, 0);
    return { l: p, v, f: inr(v) };
  });
  const byReg = REGIONS.map((r) => ({ l: r, v: enq.filter((e) => e.region === r).length }));

  return (
    <>
      <div className="hello">
        <div>
          <h2>{greet}, {me(state).name.split(' ')[0]}</h2>
          <p>{fmtLong(TODAY())} · {open.length} open enquiries in your view</p>
        </div>
        <div className="right">
          {lvl(state, 'enquiries') !== 'none' && (
            <button className="btn p" onClick={() => dispatch({ type: 'UI', key: 'modal', value: { k: 'new' } })}>+ New enquiry</button>
          )}
          {canSee(state, 'followups') && <a className="btn" href="#followups">Today's follow-ups</a>}
        </div>
      </div>

      <div className="grid g4">
        <Kpi label="Open enquiries" value={open.length} sub={`${enq.length} in your view`} />
        <Kpi label="Unassigned" value={unassigned} sub="Waiting for auto-assign" tone="warn" />
        <Kpi label="Follow-ups due" value={due.length} sub="Today or overdue" tone="bad" />
        <Kpi label="Orders in progress" value={inprog} sub="Across departments" tone="info" />
        <Kpi label="Outstanding" value={inr(outstanding)} sub={`${inr(overdueAmt)} past due`} tone="purple" />
        <Kpi label="Win-back list" value={wb} sub={`No purchase in ${state.winbackDays}+ days`} tone="ok" />
      </div>

      <div className="grid g2" style={{ marginTop: 18 }}>
        <div className="card">
          <div className="ch">
            <h3>Follow-ups due</h3>
            <span className="chip bad">{due.length}</span>
            <div className="grow" />
            {canSee(state, 'followups') && <a className="btn sm" href="#followups">Open queue</a>}
          </div>
          <div className="cb">
            {due.length
              ? due.slice(0, 6).map((e) => (
                <div className="rowline" key={e.id}>
                  <div className="grow">
                    <b>{e.name}</b>
                    <div className="muted sm">{e.product} · attempt {e.attempts + 1}/{state.sequence.length} · {state.sequence[e.attempts] ? state.sequence[e.attempts].ch : ''}</div>
                  </div>
                  {canTouch(state, 'followups', e) && (
                    <button className="btn sm ok" onClick={() => dispatch({ type: 'ATTEMPT', id: e.id, res: 'connected' })}>Connected</button>
                  )}
                </div>
              ))
              : <Empty>Nothing due right now</Empty>}
          </div>
        </div>
        <div className="card"><div className="ch"><h3>Pipeline</h3></div><div className="cb"><Bars items={byStage} /></div></div>
        <div className="card"><div className="ch"><h3>Sales by product</h3><span className="muted sm">All orders</span></div><div className="cb"><Bars items={byProd} /></div></div>
        <div className="card"><div className="ch"><h3>Enquiries by region</h3></div><div className="cb"><Bars items={byReg} /></div></div>
      </div>

      <div className="card" style={{ marginTop: 18 }}>
        <div className="ch"><h3>Recent activity</h3></div>
        <div className="cb">
          {state.activity.slice(0, 7).map((a, i) => (
            <div className="rowline" key={i}>
              <span className="muted sm" style={{ width: 46 }}>{a.t}</span>
              <div className="grow"><b className="sm">{a.who}</b> <span className="sm">{a.text}</span></div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export { PRICE, fmt };
