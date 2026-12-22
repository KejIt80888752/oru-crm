import React, { useEffect } from 'react';
import { NAV } from '../data.js';
import { canSee } from '../access.js';
import { useStore } from '../store.jsx';
import { renderModal } from './Modals.jsx';

export function BottomNav({ route, state }) {
  return (
    <nav className="bnav" aria-label="Mobile navigation">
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
