import React, { useEffect } from 'react';
import { NAV, PERSONAS, ROLES } from '../data.js';
import { canSee, scopeEnq } from '../access.js';
import { isDue, initials } from '../utils.js';
import { useStore } from '../store.jsx';
import { renderModal } from './Modals.jsx';

export function Sidebar({ route, state, dispatch }) {
  let group = '';
  const badge = scopeEnq(state, 'followups').filter(isDue).length;
  return (
    <aside className="side">
      <div className="brand">
        <div className="logo">O</div>
        <div><b>Oru CRM</b><span>Sales · Service · Operations</span></div>
      </div>
      <nav className="nav">
        {NAV.filter((n) => canSee(state, n.m)).map((n) => {
          const head = n.g !== group ? (group = n.g, <div className="grp" key={'g-' + n.g}>{n.g}</div>) : null;
          return (
            <React.Fragment key={n.m}>
              {head}
              <a href={'#' + n.m} className={route === n.m ? 'on' : ''} aria-current={route === n.m ? 'page' : undefined}>
                <i>{n.i}</i>{n.label}
                {n.m === 'followups' && badge > 0 && <span className="cnt">{badge}</span>}
              </a>
            </React.Fragment>
          );
        })}
      </nav>
      <div className="sidefoot">
        <label htmlFor="who">Viewing as</label>
        <select id="who" value={state.persona} onChange={(e) => dispatch({ type: 'PERSONA', id: e.target.value })}>
          {PERSONAS.map((x) => (
            <option key={x.id} value={x.id}>{x.name} — {ROLES[x.role]}</option>
          ))}
        </select>
        <div className="small">
          Demo data is saved in this browser.{' '}
          <button className="linkish" onClick={() => {
            if (window.confirm('Reset all demo data to the starting sample?')) dispatch({ type: 'RESET' });
          }}>Reset demo</button>
        </div>
      </div>
    </aside>
  );
}

export function BottomNav({ route, state }) {
  return (
    <nav className="bnav" aria-label="Main">
      {NAV.filter((n) => canSee(state, n.m)).map((n) => (
        <a key={n.m} href={'#' + n.m} className={route === n.m ? 'on' : ''}>
          <i>{n.i}</i>{n.s}
        </a>
      ))}
    </nav>
  );
}

export function Toasts() {
  const { state } = useStore();
  return (
    <div className="toasts" aria-live="polite">
      {state.toasts.map((t) => <ToastItem key={t.id} id={t.id} msg={t.msg} />)}
    </div>
  );
}
function ToastItem({ id, msg }) {
  const { dispatch } = useStore();
  useEffect(() => {
    const t = setTimeout(() => dispatch({ type: 'TOAST_DEL', id }), 3600);
    return () => clearTimeout(t);
  }, [id, dispatch]);
  return <div className="toast">{msg}</div>;
}

export function ModalHost() {
  const { state, dispatch } = useStore();
  const m = state.ui.modal;
  const close = () => dispatch({ type: 'UI', key: 'modal', value: null });
  useEffect(() => {
    if (!m) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [m]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!m) return null;
  const content = renderModal(m, state, dispatch, close);
  return (
    <div className="modalwrap open" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className={'modal ' + (content.wide ? 'wide' : '')} role="dialog" aria-modal="true" aria-label={content.title}>
        <div className="mh">
          <h3>{content.title}</h3>
          <button className="x" onClick={close} aria-label="Close">✕</button>
        </div>
        <div className="mb">{content.body}</div>
        {content.foot && <div className="mf">{content.foot}</div>}
      </div>
    </div>
  );
}

export { initials };
