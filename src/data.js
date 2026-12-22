// Static configuration and reference data for the Oru CRM demo.

export const PRICE = {
  'Water Purifier': 18999,
  'Air Purifier': 14999,
  'Solar Inverter': 42999,
  'Home Battery': 68999,
  'Filter Cartridge': 1299,
  'AMC Plan': 2499,
};
export const PRODUCTS = Object.keys(PRICE);
export const REGIONS = ['Chennai', 'Coimbatore', 'Madurai', 'Bengaluru'];
export const SOURCES = ['Website', 'Walk-in', 'Facebook Ads', 'Referral', 'Phone call', 'Cross-sell'];
export const STAGES = ['New', 'Contacted', 'Interested', 'Quote', 'Won', 'Lost'];
export const STAGE_TONE = { New: 'info', Contacted: 'brand', Interested: 'warn', Quote: 'purple', Won: 'ok', Lost: 'bad' };
export const STEPS = [
  { d: 'Sales', l: 'Order confirmed' },
  { d: 'Warehouse', l: 'Packed' },
  { d: 'Dispatch', l: 'Shipped' },
  { d: 'Installation', l: 'Installed' },
  { d: 'Accounts', l: 'Payment cleared' },
];
export const CHANNELS = ['Call', 'WhatsApp', 'SMS', 'Email'];
export const RELATED = {
  'Water Purifier': ['Filter Cartridge', 'AMC Plan'],
  'Air Purifier': ['Filter Cartridge', 'AMC Plan'],
  'Solar Inverter': ['Home Battery', 'AMC Plan'],
  'Home Battery': ['Solar Inverter', 'AMC Plan'],
  'Filter Cartridge': ['AMC Plan'],
  'AMC Plan': ['Filter Cartridge'],
};
export const ROLES = {
  admin: 'Admin',
  manager: 'Sales Manager',
  agent: 'Sales Agent',
  field: 'Field Agent (mobile)',
  warehouse: 'Warehouse',
  accounts: 'Accounts',
};
export const RK = ['admin', 'manager', 'agent', 'field', 'warehouse', 'accounts'];
export const PERSONAS = [
  { id: 'p_admin', name: 'Ramesh Kumar', role: 'admin', dept: 'Management', agentId: null },
  { id: 'p_mgr', name: 'Divya Sundar', role: 'manager', dept: 'Sales', agentId: null },
  { id: 'p_agent', name: 'Priya Raman', role: 'agent', dept: 'Sales', agentId: 'a1' },
  { id: 'p_field', name: 'Arun Kumar', role: 'field', dept: 'Installation', agentId: 'a2' },
  { id: 'p_wh', name: 'Murugan P', role: 'warehouse', dept: 'Warehouse', agentId: null },
  { id: 'p_acc', name: 'Lakshmi V', role: 'accounts', dept: 'Accounts', agentId: null },
];
export const MODULES = [
  ['dashboard', 'Dashboard'],
  ['enquiries', 'Enquiries'],
  ['pipeline', 'Sales pipeline'],
  ['customers', 'Customers & cross-sell'],
  ['followups', 'Follow-up sequence'],
  ['orders', 'Orders (dept status)'],
  ['payments', 'Payments & UPI'],
  ['winback', 'Win-back reminders'],
  ['rules', 'Auto-assign rules'],
  ['team', 'Team & access'],
];
export const LEVELS = { full: 'Full', own: 'Own only', view: 'View only', none: 'No access' };
export const LEVEL_TONE = { full: 'ok', own: 'info', view: 'warn', none: 'bad' };
export const DEFAULT_ACCESS = {
  dashboard: { admin: 'full', manager: 'full', agent: 'own', field: 'own', warehouse: 'view', accounts: 'view' },
  enquiries: { admin: 'full', manager: 'full', agent: 'own', field: 'own', warehouse: 'none', accounts: 'none' },
  pipeline: { admin: 'full', manager: 'full', agent: 'own', field: 'none', warehouse: 'none', accounts: 'none' },
  customers: { admin: 'full', manager: 'full', agent: 'own', field: 'own', warehouse: 'none', accounts: 'view' },
  followups: { admin: 'full', manager: 'full', agent: 'own', field: 'own', warehouse: 'none', accounts: 'none' },
  orders: { admin: 'full', manager: 'full', agent: 'view', field: 'own', warehouse: 'own', accounts: 'own' },
  payments: { admin: 'full', manager: 'view', agent: 'none', field: 'none', warehouse: 'none', accounts: 'full' },
  winback: { admin: 'full', manager: 'full', agent: 'own', field: 'none', warehouse: 'none', accounts: 'none' },
  rules: { admin: 'full', manager: 'view', agent: 'none', field: 'none', warehouse: 'none', accounts: 'none' },
  team: { admin: 'full', manager: 'view', agent: 'none', field: 'none', warehouse: 'none', accounts: 'none' },
};
export const AGENTS = [
  { id: 'a1', name: 'Priya Raman', region: 'Chennai', products: ['Water Purifier', 'Air Purifier', 'Filter Cartridge', 'AMC Plan'] },
  { id: 'a2', name: 'Arun Kumar', region: 'Coimbatore', products: ['Solar Inverter', 'Home Battery', 'AMC Plan'] },
  { id: 'a3', name: 'Meena T', region: 'Madurai', products: ['Water Purifier', 'Air Purifier', 'Solar Inverter', 'Filter Cartridge'] },
  { id: 'a4', name: 'Vignesh S', region: 'Bengaluru', products: ['Home Battery', 'Solar Inverter', 'Air Purifier', 'Water Purifier'] },
];
export const RULES0 = [
  { id: 'r1', name: 'Home battery enquiries → Arun (solar desk)', product: 'Home Battery', region: 'Any', target: 'a2', enabled: true },
  { id: 'r2', name: 'Chennai water purifier → Priya', product: 'Water Purifier', region: 'Chennai', target: 'a1', enabled: true },
  { id: 'r3', name: 'Everything else → least-loaded agent in region', product: 'Any', region: 'Any', target: 'pool', enabled: true },
];
export const NAMES = [
  'Lakshmi Narayanan', 'Suresh Babu', 'Kavitha R', 'Mohammed Rafi', 'Anitha Selvam', 'Ganesh Moorthy',
  'Deepa Krishnan', 'Senthil Kumar', 'Revathi A', 'Imran Khan', 'Sathish M', 'Pavithra G', 'Ravi Shankar',
  'Nithya P', 'Ajay Menon', 'Shalini V', 'Prakash J', 'Hema Latha', 'Gokul R', 'Sudha Rani', 'Vijay Anand',
  'Meenakshi S', 'Karthik B', 'Jaya Prakash', 'Farhana B', 'Dinesh Raj', 'Sowmya N', 'Balaji T', 'Geetha M', 'Naveen K',
];
export const WIN_TPL =
  'Hi {name}, it has been {days} days since your {product} with Oru. Reply to re-order or book a free check-up this week — loyal customers get 10% off.';
export const DEFAULT_SEQUENCE = [
  { ch: 'Call', gap: 0 },
  { ch: 'WhatsApp', gap: 1 },
  { ch: 'Call', gap: 2 },
  { ch: 'Email', gap: 4 },
  { ch: 'WhatsApp', gap: 7 },
];
export const NAV = [
  { m: 'dashboard', label: 'Dashboard', s: 'Home', i: '◧', g: 'Overview' },
  { m: 'enquiries', label: 'Enquiries', s: 'Enquiries', i: '✉', g: 'Sales' },
  { m: 'pipeline', label: 'Sales pipeline', s: 'Pipeline', i: '▤', g: 'Sales' },
  { m: 'customers', label: 'Customers', s: 'Customers', i: '☺', g: 'Sales' },
  { m: 'followups', label: 'Follow-ups', s: 'Follow-up', i: '⏱', g: 'Sales' },
  { m: 'orders', label: 'Orders', s: 'Orders', i: '▣', g: 'Operations' },
  { m: 'payments', label: 'Payments & UPI', s: 'Payments', i: '₹', g: 'Operations' },
  { m: 'winback', label: 'Win-back', s: 'Win-back', i: '↺', g: 'Operations' },
  { m: 'rules', label: 'Auto-assign rules', s: 'Rules', i: '⚙', g: 'Admin' },
  { m: 'team', label: 'Team & access', s: 'Team', i: '⚑', g: 'Admin' },
];
export const TITLE = {
  dashboard: 'Dashboard',
  enquiries: 'Enquiries',
  pipeline: 'Sales pipeline',
  customers: 'Customers',
  followups: 'Follow-ups',
  orders: 'Orders',
  payments: 'Payments & UPI',
  winback: 'Win-back reminders',
  rules: 'Auto-assign rules',
  team: 'Team & access',
};
