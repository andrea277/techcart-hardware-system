const Stripe = require('stripe');

async function createPaymentIntent(amountUsd, metadata) {
  const key = process.env.STRIPE_SECRET_KEY;
  const isRealKey = key && key.startsWith('sk_') && !key.includes('demo');

  if (!isRealKey) {
    return {
      id: `pi_sim_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      status: 'succeeded',
      amount: Math.round(amountUsd * 100),
      currency: 'usd',
      mode: 'simulated'
    };
  }

  const stripe = new Stripe(key);
  const intent = await stripe.paymentIntents.create({
    amount: Math.round(amountUsd * 100),
    currency: 'usd',
    metadata,
    automatic_payment_methods: { enabled: true }
  });

  return {
    id: intent.id,
    status: intent.status,
    clientSecret: intent.client_secret,
    amount: intent.amount,
    currency: intent.currency,
    mode: 'stripe'
  };
}

module.exports = { createPaymentIntent };