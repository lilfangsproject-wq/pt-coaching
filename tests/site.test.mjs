import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const siteDir = path.resolve(__dirname, '..');

const indexHtml = fs.readFileSync(path.join(siteDir, 'index.html'), 'utf8');
const intakeHtml = fs.readFileSync(path.join(siteDir, 'intake.html'), 'utf8');
const configJs = fs.readFileSync(path.join(siteDir, 'config.js'), 'utf8');

const TIERS = [
  {
    slug: 'training-only',
    name: 'Training-Only',
    price: 'A$79',
    stripePlaceholder: '#STRIPE-TEST-TRAINING-ONLY'
  },
  {
    slug: 'coaching-checkins',
    name: 'Coaching with Check-Ins',
    price: 'A$199',
    stripePlaceholder: '#STRIPE-TEST-COACHING-CHECKINS'
  },
  {
    slug: 'high-touch',
    name: 'High-Touch 1:1',
    price: 'A$349',
    stripePlaceholder: '#STRIPE-TEST-HIGH-TOUCH'
  }
];

const FORBIDDEN_WORD_RE = new RegExp('\\b' + 'plan' + '\\b', 'i');

test('index.html includes all 3 coaching tiers, pricing, Stripe test links, and intake links', () => {
  for (const tier of TIERS) {
    assert.match(
      indexHtml,
      new RegExp(`data-tier=["']${tier.slug}["']`),
      `Missing data-tier="${tier.slug}" in index.html`
    );
    assert.ok(
      indexHtml.includes(tier.name),
      `Missing tier name "${tier.name}" in index.html`
    );
    assert.ok(
      indexHtml.includes(tier.price),
      `Missing AU price "${tier.price}" in index.html`
    );
    assert.ok(
      indexHtml.includes(`data-checkout-placeholder="${tier.stripePlaceholder}"`),
      `Missing Stripe test placeholder "${tier.stripePlaceholder}" in index.html`
    );
    assert.ok(
      indexHtml.includes(`href="intake.html?tier=${tier.slug}"`),
      `Missing direct intake link "intake.html?tier=${tier.slug}" in index.html`
    );
  }
});

test('intake.html includes select[name="tier"] with all 3 tier options', () => {
  assert.match(
    intakeHtml,
    /<select[^>]*\bname=["']tier["'][^>]*>/i,
    'Missing <select name="tier"> in intake.html'
  );

  for (const tier of TIERS) {
    assert.match(
      intakeHtml,
      new RegExp(`<option[^>]*\\bvalue=["']${tier.slug}["'][^>]*>[^<]*${tier.name}`, 'i'),
      `Missing <option value="${tier.slug}"> with label "${tier.name}" in intake.html`
    );
  }
});

test('zero occurrences of forbidden brand/tier word in index.html and intake.html', () => {
  assert.equal(
    FORBIDDEN_WORD_RE.test(indexHtml),
    false,
    'index.html must not contain the forbidden word in titles, headings, tier names, or body'
  );
  assert.equal(
    FORBIDDEN_WORD_RE.test(intakeHtml),
    false,
    'intake.html must not contain the forbidden word in titles, headings, option labels, or body'
  );
});

test('intake.html handles ?tier= and ?session_id= query parameters and stores session_id in hidden input', () => {
  assert.match(
    intakeHtml,
    /<input[^>]*\btype=["']hidden["'][^>]*\bname=["']session_id["'][^>]*>/i,
    'Missing hidden input for session_id in intake.html'
  );
  assert.ok(
    intakeHtml.includes('window.location.search'),
    'intake.html must read window.location.search'
  );
  assert.ok(
    intakeHtml.includes('URLSearchParams'),
    'intake.html must parse query parameters with URLSearchParams'
  );
  assert.match(
    intakeHtml,
    /\.get\(\s*['"]tier['"]\s*\)/,
    'intake.html must read ?tier= from query parameters'
  );
  assert.match(
    intakeHtml,
    /\.get\(\s*['"]session_id['"]\s*\)/,
    'intake.html must read ?session_id= from query parameters'
  );
});

test('both index.html and intake.html include an Australian health disclaimer', () => {
  assert.match(indexHtml, /Australian Health/i, 'Missing AU health disclaimer in index.html');
  assert.match(intakeHtml, /Australian Health/i, 'Missing AU health disclaimer in intake.html');
});

test('config.js exports window.PT_COACHING_CONFIG with test-mode placeholders and zero forbidden wording', () => {
  const sandbox = { window: {} };
  vm.runInNewContext(configJs, sandbox);

  const cfg = sandbox.window.PT_COACHING_CONFIG;
  assert.ok(cfg && typeof cfg === 'object', 'PT_COACHING_CONFIG must be an object');
  assert.equal(typeof cfg.brandName, 'string');
  assert.ok(cfg.brandName.trim().length > 0, 'brandName must be non-empty');
  assert.equal(typeof cfg.supportEmail, 'string');
  assert.match(cfg.supportEmail, /^[^@\s]+@[^@\s]+\.[^@\s]+$/, 'supportEmail must be email-shaped');
  assert.ok(cfg.checkoutLinks && typeof cfg.checkoutLinks === 'object', 'checkoutLinks must be an object');

  for (const tier of TIERS) {
    assert.equal(
      cfg.checkoutLinks[tier.slug],
      tier.stripePlaceholder,
      `checkoutLinks["${tier.slug}"] must default to ${tier.stripePlaceholder}`
    );
  }

  assert.equal(
    FORBIDDEN_WORD_RE.test(configJs),
    false,
    'config.js must not contain the forbidden word'
  );
});

test('index.html loads config.js and updates tier CTA hrefs only for valid https://buy.stripe.com/ URLs', () => {
  assert.match(
    indexHtml,
    /<script\s+src=["']config\.js["']\s*><\/script>/i,
    'index.html must load config.js'
  );

  const scriptMatches = [...indexHtml.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
  assert.ok(scriptMatches.length >= 1, 'index.html must include an inline script wiring config.js');
  const inlineScript = scriptMatches[scriptMatches.length - 1][1];

  const runWithConfig = (configOverride) => {
    const ctas = TIERS.map((tier) => ({
      tier: tier.slug,
      href: null,
      setAttribute(name, value) {
        if (name === 'href') this.href = value;
      },
      removeAttribute() {}
    }));

    const cards = ctas.map((cta) => ({
      getAttribute(name) {
        return name === 'data-tier' ? cta.tier : null;
      },
      querySelector(selector) {
        return selector === '.tier-actions a.btn' ? cta : null;
      }
    }));

    const sandbox = {
      URL,
      window: {},
      document: {
        querySelectorAll(selector) {
          return selector === '[data-tier]' ? cards : [];
        }
      }
    };

    vm.runInNewContext(configJs, sandbox);
    if (configOverride) {
      sandbox.window.PT_COACHING_CONFIG = configOverride;
    }
    vm.runInNewContext(inlineScript, sandbox);

    return Object.fromEntries(ctas.map((cta) => [cta.tier, cta.href]));
  };

  // Default config.js leaves checkout disabled
  const defaultHrefs = runWithConfig(null);
  for (const tier of TIERS) {
    assert.equal(defaultHrefs[tier.slug], null);
  }

  // Valid https://buy.stripe.com/... URLs override; invalid/unconfigured URLs leave checkout disabled
  const configuredHrefs = runWithConfig({
    brandName: 'AU Online PT Coaching',
    supportEmail: 'coaching-test@example.com.au',
    checkoutLinks: {
      'training-only': 'https://buy.stripe.com/test_training_only_123',
      'coaching-checkins': 'https://buy.stripe.com/live_link',
      'high-touch': 'https://evil.example/buy.stripe.com/test_spoof'
    }
  });

  assert.equal(configuredHrefs['training-only'], 'https://buy.stripe.com/test_training_only_123');
  assert.equal(configuredHrefs['coaching-checkins'], null);
  assert.equal(configuredHrefs['high-touch'], null);
});
