export async function createPaymentIntent(amountCents: number, currency = "usd", metadata: Record<string, any> = {}) {
  if (!process.env.STRIPE_SECRET_KEY) {
    // In dev mode without Stripe configured, return a mock client secret
    console.warn("STRIPE_SECRET_KEY not set - returning mock client secret")
    return { clientSecret: "test_client_secret", id: "test_intent" }
  }

  const StripeModule = await import("stripe")
  const Stripe = StripeModule.default
  // API version typing may mismatch depending on installed @types/stripe; omit explicit apiVersion to avoid TS literal mismatch
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string)

  const intent = await stripe.paymentIntents.create({
    amount: amountCents,
    currency,
    metadata,
  })

  return { clientSecret: intent.client_secret, id: intent.id }
}

export default createPaymentIntent
