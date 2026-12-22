import React from 'react';
import { STAGES, PRICE, CHANNELS } from '../data.js';
import { scopeEnq, scopeCust, lvl, canTouch, canSee } from '../access.js';
import { recommend, agentName } from '../engine.js';
import { isOpen, isDue, fmt, since, inr } from '../utils.js';
import { useStore } from '../store.jsx';
import { StageChip, Empty } from '../components/ui.jsx';

const openModal = (dispatch, k, id) => dispatch({ type: 'UI', key: 'modal', value: { k, id } });
const cols = (c) => ({ '--cols': c });

/* ---------- Enquiries (requirement 1) ---------- */
export function Enquiries() {
  const { state, dispatch } = useStore();
  const f = state.ui.enqF;
  const q = state.ui.q.trim().toLowerCase();
  const rows = scopeEnq(state, 'enquiries').filter((e) => {
    if (f === 'unassigned' && (e.assignee || !isOpen(e))) return false;
    if (f === 'open' && !isOpen(e)) return false;
    if (f === 'due' && !isDue(e)) return false;
    if (f === 'won' && e.stage !== 'Won') return false;
    if (f === 'lost' && e.stage !== 'Lost') return false;
    return !q || [e.name, e.phone, e.product, e.region].join(' ').toLowerCase().includes(q);
  });
  const filters = [['all', 'All'], ['unassigned', 'Unassigned'], ['open', 'Open'], ['due', 'Due today'], ['won', 'Won'], ['lost', 'Lost']];
  const canAssign = lvl(state, 'enquiries') === 'full';
  return (
    <>
      <div className="toolbar">
        <div className="chips">
          {filters.map(([k, l]) => (
            <button key={k} className={'pill ' + (f === k ? 'on' : '')} onClick={() => dispatch({ type: 'UI', key: 'enqF', value: k })}>{l}</button>
          ))}
        </div>
        <div className="grow" />
        {lvl(state, 'enquiries') !== 'none' && (
          <button className="btn p" onClick={() => dispatch({ type: 'UI', key: 'modal', value: { k: 'new' } })}>+ New enquiry</button>
        )}
      </div>
      <div className="tbl">
        <div className="tr th" style={cols('2fr 1.3fr 1.1fr 1.6fr 1.3fr auto')}>
          <div>Customer</div><div>Product</div><div>Stage</div><div>Assigned to</div><div>Follow-up</div><div />
        </div>
        {rows.length
          ? rows.map((e) => (
            <div className="tr" key={e.id} style={cols('2fr 1.3fr 1.1fr 1.6fr 1.3fr auto')}>
              <div>
                <button className="namebtn" onClick={() => openModal(dispatch, 'enq', e.id)}>{e.name}</button>
                <div className="muted sm">{e.phone} · {e.source}</div>
              </div>
              <div>{e.product}<div className="muted sm">{e.region}</div></div>
              <div><StageChip stage={e.stage} /></div>
              <div>
                {e.assignee
                  ? <><span className="av" style={{ width: 26, height: 26, fontSize: 11 }}>{agentName(state, e.assignee).split(' ').map((w) => w[0]).join('')}</span> {agentName(state, e.assignee)}<div className="muted sm">{e.rule}</div></>
                  : <span className="chip bad">Unassigned</span>}
              </div>
              <div>
                {isOpen(e) ? <>{e.attempts}/{state.sequence.length} attempts {isDue(e) && <span className="chip warn">Due</span>}</> : <span className="muted">Closed</span>}
                <div className="muted sm">{isOpen(e) && e.nextFollowUp ? 'Next ' + fmt(e.nextFollowUp) : ''}</div>
              </div>
              <div className="right">
                {!e.assignee && canAssign && isOpen(e) && (
                  <button className="btn sm p" onClick={() => dispatch({ type: 'ENQ_AUTO', id: e.id })}>Auto-assign</button>
                )}
              </div>
            </div>
          ))
          : <Empty big>No enquiries match this view.</Empty>}
      </div>
    </>
  );
}

/* ---------- Pipeline (drag & drop) ---------- */
export function Pipeline() {
  const { state, dispatch } = useStore();
  if (lvl(state, 'pipeline') === 'none') return <Empty big>No pipeline access for your role.</Empty>;
  const enq = scopeEnq(state, 'pipeline');
  const drop = (st, ev) => {
    ev.preventDefault();
    const id = ev.dataTransfer.getData('text/plain');
    if (id) dispatch({ type: 'ENQ_STAGE', id, stage: st });
  };
  return (
    <>
      <div className="muted sm" style={{ marginBottom: 12 }}>
        Drag cards between stages. Moving to <b>Won</b> creates an order and starts Warehouse packing.
      </div>
      <div className="kan">
        {STAGES.map((st) => {
          const items = enq.filter((e) => e.stage === st);
          const total = items.reduce((s, e) => s + PRICE[e.product], 0);
          return (
            <div
              className="col"
              key={st}
              onDragOver={(ev) => ev.preventDefault()}
              onDragEnter={(ev) => ev.currentTarget.classList.add('over')}
              onDragLeave={(ev) => ev.currentTarget.classList.remove('over')}
              onDrop={(ev) => { ev.currentTarget.classList.remove('over'); drop(st, ev); }}
            >
              <div className="colh"><StageChip stage={st} /><span className="muted sm">{items.length} · {inr(total)}</span></div>
              {items.map((e) => (
                <div
                  key={e.id}
                  className="kcard"
                  draggable={canTouch(state, 'pipeline', e)}
                  onDragStart={(ev) => ev.dataTransfer.setData('text/plain', e.id)}
                  onClick={() => openModal(dispatch, 'enq', e.id)}
                >
                  <b>{e.name}</b>
                  <div className="muted sm">{e.product} · {e.region}</div>
                  <div className="kf"><span>{e.assignee ? agentName(state, e.assignee) : 'Unassigned'}</span><span>{e.attempts}/{state.sequence.length}</span></div>
                </div>
              ))}
              {!items.length && <div className="empty">Drop here</div>}
            </div>
          );
        })}
      </div>
    </>
  );
}

/* ---------- Customers + Cross-sell (requirement 7) ---------- */
export function Customers() {
  const { state, dispatch } = useStore();
  if (!canSee(state, 'customers')) return <Empty big>No customer access for your role.</Empty>;
  const q = state.ui.q.trim().toLowerCase();
  const rows = scopeCust(state).filter((c) => !q || [c.name, c.phone, c.region, c.products.join(' ')].join(' ').toLowerCase().includes(q));
  const cross = state.ui.custTab === 'cross';
  const grid = '2fr 1fr 2fr 1.1fr 1.2fr auto';
  return (
    <>
      <div className="toolbar">
        <div className="chips">
          <button className={'pill ' + (!cross ? 'on' : '')} onClick={() => dispatch({ type: 'UI', key: 'custTab', value: 'all' })}>All customers</button>
          <button className={'pill ' + (cross ? 'on' : '')} onClick={() => dispatch({ type: 'UI', key: 'custTab', value: 'cross' })}>Cross-sell suggestions</button>
        </div>
      </div>
      <div className="tbl">
        {cross ? (
          <>
            <div className="tr th" style={cols('1.4fr 1.8fr 1.7fr auto')}><div>Customer</div><div>Owns</div><div>Suggested next</div><div /></div>
            {rows.map((c) => {
              const r = recommend(state, c)[0];
              if (!r) return null;
              return (
                <div className="tr" key={c.id} style={cols('1.4fr 1.8fr 1.7fr auto')}>
                  <div><button className="namebtn" onClick={() => openModal(dispatch, 'cust', c.id)}>{c.name}</button><div className="muted sm">{c.region}</div></div>
                  <div className="chips">{c.products.map((p) => <span key={p} className="chip">{p}</span>)}</div>
                  <div><b>{r.p}</b> <span className="muted sm">{inr(PRICE[r.p])}</span><div className="muted sm">{r.why}</div></div>
                  <div className="right">
                    <button className="btn sm p" disabled={lvl(state, 'enquiries') === 'none'}
                      onClick={() => dispatch({ type: 'OFFER', cid: c.id, product: r.p })}>Offer</button>
                  </div>
                </div>
              );
            })}
          </>
        ) : (
          <>
            <div className="tr th" style={cols(grid)}><div>Customer</div><div>Region</div><div>Products</div><div>Last purchase</div><div>Lifetime value</div><div /></div>
            {rows.map((c) => {
              const ltv = state.orders.filter((o) => o.cid === c.id).reduce((s, o) => s + o.amount, 0);
              return (
                <div className="tr" key={c.id} style={cols(grid)}>
                  <div><button className="namebtn" onClick={() => openModal(dispatch, 'cust', c.id)}>{c.name}</button><div className="muted sm">{c.phone}</div></div>
                  <div>{c.region}</div>
                  <div className="chips">{c.products.map((p) => <span key={p} className="chip">{p}</span>)}</div>
                  <div>{fmt(c.last)}<div className="muted sm">{since(c.last)} days ago</div></div>
                  <div><b>{inr(ltv)}</b></div>
                  <div className="right"><button className="btn sm" onClick={() => openModal(dispatch, 'cust', c.id)}>View</button></div>
                </div>
              );
            })}
          </>
        )}
        {!rows.length && <Empty big>No customers to show.</Empty>}
      </div>
    </>
  );
}

/* ---------- Follow-ups (requirement 2) ---------- */
export function FollowUps() {
  const { state, dispatch } = useStore();
  if (!canSee(state, 'followups')) return <Empty big>No follow-up access for your role.</Empty>;
  const full = lvl(state, 'followups') === 'full';
  const mine = scopeEnq(state, 'followups').filter(isOpen);
  const due = mine.filter(isDue).sort((a, b) => a.nextFollowUp.localeCompare(b.nextFollowUp));
  const later = mine.filter((e) => e.nextFollowUp && e.nextFollowUp > TODAY_STR()).sort((a, b) => a.nextFollowUp.localeCompare(b.nextFollowUp));
  const total = state.sequence.reduce((s, x) => s + x.gap, 0);

  return (
    <div className="grid g2">
      <div className="card">
        <div className="ch"><h3>Due today</h3><span className="chip bad">{due.length}</span><div className="grow" /><span className="muted sm">Works the queue in order</span></div>
        <div className="cb">
          {due.length
            ? due.map((e) => {
              const step = state.sequence[e.attempts];
              const late = e.nextFollowUp < TODAY_STR();
              const can = canTouch(state, 'followups', e) || full;
              return (
                <div className={'fcard ' + (late ? 'late' : '')} key={e.id}>
                  <div>
                    <button className="namebtn" onClick={() => openModal(dispatch, 'enq', e.id)}>{e.name}</button>
                    <div className="muted sm">{e.product} · {e.region} · {agentName(state, e.assignee) || 'Unassigned'}</div>
                  </div>
                  <div className="chips">
                    <span className="chip brand">Attempt {e.attempts + 1}/{state.sequence.length}</span>
                    {step && <span className="chip">{step.ch}</span>}
                    {late && <span className="chip bad">Overdue</span>}
                  </div>
                  <div className="right">
                    <button className="btn sm ok" disabled={!can} onClick={() => dispatch({ type: 'ATTEMPT', id: e.id, res: 'connected' })}>Connected</button>
                    <button className="btn sm" disabled={!can} onClick={() => dispatch({ type: 'ATTEMPT', id: e.id, res: 'noanswer' })}>No answer</button>
                  </div>
                </div>
              );
            })
            : <Empty>Nothing due right now. Nice work.</Empty>}
        </div>
        {later.length > 0 && (
          <div className="cb" style={{ borderTop: '1px solid var(--line)' }}>
            <div className="muted sm" style={{ textTransform: 'uppercase', letterSpacing: '.6px', margin: '6px 0 8px' }}>Upcoming</div>
            {later.slice(0, 8).map((e) => (
              <div className="rowline" key={e.id}>
                <span className="chip">{fmt(e.nextFollowUp)}</span>
                <button className="namebtn" onClick={() => openModal(dispatch, 'enq', e.id)}>{e.name}</button>
                <span className="muted sm">{e.product}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <div className="ch">
          <h3>Follow-up sequence</h3>
          <div className="grow" />
          {full && <button className="btn sm p" onClick={() => dispatch({ type: 'SEQ_ADD' })}>+ Add attempt</button>}
        </div>
        <div className="cb" style={{ paddingBottom: 6 }}>
          <div className="note" style={{ marginBottom: 12 }}>
            Max <b>{state.sequence.length}</b> attempts. After the last attempt with no answer, the enquiry moves to <b>Lost</b>. A connected call pauses the sequence.
          </div>
        </div>
        <div style={{ borderTop: '1px solid var(--line)' }}>
          {state.sequence.map((s, i) => (
            <div className="tr" key={i} style={cols('90px 1.2fr 1.6fr auto')}>
              <b>Attempt {i + 1}</b>
              <select className="inp" style={{ margin: 0 }} value={s.ch} disabled={!full}
                onChange={(e) => dispatch({ type: 'SEQ_SET', i, field: 'ch', value: e.target.value })}>
                {CHANNELS.map((c) => <option key={c}>{c}</option>)}
              </select>
              <div className="sm" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input className="inp" style={{ margin: 0, width: 84 }} type="number" min="0" value={s.gap} disabled={!full}
                  onChange={(e) => dispatch({ type: 'SEQ_SET', i, field: 'gap', value: Math.max(0, parseInt(e.target.value, 10) || 0) })} />
                <span className="muted">days after previous</span>
              </div>
              <div className="right">
                {full && state.sequence.length > 1 && <button className="btn sm bad" onClick={() => dispatch({ type: 'SEQ_DEL', i })}>Remove</button>}
              </div>
            </div>
          ))}
        </div>
        <div className="cb muted sm">Total duration: <b>{total} days</b> from first call to last attempt.</div>
      </div>
    </div>
  );
}

const TODAY_STR = () => new Date().toLocaleDateString('en-CA');
