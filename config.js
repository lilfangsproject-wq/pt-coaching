window.PT_COACHING_CONFIG = {
  brandName: 'AU Online PT Coaching',
  supportEmail: 'coaching-test@example.com.au',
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
