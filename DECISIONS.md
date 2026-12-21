# Decisions

Choices made while building version 1. Tell us which ones do not match how the center works.

## Brand and design
- There was no `/brand` folder. With the owner's approval, the logo, colours and fonts come from the existing Arkan ad set: midnight navy, cyan, gold, Montserrat and Cairo.
- The logo was cut out of an ad image. Replace it with an original file in Settings, Center profile.
- The whole system is navy, at the owner's request (15/12/2026). Printed documents stay white.
- Cyan is used on navy only. On white it is too pale to read, so a deeper cyan is used for links and buttons.
- `ui-ux-pro-max` was the only design skill used. Its generic blue palette and fonts were replaced by the brand.

## Data
- The system starts empty for real data (15/12/2026). Browsers that still had the earlier demo data clear it once, the first time they open the new version. Demo data can be loaded again from Settings, Language and data.
- The five logins and the center profile stay when data is cleared. The TRN and bank details start empty and are filled in Settings.
- Data is saved in each tester's browser. Two people do not see each other's changes. Use Export and Import to share.
- Roles are enforced in the browser only. This is a demo, not security. Do not enter real client data.
- Demo phone numbers start with +971 50 000, which should not reach anyone. Type your own number in the WhatsApp window to receive a message.
- The TRN, IBAN, bank and email of the center are demo values. The phone number is the one printed in the ads.

## Excel
- The owner can upload the center's own list, in Arabic or English. Columns are matched by name, and can be changed by hand before saving. Nothing is saved until the owner confirms, and an import can be undone until the page is left.
- One sheet can hold clients, desks and contracts. Missing clients and units are created. A contract with no desk number gets the next free desk.
- Dates are read day first. A contract with only an end date is taken as 12 months. Rent is taken as before VAT unless the box is ticked.
- If the file has a Paid column and no Payments sheet, the paid amount is recorded on the contract start date.
- Uploading the same file twice does not add records twice.
- Invoices, cheques, attendance and leave are exported for reading, not imported. For an exact copy use Export all data.

- The municipality list has no rent. Those contracts are kept without an amount, marked Not entered, and the rent is typed later on the contract page. Rows with a desk and no tenant become free desks.

## Contracts
- The largest alert threshold (60 days) decides when a contract becomes Expiring soon.
- An expired contract keeps its unit until it is renewed or terminated, because the team still has to contact the client.
- Dates, rent and units cannot be edited after a contract is created. This keeps invoices and history correct. Use Renew or Terminate.
- A draft does not hold its unit.
- Terminating cancels payments due after that date. Money already owed stays.
- The security deposit has no VAT. It follows the client through renewals and can be refunded on termination.

## Payments and cheques
- Everything can be deleted with the Delete button next to it, by the roles allowed to change it. When something cannot go yet, the button still shows and the message says what to delete first (for example the payments of a contract, or the contracts of a client), so nothing is left half-linked.
- Deleting removes the record and the ledger entries it made, so the books stay balanced. Deleted invoice and receipt numbers are skipped, not reused. This suits the testing phase; with real accounts in version 2, deleting will become cancelling with a reversing entry.
- A cheque payment is removed by deleting or bouncing its cheque. A payroll expense is removed by deleting the payroll run.
- A real contract that ends is terminated, not deleted, so its history stays.
- A payment covered by a cheque in hand is not counted as overdue. It shows as Cheque in hand.
- The balance goes down when a cheque is deposited. It counts as collected when it clears. If it bounces, the balance returns.
- A bounced cheque replaces the overdue alert for the same payment, so one problem shows once.
- "6 overdue installments, 2 bounced cheques" in the brief was read as 6 in total, 2 of them because of bounced cheques.
- A credit note cannot be larger than the unpaid part of its invoice. Refunds of paid invoices move to version 2.

## Accounting
- A tax invoice is issued by itself on the due date, or earlier if the client pays earlier or the accountant issues it.
- Income counts on the invoice date. A yearly Ejari contract paid at once is counted in one month.
- Card payments go to the bank account. Card fees are entered as an expense.
- Deleting an expense posts a reversing entry.

## Staff
- Working days are Monday to Saturday, 09:00 to 18:00, with 10 minutes of grace. Change this in Settings.
- One day of absence or unpaid leave costs 1/30 of basic salary and allowances.
- Annual leave is 30 calendar days a year. Unused days do not carry over in this version.
- Days without a check-in after the demo data was loaded count as absent.

## Language
- WhatsApp messages start in the language of the screen, English or Arabic, and can be switched in the message window.
- Company names show in Arabic only when an Arabic name was entered.
- Dates are always DD/MM/YYYY with the digits 0 to 9, in both languages.
