import React from 'react';
import { STAGE_TONE } from '../data.js';

const KPI_COLOR = { '': 'var(--brand)', warn: 'var(--warn)', bad: 'var(--bad)', info: 'var(--info)', purple: 'var(--purple)', ok: 'var(--ok)' };

export function Kpi({ label, value, sub, tone = '' }) {
  return (
    <div className="kpi" style={{ '--c': KPI_COLOR[tone] }}>
      <span>{label}</span>
      <b>{value}</b>
      <small>{sub}</small>
    </div>
  );
}

export function StageChip({ stage }) {
  return <span className={'chip ' + (STAGE_TONE[stage] || '')}>{stage}</span>;
}

export function Bars({ items }) {
  const max = Math.max(1, ...items.map((i) => i.v));
  return items.map((i) => (
    <div className="bar-row" key={i.l}>
      <span>{i.l}</span>
      <div className="bar"><i style={{ width: `${((i.v / max) * 100).toFixed(0)}%` }} /></div>
      <b>{i.f || i.v}</b>
    </div>
  ));
}

export function Empty({ children, big }) {
  return <div className={'empty' + (big ? ' big' : '')}>{children}</div>;
}
