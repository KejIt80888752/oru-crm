import React, { useEffect, useState } from 'react';
import { useStore } from './store.jsx';
import { NAV, TITLE, ROLES } from './data.js';
import { canSee, me } from './access.js';
import { initials } from './utils.js';
import Login from './components/Login.jsx';
import Menubar from './components/Menubar.jsx';
import { BottomNav, Toasts, ModalHost } from './components/Shell.jsx';
import Dashboard from './pages/Dashboard.jsx';
import { Enquiries, Pipeline, Customers, FollowUps } from './pages/Sales.jsx';
import { Orders, Payments, WinBack } from './pages/Ops.jsx';
import { Rules, Team } from './pages/Admin.jsx';

const PAGES = {
  dashboard: Dashboard,
  enquiries: Enquiries,
  pipeline: Pipeline,
  customers: Customers,
  followups: FollowUps,
  orders: Orders,
  payments: Payments,
  winback: WinBack,
  rules: Rules,
  team: Team,
};
const KEYS = NAV.map((n) => n.m);
const SEARCHABLE = ['enquiries', 'customers', 'orders'];

function useHash() {
  const [hash, setHash] = useState(() => location.hash.replace('#', ''));
  useEffect(() => {
    const on = () => setHash(location.hash.replace('#', ''));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return hash;
}

export default function App() {
  const { state, dispatch } = useStore();
  const hash = useHash();

  // The URL hash if this user can see it, otherwise their first allowed module.
  const allowed = KEYS.filter((k) => canSee(state, k));
  const route = allowed.includes(hash) ? hash : allowed[0] || 'none';

  useEffect(() => {
    if (state.loggedIn && route !== hash && route !== 'none') history.replaceState(null, '', '#' + route);
  }, [route, hash, state.loggedIn]);

  useEffect(() => {
    dispatch({ type: 'UI', key: 'modal', value: null }); // close modals on navigation
  }, [route]); // eslint-disable-line react-hooks/exhaustive-deps

  // All hooks are called above, so this early return never changes hook order.
  if (!state.loggedIn) return <Login />;

  const p = me(state);
  const Page = PAGES[route];
  const searchable = SEARCHABLE.includes(route);

  return (
    <div className="shell">
      <Menubar route={route} />
      <div className="main">
        <header className="top">
          <div>
            <h1>{TITLE[route] || 'No access'}</h1>
            <div className="sub">{ROLES[p.role]} · {p.dept}</div>
          </div>
          <label className="search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              aria-label="Search"
              placeholder={searchable ? `Search ${TITLE[route].toLowerCase()}…` : 'Search opens on list pages'}
              disabled={!searchable}
              value={state.ui.q}
              onChange={(e) => dispatch({ type: 'UI', key: 'q', value: e.target.value })}
            />
          </label>
          <div className="me">
            <span className="av">{initials(p.name)}</span>
            <div><b>{p.name}</b><span>{ROLES[p.role]}</span></div>
          </div>
        </header>
        <main className="content">
          {Page ? <Page /> : <div className="empty big">Your role has no modules enabled. Ask an admin to review Team &amp; access.</div>}
        </main>
      </div>
      <BottomNav route={route} state={state} />
      <ModalHost />
      <Toasts />
    </div>
  );
}
