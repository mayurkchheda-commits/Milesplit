# V2 release guide

Keep production on main until staging and manual checks are complete. V1 records are read without migration; V2 adds optional fields. Old invite links remain valid and grant editing access. Account sign-in protects the private cloud library, not legacy trip access. Password recovery, email verification and per-user trip authorization remain outstanding.

## Staging
Create a separate Render web service from v2-upgrade with a separate MongoDB staging database and restricted database user. Node 22, Singapore if available, Free for testing, build `npm install --include=dev && npm test && npm run build`, start `npm start`, health `/health`. Set NODE_ENV=production and MONGODB_URI in Render; permit Render outbound IPs only. Do not connect staging to production data.

Generate a stable secret on your trusted computer using `openssl rand -hex 32`; store the output in Render as ACCOUNT_ENCRYPTION_KEY. Back it up securely; losing it makes saved cloud links unreadable. Use different keys for staging and production. For optional push, generate VAPID keys using npm run vapid and set VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT. Never commit secrets. Free Render sleeps; scheduled reminders are best-effort, not guaranteed.

## Acceptance
Test /health, sign-up/login/logout, two devices saving and reopening a shared trip, legacy data, trip switching, equal/custom/percentage splits, edit/duplicate, offline reconnect, daily/category budget alerts, wallet, itinerary, FASTag, packing, document references, receipt OCR, Excel and print-to-PDF, UPI links and QR (no real payment required). Test push with permissions and keys. Check Actions for unit tests, production build and isolated MongoDB API integration results. Browser, accessibility and security audit remain necessary.

## Production
Back up existing MongoDB data and keep invite links and unsynced device data safe. After acceptance, set production ACCOUNT_ENCRYPTION_KEY and optional push keys, then merge V2 into main to trigger Render deployment. Verify a known old trip. No data deletion or replacement. Avoid rolling back to V1 after V2 custom allocations are recorded: V1 would interpret them as equal shares. Prefer forward fixes.

## Scope limits
Wallet is a separate cash log, not automatically applied to settlement balances. FASTag is manual, maps opens external navigation, documents are non-sensitive HTTPS booking references only (not a file vault), OCR runs in the browser and downloads language models, UPI payment confirmation is manual. PDF uses the browser print dialog. Local history is device-specific; manually save shared trips to the account library for cross-device access. Group reminders target subscribed devices while the server runs. Private-group MVP, not independently security-audited.
