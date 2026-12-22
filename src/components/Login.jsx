import React, { useState } from 'react';
import { PERSONAS, ROLES } from '../data.js';
import { useStore } from '../store.jsx';

// Demo-only sign-in. Usernames are the first name in lower case; one shared demo password.
// This is NOT real authentication: nothing leaves the browser and the password is visible here on purpose.
export const DEMO_PASSWORD = 'demo123';
export const usernameOf = (p) => p.name.split(' ')[0].toLowerCase();

export default function Login() {
  const { dispatch } = useStore();
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [err, setErr] = useState('');

  const signIn = (p) => dispatch({ type: 'LOGIN', id: p.id });

  const submit = (e) => {
    e.preventDefault();
    const p = PERSONAS.find((x) => usernameOf(x) === user.trim().toLowerCase());
    if (!p || pass !== DEMO_PASSWORD) {
      setErr('Username or password is wrong. Use one of the demo accounts below.');
      return;
    }
    setErr('');
    signIn(p);
  };

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="login-brand">
          <div className="logo">O</div>
          <div><b>Oru CRM</b><span>Sales · Service · Operations</span></div>
        </div>
        <h1>Sign in</h1>
        <p className="muted">Demo workspace. Pick an account to see how each role sees the CRM.</p>

        <form onSubmit={submit} className="login-form">
          <label className="field">Username
            <input value={user} onChange={(e) => setUser(e.target.value)} autoComplete="username" placeholder="e.g. priya" required />
          </label>
          <label className="field">Password
            <input type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="current-password" placeholder="demo123" required />
          </label>
          {err && <div className="login-err" role="alert">{err}</div>}
          <button className="btn p login-submit" type="submit">Sign in</button>
        </form>

        <div className="login-divider"><span>or sign in as a demo user</span></div>
        <div className="acct-grid">
          {PERSONAS.map((p) => (
            <button key={p.id} className="acct" onClick={() => signIn(p)}>
              <span className="av">{p.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>
              <span><b>{p.name}</b><small>{ROLES[p.role]}</small></span>
            </button>
          ))}
        </div>
        <p className="muted sm login-foot">Demo password for every account: <code>{DEMO_PASSWORD}</code></p>
      </div>
    </div>
  );
}
