# Oru CRM — Software Demo (React)

Live demo: https://kejit80888752.github.io/oru-crm/

A React (Vite) demo of a sales CRM covering:

1. **Auto-assignment** of enquiries by product and region (Rules page, with a simulator).
2. **Follow-up sequence** with configurable channels, gap days and max attempts.
3. **Mobile-friendly UI** (bottom navigation on phones) and **role-based access** (Team & access).
4. **Order status by department** (Sales → Warehouse → Dispatch → Installation → Accounts).
5. **Win-back reminders** for customers inactive for N days.
6. **Payment reminders** with UPI deep links.
7. **Cross-sell suggestions** per customer.

All data is sample data kept in the browser (`localStorage`). Use **Reset demo** in the sidebar to restore it.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Deploy

Pushes to `main` build and deploy to GitHub Pages through `.github/workflows/deploy.yml`.
The Vite `base` is `/oru-crm/` (see `vite.config.js`); change it if the repository name changes.

## Not in this demo

- Real payment gateway / UPI reconciliation
- WhatsApp / SMS / Email sending
- Backend, real database, real logins (the "Viewing as" switcher simulates roles)
- Final access levels for field agents — still to be confirmed.
