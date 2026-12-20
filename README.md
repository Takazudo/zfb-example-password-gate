# zfb-example-password-gate

A small static zfb preview site protected by a hand-written Cloudflare Worker
password gate. zfb builds only static assets; the Worker checks the shared
preview password before it lets any request reach those assets.

The pages are rendered at build time with zfb's own JSX runtime, zudo-react
(`jsxImportSource: "@takazudo/zfb/zudo-react"`, HTML attribute spellings such
as `class`, `charset` and `datetime`). The site ships no client JavaScript.
Styling is plain authored CSS in `styles/global.css`, on top of the zudo-wind
`owned-v1` reset (`"wind": { "spec": 1, "reset": "owned-v1" }` in
`zfb.config.json`); no utility classes are used.

## Try the public demo

Open [the password-gate demo](https://zfb-example-password-gate.zudolab.dev/)
and enter **`demopassword`**.

This password is intentionally public so anyone can try the demo. It is bound
as the deployed Worker's `SITE_PASSWORD`.

## Local run

Install Node.js `26.13.1` and pnpm `12.26.0` with [mise](https://mise.jdx.dev/)
from `mise.toml`, then:

```sh
mise install
pnpm install
pnpm dev
pnpm build
pnpm preview
```

`pnpm preview` starts the Cloudflare Worker locally, including the same
Worker-first asset routing as deployment.

## Cloudflare setup

For the ordered from-zero walkthrough (API token, repo secrets, first deploy,
verification), see [docs/cloudflare-setup.md](docs/cloudflare-setup.md). The
notes below are the reference summary.

Set the production password as a Worker secret. This is **required** for a
deployed gate — without it the Worker refuses every login (see below):

```sh
pnpm exec cf workers secrets update SITE_PASSWORD --worker zfb-example-password-gate
```

Then build and deploy:

```sh
pnpm build
pnpm package:cloudflare
pnpm exec cf deploy --prebuilt --mode production
```

**Important: `cloudflare.config.ts` sets `worker.assets.runWorkerFirst = true`. Keep that
line enabled. Without it, Workers Static Assets may serve public files before
the Worker can ask for the preview password.**

For local cf checks, the Worker uses the hardcoded development fallback
password `preview-open-sesame` when `SITE_PASSWORD` is absent. That fallback is
**HTTP loopback-only** — it is honoured only over plain HTTP when the hostname
is `localhost`, `127.0.0.1`, or `[::1]`. On any other origin an absent (or blank)
`SITE_PASSWORD` makes the gate refuse *every* login and log the reason, rather
than fall back to a password that is published in this repository. You can also
add a local `.dev.vars` file with `SITE_PASSWORD=...`; do not commit that file.

If every deployed login is rejected, check that `cf workers secrets list --worker zfb-example-password-gate` includes
`SITE_PASSWORD`. A missing binding makes `cf observability tail` report
`SITE_PASSWORD is not set for <host>`. Set the Worker secret and retry; no
redeploy is needed. A bound secret can still reject an incorrect password, so
an HTTP 401 by itself is not evidence that the binding is missing.

The same applies to `remote preview`, and to local dev reached over
anything but plain http on a loopback name — an https dev server, or
`--host 0.0.0.0` reached at a LAN address. Those are deployed origins
as far as the gate is concerned, so the fallback does not apply and every
password is rejected. Use plain `cf dev`, or put `SITE_PASSWORD=...` in
`.dev.vars`.

## The marker cookie is derived from the password

A successful login sets `zfb_preview_gate` to
`HMAC-SHA256(password, "zfb-preview-gate-marker-v1")`, and that cookie is
checked before any password logic on every request. It used to be a fixed
constant committed to this repo, which meant anyone who read the source could
forge it and skip the password entirely (issue #23).

Deriving it from the password has two consequences worth knowing: changing
`SITE_PASSWORD` invalidates every outstanding cookie automatically, so rotation
needs no separate step; and when no password resolves — an unbound secret on a
deployed origin — no cookie validates either, which is what makes "closed"
actually mean closed. To force re-authentication without changing the password,
bump the version suffix on `MARKER_LABEL` in `src/index.ts`.

## Trust model

This is a shared password preview gate, not identity or user authentication. It
does not create users, sessions, roles, audit trails, logout, or per-person
authorization. Anyone with the shared password can enter. The marker cookie
cannot be forged without the password, but it is a bearer token: anyone who
obtains a valid `zfb_preview_gate` cookie value can keep using the preview until
the cookie expires or the password (or `MARKER_LABEL`) is rotated.

Use Cloudflare Access, an identity provider, or application-level auth for
private production data. This example is for low-risk preview sites where a
shared password is enough to stop casual discovery.

The marker cookie is `HttpOnly` and `SameSite=Lax`. The Worker omits `Secure`
only for plain local development on `http://localhost`, `http://127.0.0.1`, or
`http://[::1]`; every other host/protocol gets a `Secure` cookie.

## Manual Worker checks

After `pnpm build`, start the Worker in a terminal:

```sh
pnpm preview
```

In another terminal, check that unauthenticated requests get the inline login
page:

```sh
curl -i http://localhost:4321/
```

Check successful auth and the cookie:

```sh
curl -i -X POST http://localhost:4321/__auth \
  -H "content-type: application/x-www-form-urlencoded" \
  --data "password=preview-open-sesame&next=/updates/"
```

Check `next` sanitization. Each unsafe `next` value should redirect to `/`:

```sh
curl -i -X POST http://localhost:4321/__auth \
  -H "content-type: application/x-www-form-urlencoded" \
  --data "password=preview-open-sesame&next=//example.com"

curl -i -X POST http://localhost:4321/__auth \
  -H "content-type: application/x-www-form-urlencoded" \
  --data "password=preview-open-sesame&next=/updates/%0ASet-Cookie:bad=1"

curl -i -X POST http://localhost:4321/__auth \
  -H "content-type: application/x-www-form-urlencoded" \
  --data-urlencode "password=preview-open-sesame" \
  --data-urlencode "next=/bad\\path"
```

Stop cf when you are done.

## Continuous deployment (GitHub Actions)

Pull requests run build and Worker checks without production credentials.
On `main`, the Deploy workflow uses the existing repository credentials,
uploads the build artifact and smoke-tests the canonical hostname. See the
[Cloudflare setup guide](docs/cloudflare-setup.md).
