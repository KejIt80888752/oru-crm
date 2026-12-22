import React, { useEffect, useRef, useState } from 'react';
import { NAV, ROLES } from '../data.js';
import { canSee, me, scopeEnq } from '../access.js';
import { isDue } from '../utils.js';
import { useStore } from '../store.jsx';

/* Top menu bar: grouped drop-down menus + user menu (reset demo, sign out). */
export default function Menubar({ route }) {
  const { state, dispatch } = useStore();
  const [open, setOpen] = useState(null); // group name, or 'user'
  const ref = useRef(null);

  useEffect(() => {
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(null); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(null); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const groups = [...new Set(NAV.map((n) => n.g))]
    .map((g) => ({ g, items: NAV.filter((n) => n.g === g && canSee(state, n.m)) }))
    .filter((x) => x.items.length);
  const badge = scopeEnq(state, 'followups').filter(isDue).length;
  const p = me(state);

  const itemClass = (m) => 'mb-item' + (route === m ? ' on' : '');
  const linkBadge = (m) => (m === 'followups' && badge > 0 ? <span className="cnt">{badge}</span> : null);

  return (
    <header className="menubar" ref={ref}>
      <a href="#dashboard" className="mb-brand">
        <span className="logo sm">O</span>
        <b>Oru CRM</b>
      </a>

      <nav className="mb-menus" aria-label="Main menu">
        {groups.map(({ g, items }) => {
          // A single-item group (Overview → Dashboard) is shown as a plain link.
          if (items.length === 1 && g === 'Overview') {
            const n = items[0];
            return <a key={n.m} href={'#' + n.m} className={'mb-link' + (route === n.m ? ' on' : '')}>{n.label}</a>;
          }
          const active = items.some((i) => i.m === route);
          return (
            <div className="mb-dd" key={g}>
              <button
                className={'mb-link' + (active ? ' on' : '')}
                aria-haspopup="menu"
                aria-expanded={open === g}
                onClick={() => setOpen(open === g ? null : g)}
              >
                {g} <span className="caret">▾</span>
              </button>
              {open === g && (
                <div className="mb-menu" role="menu">
                  {items.map((n) => (
                    <a key={n.m} href={'#' + n.m} role="menuitem" className={itemClass(n.m)} onClick={() => setOpen(null)}>
                      <i>{n.i}</i>{n.label}{linkBadge(n.m)}
                    </a>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="mb-dd mb-user">
        <button className="mb-link" aria-haspopup="menu" aria-expanded={open === 'user'} onClick={() => setOpen(open === 'user' ? null : 'user')}>
          <span className="av sm">{p.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>
          <span className="mb-name">{p.name.split(' ')[0]}</span> <span className="caret">▾</span>
        </button>
        {open === 'user' && (
          <div className="mb-menu right" role="menu">
            <div className="mb-who"><b>{p.name}</b><span>{ROLES[p.role]} · {p.dept}</span></div>
            <button className="mb-item" role="menuitem" onClick={() => {
              setOpen(null);
              if (window.confirm('Reset all demo data to the starting sample?')) dispatch({ type: 'RESET' });
            }}>Reset demo data</button>
            <button className="mb-item danger" role="menuitem" onClick={() => { setOpen(null); dispatch({ type: 'LOGOUT' }); }}>Sign out</button>
          </div>
        )}
      </div>
    </header>
  );
}
