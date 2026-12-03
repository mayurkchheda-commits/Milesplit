# Deploy Milemate on Render

This is a private-group MVP. Do not publish it as a production service for strangers without authentication, revocable invitations, rate limits, and security review.

1. Create a private GitHub repository named milemate. Upload all contents of this folder (including .gitignore and render.yaml); never upload an actual .env file. Alternatively run git init, git add ., git commit, and push to your private repository.
2. Create a MongoDB Atlas free cluster and a database user restricted to readWrite on milemate. In Network Access allow the outbound IP ranges of your Render service (available in the service's Connect settings). Use the MongoDB driver URI with /milemate as the database and your URL-encoded password. Do not expose the URI in chat or source code.
3. In Render choose New > Blueprint and connect the GitHub repository. The included render.yaml configures Singapore, Free, Node 22, build + ledger tests, npm start, and /health. Supply MONGODB_URI as a secret environment variable. Or use New > Web Service with the same settings. If the cluster IP list is not yet configured, add the Render outbound ranges then redeploy.
4. For optional browser push, generate persistent keys on a trusted local computer with Node 22: npm install; npm run vapid. Set VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT (mailto:your-real-contact-email) in Render's Environment settings and redeploy. Never commit the private key. Do not regenerate keys on every deployment.
5. Open the actual onrender.com URL once the service is live. Check /health, create a disposable new trip, share it privately, open the invite on another device and verify expense updates, offline edits after reconnecting, notifications (permission required), and totals. The deployed app has not yet been tested against a live MongoDB or push service.

Render Free sleeps after inactivity and is for testing, not an always-on service. Upgrade only if desired. No custom domain is needed. See README.md for limitations and security notes.
