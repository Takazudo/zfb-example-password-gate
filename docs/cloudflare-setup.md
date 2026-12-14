# Cloudflare setup

Canonical production URL: <https://zfb-example-password-gate.zudolab.dev/>. The old
`zfb-example-password-gate.takazudomodular.com` hostname remains a compatibility alias.
The Cloudflare dashboard attaches both to the **existing** `zfb-example-password-gate` Worker. The CLI configuration deliberately leaves the domain list unset, so production and preview builds do not reconcile dashboard-managed custom domains. The existing workers.dev endpoint and version previews remain
enabled.

Keep the existing `SITE_PASSWORD` Worker secret. `worker.assets.runWorkerFirst: true` is mandatory; it ensures authorized requests are served by the gate rather than exposing static files directly. Use the unit checks and a loopback preview with disposable values for development.

## Credentials and deployment

The existing GitHub Actions deployment uses `CLOUDFLARE_API_TOKEN` and
`CLOUDFLARE_ACCOUNT_ID`. Use an account-scoped deploy token with Workers
Scripts edit access and Account Settings read access. Alias changes are made separately in the dashboard.
These GitHub Actions secrets are separate from any Worker runtime secret.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm package:cloudflare
pnpm check:worker
```

`check:worker` validates the resulting Build Output without credentials or
writes to Cloudflare. After a reviewed main update, the Deploy workflow uses
`cf deploy --prebuilt --mode production` and verifies the canonical hostname.
For authorized manual operations, the equivalent uses the same built artifact
and mode. Keep the old host during rollout; do not create a second Worker.

## Verify

DNS and certificates can lag a fresh custom-domain attachment. A green build
does not prove either hostname is live: check Deploy and the strict smoke step
and verify the canonical and legacy URLs separately.

```sh
SMOKE_REQUIRE_LIVE=1 SMOKE_READ_ONLY=1 pnpm smoke https://zfb-example-password-gate.zudolab.dev
```
