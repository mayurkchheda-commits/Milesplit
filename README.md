# Milemate – road trip expense tracker

A responsive React app with an Express/Node.js API, MongoDB persistence, WebSocket live updates, Web Push, and an offline-first progressive web app shell. Uses INR, kilometers, and km/L. Sample trip: Mumbai to Goa, four fictional travelers.

## Start locally

Requirements: Node.js 22+, npm, MongoDB (local or Atlas). From this directory:

```sh
npm install
cp .env.example .env
npm run vapid
# Paste VAPID keys into .env, and set a real VAPID_SUBJECT and MONGODB_URI.
npm run dev
```

Visit http://localhost:5173. To test offline/PWA or serve the production build:

```sh
npm run build
npm start
```

Visit http://localhost:4000. Deploy the production build and API behind HTTPS with WebSocket upgrades enabled, using a persistent MongoDB instance. To share across devices, use the same reachable HTTPS URL on all devices (localhost is not reachable from another device). Configure VAPID before enabling push. Browser support varies; iOS/iPadOS generally requires adding the PWA to the Home Screen before enabling web push. First load and share require connectivity.

## Use

- Start a new trip, add travelers, set a budget, add expenses and select who paid and who shares each expense. Splits are equal among selected participants and integer paise preserve the total. Settle up suggests transfers and records payments; it does not move money.
- Fuel calculator uses distance / mileage × price, with the option to record the estimate. Replace estimates with actual costs to avoid counting twice.
- Choose any traveler from the chart selector for individual cost breakdowns. Track total paid, allocated share, and outstanding balance.
- Share trip creates a cloud trip and copies a capability invite link. Anyone who receives the link can read and edit that trip. Keep it private. This is an MVP sharing model, not individual identity/accounts or per-user permissions. All participants can record or delete expenses.
- Offline edits persist on the device in localStorage and are queued as operations. The server uses optimistic version checks and operation IDs for retry safety; conflicting operations may be rejected with a notice. The production service worker caches the application shell/assets after initial load. Clear browser storage only after synchronization. Storage may be cleared by the browser or OS.
- Enable notifications with the bell control on each device. The server sends automatic notifications when spending crosses 80% or 100% of budget, and an on-demand payment reminder from Settle up. Devices must grant notification permission. Reminders go to all subscribed devices, not individual debtors; no money is transferred. There is no automatic recurring payment reminder schedule.
- Light/dark mode persists locally. Mobile navigation is horizontally scrollable.

## Preview

The separate single-file HTML preview runs without a server or internet and contains sample data, local expense tracking and charts. It uses a locally available React 16 browser build to run the same class component; the full project targets React 19. Sharing, real-time cloud sync and web push require the full project. The preview can be opened in Chromium or a modern browser; file URL storage behavior varies by browser.

## Tests and deployment notes

`npm test` runs the ledger tests. A single server uses in-process WebSockets, so for multiple server instances add a cross-instance pub/sub adapter (e.g. Redis or MongoDB change streams). For public production, add account authentication, invite revocation, request rate limiting, operation log retention, backups, security/privacy review, and monitoring. MongoDB documents and local storage have size limits; use separately indexed operation/expense collections for high-volume trips. The server/API and push flows require a running database and installed dependencies; they were not integration-tested in the authoring environment because the npm registry was unavailable. Use a new database for testing. The UI is responsive but not independently audited for WCAG compliance or tested on every device/browser.
