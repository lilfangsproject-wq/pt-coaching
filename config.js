window.PT_COACHING_CONFIG = {
  brandName: 'AU Online PT Coaching',
  // Recorded coaching inbox from LAUNCH-READY-CHECKLIST.md section 4 (old funnel).
  // Address evidence only; live inbox ownership and delivery remain a separate check.
  supportEmail: 'planstickcoaching@proton.me',
  // 'test' accepts only https://buy.stripe.com/test_... links.
  // 'live' accepts only bare https://buy.stripe.com/<live-id> links and
  // must be set together with real live Payment Links at launch.
  stripeMode: 'test',
  checkoutLinks: {
    'training-only': '#STRIPE-TEST-TRAINING-ONLY',
    'coaching-checkins': '#STRIPE-TEST-COACHING-CHECKINS',
    'high-touch': '#STRIPE-TEST-HIGH-TOUCH'
  }
};
