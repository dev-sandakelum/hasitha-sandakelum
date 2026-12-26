# UC-20 Sync Fiverr orders to the owner dashboard

**PersonalHQ — Next.js personal website / Fully dressed use case**

The owner connects an approved Fiverr integration and reviews Fiverr orders from the private `/admin/orders` page. The public portfolio never exposes buyer information, order identifiers, requirements or delivery data.

## Scope and actors

- **Scope and level** — Owner-only Fiverr order import and administration. User goal.
- **Primary actor** — The website owner.
- **Supporting actor** — Fiverr Public API.
- **Owner’s interests** — See current work in one place, avoid duplicate imports, preserve Fiverr as the system of record and keep buyer data private.
- **Trigger** — The owner selects **Connect Fiverr** or **Sync now** in Admin → Orders.

## Preconditions

1. The owner is signed in and authorized to access `/admin/orders`.
2. The application has a server-side database connection and an encrypted secret store.
3. Fiverr has approved the application and issued OAuth credentials with the minimum `order_read` scope. Fiverr’s seller order endpoint is `GET /v1/sellers/me/orders` and resolves the authenticated seller from the access token.
4. The owner has completed Fiverr’s OAuth consent flow, or the integration is disconnected and ready to connect.

## Main success scenario

1. The owner opens **Admin → Orders**.
2. PersonalHQ shows the connection state, last successful sync, sync error if any, and imported order counts by status.
3. The owner selects **Connect Fiverr** when no valid connection exists.
4. PersonalHQ creates a cryptographically random OAuth state and PKCE verifier, stores only the short-lived state server-side, and redirects the owner to Fiverr authorization with `order_read`.
5. Fiverr returns an authorization code to the registered callback.
6. The server verifies state and exchanges the code for tokens. Access and refresh tokens are encrypted at rest. Tokens never reach the browser, client bundle, logs or public pages.
7. The server requests the authenticated seller’s orders with cursor pagination, newest first, and validates the response against a schema.
8. PersonalHQ upserts each order using Fiverr’s opaque `encrypted_id` as the provider key. Re-running a sync updates changed status and timestamps without creating duplicates.
9. PersonalHQ stores only the fields needed for administration, such as provider order ID, gig title or ID, status, created time, delivery deadline, amount and currency. Buyer identity is minimized and never displayed publicly.
10. The admin page shows the imported orders with status filters, search, last sync time and a link back to Fiverr when available.
11. The owner selects an order to see its private details. Requirements and uploaded files are fetched only when the owner asks for them, treated as untrusted content and never rendered as executable HTML.

## Extensions and exceptions

- **3a. Connection already valid** — Skip authorization and offer **Sync now**. Do not re-authorize unnecessarily.
- **4a. Owner cancels consent** — Return to `/admin/orders` with no token or connection change. Keep existing imported orders.
- **5a. Invalid state, expired code or callback mismatch** — Reject the callback, revoke any temporary exchange result and show a retry message. Do not continue with an unverified response.
- **6a. Missing approval or scope** — Explain that Fiverr API access and `order_read` approval are required. Never fall back to scraping the Fiverr website or inbox.
- **7a. Rate limit or temporary Fiverr failure** — Preserve the previous sync, record a safe error, retry with bounded backoff and show the last successful sync. A partial response must not be reported as a complete sync.
- **7b. Malformed or unexpected response** — Reject the affected page, log only non-sensitive diagnostics and leave existing rows unchanged.
- **8a. Duplicate order** — Upsert by `(provider, provider_order_id)`. Never create a second portfolio or order row for the same Fiverr order.
- **9a. Missing or changed field** — Store null where permitted and keep the last known safe value for fields where a change would erase useful history. Do not guess buyer or payment data.
- **11a. Requirements contain links, scripts or attachments** — Display escaped text and safe download links only. Do not open, preview or execute HTML attachments automatically.
- **11b. Disconnected or revoked access** — Mark the integration disconnected, retain imported historical records, remove tokens and require a new OAuth connection.
- **11c. Unauthorized request** — Reject all admin API calls from anyone other than the owner, including direct requests that bypass the UI.

## Guarantees

- **Success** — The owner sees the latest successfully imported Fiverr orders, with no duplicates, after reload.
- **Minimum** — A failed, cancelled or incomplete sync does not delete existing order history, expose credentials or publish buyer data.

## Data and security rules

- Keep Fiverr OAuth client secrets and tokens server-side only. Encrypt refresh and access tokens using the deployment secret manager or an authenticated encryption key.
- Use a dedicated `fiverr_connections` record for provider, owner ID, encrypted tokens, scopes, token expiry, connection status, last sync and error metadata.
- Use a dedicated `external_orders` record with owner ID, provider, opaque provider order ID, gig reference, status, created time, delivery deadline, amount, currency, redacted summary, raw payload hash and sync timestamps.
- Add a unique constraint on `(owner_id, provider, provider_order_id)` and an index on `(owner_id, status, created_at)`.
- Do not store or display passwords, API keys, private messages, buyer contact details or unneeded requirement files. Avoid persisting raw payloads unless there is a documented support need, and redact before storage.
- Derive public portfolio projects from a separate owner-approved record. An imported order must never automatically become a public project, testimonial or case study.
- Treat Fiverr API responses, requirement answers and files as untrusted input. Validate schemas, escape text, sanitize links and block scriptable file previews.

## Admin page design

- **Route** — `/admin/orders`.
- **Connection card** — Connected or disconnected state, granted scopes, last successful sync, error summary and Connect, Disconnect and Sync now actions.
- **Summary** — Counts for active, delivered, completed, cancelled and other provider statuses.
- **Order table** — Fiverr order ID in redacted form, gig, status, created date, deadline, amount and last updated time. Provide search, status filtering and pagination.
- **Order detail** — Private order metadata, safe requirements text and a link to Fiverr. Never include this data in public site props, metadata, sitemap, analytics events or client-side source unless the owner is already authorized.
- **Audit trail** — Record connection, sync start, sync result, disconnect and manual retry events without tokens or sensitive buyer content.

## Implementation notes and acceptance checks

- [ ] Request Fiverr API approval and configure OAuth redirect URI before enabling the Connect button. Store credentials in server environment or a secret manager.
- [ ] Implement authorization-code plus PKCE callback with state validation and encrypted token storage.
- [ ] Implement a server-only sync route or server action that calls `GET /v1/sellers/me/orders` with `order_read`, follows cursors and validates every page.
- [ ] Upsert the same order twice and verify that exactly one database row exists.
- [ ] Change an order status in a fixture response and verify the existing row updates without changing its provider ID.
- [ ] Interrupt a sync and verify the previous successful data remains visible and the page reports the failed sync.
- [ ] Verify expired access tokens refresh server-side and revoked tokens mark the connection disconnected.
- [ ] Verify an unauthenticated user cannot open `/admin/orders` or call the sync, disconnect or detail endpoints.
- [ ] Verify tokens, buyer contact data and private requirements do not appear in browser responses, logs, public pages, sitemap, analytics or client bundles.
- [ ] Verify HTML and script-like requirement attachments are never auto-opened or rendered as HTML.
- [ ] Verify imported orders do not appear on the public portfolio until the owner creates and approves a separate project record.
