# DIVERSA Admin

Own the French owner dashboard at `http://admin.localhost:3001`. Use Next.js App Router and the shared Express API for sign-in, catalog and media management, SKU inventory, simulated orders and audit history.

## Admin rules

- Follow the approved navy, teal, light grey and white design. Build accessible desktop-first tables and forms with mobile support, clear validation and confirmations for destructive actions.
- Protect admin layouts on the server and rely on Express to enforce owner authorization on every protected endpoint. Preserve host-only cookies through the admin proxy and server-side requests. Keep the admin hostname separate from the storefront, keep session tokens out of browser storage and verify sign-out revokes the session.
- Use the reviewed OpenAPI contract in `contracts/openapi.json`. Regenerate the typed client when the contract changes and commit both together. Use server-returned validation, availability and permitted order transitions.
- Edit prices in integer TND millimes and track adjustments per SKU with a reason. Use API-backed metrics and clearly label order totals as simulated. Refresh affected stock, order and dashboard data after successful mutations.
- Verify relevant component and Playwright flows, including owner sign-in and expiry, catalog editing, stock adjustments and permitted demo order cancellation.

## Working agreements

- Use the DIVERSA Technical Architecture and Codex Plan for the phase the owner requests. Read the relevant sections and inspect the repository before editing. Finish the requested phase and wait for owner approval before starting another.
- Keep this repository independently buildable, testable and deployable with its own pinned dependencies and pnpm lockfile. Use strict TypeScript. Keep the three repositories separate, with no parent Git repository, package workspace or shared source imports.
- Keep previews private and checkout in DEMO mode. Use fictional fixtures and isolated environment data. Keep secrets and personal data out of source, logs and API contracts. Public launch, live payments, real orders, fulfillment, customer notifications and tracking are outside the MVP. Obtain explicit owner approval before creating remote repositories, pushing, merging, deploying or performing destructive database operations.
- Run the checks relevant to the requested phase and report actual outcomes and unrun checks. Bring the applicable README and API contract up to date when behavior changes. Coordinate contract updates in other repositories as separately requested work.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
