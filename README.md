# AU Online PT Coaching — Three-Tier Static Site

Mobile-first Australian online personal training sales page (`index.html`) and client onboarding intake form (`intake.html`) wired for Stripe test-mode Payment Links and the `Projects/online-coaching/stripe-test-webhook/` Cloudflare Worker.

## Coaching Tiers (AUD)

| Tier | Slug | Pricing | Stripe Placeholder Anchor | Intake Link |
| --- | --- | --- | --- | --- |
| Tier 1 — Training-Only | `training-only` | `A$79` one-time | `#STRIPE-TEST-TRAINING-ONLY` | `intake.html?tier=training-only` |
| Tier 2 — Coaching with Check-Ins | `coaching-checkins` | `A$199 / month` | `#STRIPE-TEST-COACHING-CHECKINS` | `intake.html?tier=coaching-checkins` |
| Tier 3 — High-Touch 1:1 | `high-touch` | `A$349 / month` | `#STRIPE-TEST-HIGH-TOUCH` | `intake.html?tier=high-touch` |

## Wiring to Stripe Test-Mode Payment Links

1. Create three **test-mode** Payment Links in the Stripe Dashboard (using `sk_test_...` / test products matching `price_test_training_only`, `price_test_coaching_checkins`, and `price_test_high_touch`).
2. Configure each Payment Link's post-payment confirmation redirect URL to point to `intake.html` with the tier slug and Stripe's session placeholder:
   - `https://<your-host>/<project>/intake.html?tier=training-only&session_id={CHECKOUT_SESSION_ID}`
   - `https://<your-host>/<project>/intake.html?tier=coaching-checkins&session_id={CHECKOUT_SESSION_ID}`
   - `https://<your-host>/<project>/intake.html?tier=high-touch&session_id={CHECKOUT_SESSION_ID}`
3. Replace the three placeholder values in `config.js` with the generated `https://buy.stripe.com/test_...` URLs. The tier buttons are disabled until test-mode URLs are configured.

## Wiring to `Projects/online-coaching/stripe-test-webhook/`

The sibling Worker (`Projects/online-coaching/stripe-test-webhook/src/index.js`) validates Stripe test-mode webhooks (`checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`), maps price IDs to the exact same three tier slugs (`training-only`, `coaching-checkins`, `high-touch`), and exposes `GET /intake-route?session_id=<cs_test_...>&tier=<tier>` using `INTAKE_BASE_URL`.

When `intake.html` loads with `?tier=<slug>&session_id=<cs_test_...>`:
- `<select name="tier">` is automatically set to the matching tier slug.
- `<input type="hidden" name="session_id">` is populated with `session_id` so onboarding submissions remain linked to the Stripe test-mode checkout session.

## Local Verification

```bash
node --test Projects/online-coaching/three-tier-site/tests/site.test.mjs
```

## GitHub Pages handoff

Publish `index.html`, `intake.html` and `config.js` together. Keep the project prefix in the Worker intake base and Stripe redirect URLs. Set the sales page canonical link and `og:url` to the approved public Pages URL and `og:image` to an absolute URL for the approved share image at publication. The intake is marked `noindex` and only previews sample entries in the browser.

From the workspace root, run `node --test Projects/static-sites.browser.test.mjs` with Playwright and Chromium available. For a global Playwright installation, set `PLAYWRIGHT_MODULE` to its package directory. Set `PLAYWRIGHT_CHANNEL=chrome` to use installed Chrome. The suite serves both sites on loopback under a project prefix.
