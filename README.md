# Arkan ERP

Test version of the ERP for Arkan Business Center, Sharjah: units and Ejari desks, contracts and renewals, alerts, clients, accounting, and staff. English and Arabic.

**Test link:** https://ahmedfathy6440-pixel.github.io/arkan-erp/

Everything runs in the browser. There is no server and nothing to install. Each person has their own copy of the demo data in their own browser.

## Demo logins

The password for all of them is `demo123`. On the login screen, one click on an account signs you in.

| Role | Email | Can do |
|---|---|---|
| Owner | owner@demo | Everything |
| Center manager | manager@demo | Units, clients, contracts, alerts, reports, attendance, leave approval |
| Accountant | accounts@demo | Invoices, payments, cheques, expenses, reports, payroll |
| Receptionist | reception@demo | Clients, new contracts and renewals, alerts, staff check-in |
| Employee | staff@demo | Own check-in, leave and payslips |

## Run it on your computer

Needs Node 20 or newer.

```
npm install
npm run dev
```

## Check it

```
npm test              business rules, demo data and ledger
npm run check:i18n    finds text without Arabic
npm run build
npm run preview       then, in a second terminal:
npm run e2e           the 14 acceptance tests, in Microsoft Edge
```

Set `BROWSER_CHANNEL=chrome` to use Chrome instead.

## Publish

`npm run build` creates the `dist` folder, which works on any static host. For this link: `bash scripts/deploy.sh` builds and pushes `dist` to the `gh-pages` branch. For Vercel or Netlify use build command `npm run build` and output folder `dist`.

## Where things are

| Folder | What it holds |
|---|---|
| `src/api/types.ts` | Data model |
| `src/api/ops.ts` | Every change to data, with its rules |
| `src/api/engine.ts` | Everything calculated: statuses, balances, alerts, reports |
| `src/api/store.ts` | Where data is saved. Swap this file for a backend in v2 |
| `src/api/seed.ts` | Demo data |
| `src/pages`, `src/ui` | Screens and shared components |
| `src/i18n/ar.ts` | Arabic text |
| `brand` | Logo and colour tokens |

## Version 2

1. Real backend and shared data for the whole team (Supabase, or the existing Zed ERP backend)
2. Real sign-in, with permissions enforced on the server
3. Automatic WhatsApp and email reminders
4. Online payments
5. File storage in the cloud, with backups
6. Spreading a yearly rent over its months in the profit and loss report
