# Arkan ERP

Test version of the ERP for Arkan Business Center, Sharjah: units and Ejari desks, contracts and renewals, alerts, clients, accounting, and staff. English and Arabic.

**Test link:** https://ahmedfathy6440-pixel.github.io/arkan-erp/

Everything runs in the browser. There is no server and nothing to install.

The system starts **empty**, ready for the center's real data. Everything is saved automatically in the browser of the person using it, and stays after closing or refreshing. It is not shared with other people or devices, and it is lost if that browser's data is cleared, so export a copy regularly from Settings, Language and data. Demo data for training can be loaded from the same page.

## Logins

The password for all of them is `demo123`. On the login screen, one click on an account signs you in. Change the emails and passwords in Settings, Users and roles.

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
node tests/excel-e2e.mjs   Excel upload and export between two devices
```

Set `BROWSER_CHANNEL=chrome` to use Chrome instead.

## Publish

`npm run build` creates the `dist` folder, which works on any static host. For this link: `bash scripts/deploy.sh` builds and pushes `dist` to the `gh-pages` branch. For Vercel or Netlify use build command `npm run build` and output folder `dist`.

## Private link with the center's data

The site is public, so real data is never published in the clear. `node scripts/encrypt-share.mjs private/center.json` encrypts an export, and `scripts/deploy.sh` publishes the encrypted file. The key exists only in the link it writes to `private/link.txt`. Anyone who has that link can read the data, so send it only to people who should see it. The `private` folder is ignored by git. Running the script again makes a new link and removes the old one at the next deploy.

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
3. Importing existing client and contract lists from Excel
4. Automatic WhatsApp and email reminders
5. Online payments
6. File storage in the cloud, with backups
7. Spreading a yearly rent over its months in the profit and loss report
