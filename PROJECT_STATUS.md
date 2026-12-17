# SOUQAK 0.1.0 — security foundation (candidate)

## Implemented
- Live catalog/account starts empty; demo activation disabled, existing demo source retained for future isolated development. Separate cart storage key.
- Public wallet deposit, withdrawal and client payment confirmation fail closed (HTTP 503) until verified integrations exist. Card and COD checkout blocked on server and disabled in storefront. Existing funded wallet purchase remains available.
- Wallet replay checks bind transaction to wallet, direction, type, amount and order; locks wallet before checking replay. Order and reward keys namespaced by user.
- Paid-order wallet refunds require matching successful wallet payment and debit; earned points reversed before refund. If points are insufficient, cancellation fails for manual handling. Admin order transitions restricted to paid -> processing -> completed; no arbitrary financial state changes.
- Suspended sellers excluded at order creation; CORS defaults to local storefront only.
- Password recovery page and API use Supabase access token; configured recovery redirect must be allowlisted. This is the implicit/hash recovery flow; PKCE flow not implemented.
- Added storefront environment example; partial visual alignment with original black/orange/yellow prototype. Full design reproduction not completed.

## Verification performed
- Offline TypeScript syntax parsing of 72 source files and 8 isolated service assertions passed via scripts/check-source.cjs (uses TypeScript compiler and mocked dependencies).
- Added Jest regression cases; full Jest, build, lint, DB integration and browser tests not executed because npm registry DNS failed and dependencies not cached. Environment Node 22.16.0 also below some package engine requirements.
- ESLint dependency resolution attempted offline and failed; original package and lock retained. Run `npm install --save-dev eslint@^9` in apps/storefront with registry access, then lint and build. Review version/engine compatibility before installation. Do not bypass dependency conflicts blindly.

## Before any production use
- Audit existing payments, wallet ledger and reward balances for fabricated credits or previous unsafe confirmations; do not assume historical transactions are valid. No live database changes made.
- Integrate a selected payment provider with server-verified callbacks, exact amount/currency/order binding, replay protection, reconciliation, refunds and payout workflow. No provider selected or connected. No fake confirmation paths.
- Implement durable order creation idempotency (including zero-value orders), shipping/COD, seller settlements and accounting reconciliation; review coupon limits and concurrent workflows. Review auth session lifecycle, RLS/grants, rate limits, all admin operations, and privacy compliance.
- Confirm reset link behavior with real Supabase configuration. Use HTTPS in deployment; do not commit .env files.
- Run both builds, lint, unit tests and real integration tests in a staging database; then review changes against existing Git history before publishing. Do not replace live database or publish automatically.

## Local setup
Use a Node version meeting package engines. Copy apps/api/.env.example to apps/api/.env and fill your own credentials locally. Copy apps/storefront/.env.example to apps/storefront/.env.local. Use API port 3001 and storefront port 3000. Existing databases should not have initial schema files blindly reapplied. See README for original setup; demo mode and unverified funding instructions in old documentation are superseded by this file.

## v0.2.0 candidate
Based on user-tested v0.1.0 with its dependency lockfiles. Adds partial Arabic/English language switching and direction, prototype-inspired homepage, product image upload for authenticated active sellers (server-only storage credential), seller-owned product list including inactive products, price and image edits, republish, additive category hierarchy and admin category editing. See INSTALL-v0.2.0.md. Full build and live integration unverified; card funding/payment remain disabled. Existing security checks retained.

## v0.3.0 phase 1 candidate
Adds durable per-customer order request keys and response replay, including zero-value orders, plus in-page retry key and quantity bounds. Requires migration 007. No live DB or full build verified. See INSTALL-v0.3.0.md.


## Local testing update candidate
Native HTTP and PostgreSQL tests replace Jest as the default e2e command. New local fixture and finance tests are unverified until run on Windows with Supabase. Source checks passed (76 files, 8 isolated assertions). No cloud deployment or branch protection changes. See README-AR.md.
