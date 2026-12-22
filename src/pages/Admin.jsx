import React, { useState } from 'react';
import { PRODUCTS, REGIONS, PERSONAS, ROLES, RK, MODULES, LEVELS, LEVEL_TONE } from '../data.js';
import { lvl, canSee } from '../access.js';
import { pickAssignment, agentName } from '../engine.js';
import { initials } from '../utils.js';
import { useStore } from '../store.jsx';
import { Empty } from '../components/ui.jsx';

/* ---------- Auto-assign rules (requirement 1) ---------- */
export function Rules() {
  const { state, dispatch } = useStore();
  if (!canSee(state, 'rules')) return <Empty big>Only Admin and Managers can see auto-assign rules.</Empty>;
  const edit = lvl(state, 'rules') === 'full';
  return (
    <div className="grid g2">
      <div className="card">
        <div className="ch"><h3>Rules (top → bottom)</h3><div className="grow" /><span className="muted sm">First match wins</span></div>
        <div className="cb">
          {state.rules.map((r, i) => (
            <div className="rowline" key={r.id} style={{ padding: '12px 0' }}>
              <span className="chip brand">#{i + 1}</span>
              <div className="grow">
                <b>{r.name}</b>
                <div className="muted sm">Product: {r.product} · Region: {r.region} · Assign: {r.target === 'pool' ? 'least-loaded pool' : agentName(state, r.target)}</div>
              </div>
              <div className="right">
                {edit && <>
                  <button className="btn sm" disabled={i === 0} onClick={() => dispatch({ type: 'RULE_MOVE', id: r.id, dir: -1 })}>↑</button>
                  <button className="btn sm" disabled={i === state.rules.length - 1} onClick={() => dispatch({ type: 'RULE_MOVE', id: r.id, dir: 1 })}>↓</button>
                </>}
                <button className={'btn sm ' + (r.enabled ? 'ok' : '')} disabled={!edit} onClick={() => dispatch({ type: 'RULE_TOGGLE', id: r.id })}>{r.enabled ? 'On' : 'Off'}</button>
                {edit && <button className="btn sm bad" onClick={() => dispatch({ type: 'RULE_DEL', id: r.id })}>Delete</button>}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div>
        <div className="card" style={{ marginBottom: 18 }}>
          <div className="ch"><h3>How assignment works</h3></div>
          <div className="cb" style={{ fontSize: 13.5 }}>
            <div className="rowline"><span className="chip brand">1</span> A matching rule assigns the enquiry to a named agent, or to the pool.</div>
            <div className="rowline"><span className="chip brand">2</span> Pool = least-loaded open-enquiry agent with the product skill in that region.</div>
            <div className="rowline"><span className="chip brand">3</span> No agent free → the enquiry waits in the Unassigned queue for a manager.</div>
          </div>
        </div>
        {edit && (
          <div className="card" style={{ marginBottom: 18 }}>
            <div className="ch"><h3>Add a rule</h3></div>
            <div className="cb"><RuleForm /></div>
          </div>
        )}
        <div className="card"><div className="ch"><h3>Simulator</h3><span className="muted sm">Test before you save</span></div>
          <div className="cb"><Simulator /></div>
        </div>
      </div>
    </div>
  );
}

function RuleForm() {
  const { state, dispatch } = useStore();
  const submit = (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    if (!d.name || !d.name.trim()) return;
    dispatch({ type: 'RULE_ADD', rule: { name: d.name.trim(), product: d.product, region: d.region, target: d.target } });
    e.currentTarget.reset();
  };
  return (
    <form className="form2" onSubmit={submit}>
      <label className="field full">Rule name<input name="name" required maxLength={70} placeholder="e.g. Coimbatore solar → Arun" /></label>
      <label className="field">If product<select name="product">{['Any', ...PRODUCTS].map((p) => <option key={p}>{p}</option>)}</select></label>
      <label className="field">And region<select name="region">{['Any', ...REGIONS].map((r) => <option key={r}>{r}</option>)}</select></label>
      <label className="field full">Then assign to
        <select name="target">
          {state.agents.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.region})</option>)}
          <option value="pool">Pool — least-loaded agent with the product skill in that region</option>
        </select>
      </label>
      <div className="full right" style={{ justifyContent: 'flex-end' }}><button className="btn p">Add rule</button></div>
    </form>
  );
}

function Simulator() {
  const { state } = useStore();
  const [product, setProduct] = useState(PRODUCTS[0]);
  const [region, setRegion] = useState(REGIONS[0]);
  const r = pickAssignment(state, product, region, state.enquiries);
  return (
    <>
      <div className="form2">
        <label className="field">Product<select value={product} onChange={(e) => setProduct(e.target.value)}>{PRODUCTS.map((p) => <option key={p}>{p}</option>)}</select></label>
        <label className="field">Region<select value={region} onChange={(e) => setRegion(e.target.value)}>{REGIONS.map((x) => <option key={x}>{x}</option>)}</select></label>
      </div>
      <div className="preview">
        {r.agentId
          ? <>Would be auto-assigned to <b>{agentName(state, r.agentId)}</b> <span className="muted">via rule “{r.rule}”</span></>
          : <>No agent available — goes to the <b>unassigned queue</b></>}
      </div>
    </>
  );
}

/* ---------- Team & access (requirement 3: role-based, mobile-ready) ---------- */
export function Team() {
  const { state, dispatch } = useStore();
  if (!canSee(state, 'team')) return <Empty big>Only Admin can manage team and access.</Empty>;
  const edit = lvl(state, 'team') === 'full';
  return (
    <>
      <div className="note">
        <b>Draft access levels.</b> Mobile access for field agents and the limited-access levels still need to be confirmed with Bhaviya before go-live.
        {edit ? ' Change any cell below to see navigation and data scope update live.' : ' Only Admin can change these.'}
      </div>
      <div className="grid g4" style={{ marginBottom: 18 }}>
        {PERSONAS.map((p) => (
          <div className="card persona" key={p.id}>
            <span className="av">{initials(p.name)}</span>
            <div><b>{p.name}</b><div className="muted sm">{ROLES[p.role]} · {p.dept}{p.agentId ? ' · ' + agentName(state, p.agentId) : ''}</div></div>
          </div>
        ))}
      </div>
      <div className="matrix-wrap">
        <table className="matrix">
          <thead><tr><th>Module</th>{RK.map((r) => <th key={r}>{ROLES[r]}</th>)}</tr></thead>
          <tbody>
            {MODULES.map(([m, label]) => (
              <tr key={m}>
                <td><b>{label}</b></td>
                {RK.map((r) => (
                  <td key={r}>
                    {edit
                      ? <select value={state.access[m][r]} onChange={(e) => dispatch({ type: 'ACCESS', mod: m, role: r, level: e.target.value })}>
                        {Object.entries(LEVELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                      </select>
                      : <span className={'chip ' + LEVEL_TONE[state.access[m][r]]}>{LEVELS[state.access[m][r]]}</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="muted sm" style={{ marginTop: 12 }}>
        Own only = sees and acts on records assigned to them (or their department's steps for orders). View only = read-only.
      </div>
    </>
  );
}
